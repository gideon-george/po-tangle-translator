"""Pinned public research models. Never print or intentionally persist submitted text."""
import spaces
import base64, copy, json, time, uuid
from datetime import datetime, timezone
import gradio as gr
import torch
from transformers import AutoTokenizer, AutoModelForSeq2SeqLM
from cryptography.hazmat.primitives.asymmetric.ed25519 import Ed25519PrivateKey
from cryptography.hazmat.primitives import serialization

SPECS={
 'eng2tan':{'id':'gideongeorge/english-to-tangale-translations','revision':'e8f25f76058dbd11cf236f512312584f684a5dfd','source':'eng_Latn','target':'hau_Latn'},
 'tan2eng':{'id':'gideongeorge/tangale-to-english-translations','revision':'cecaa5aa45bc553696d5f1d1e7c9c2d0bcd85660','source':'hau_Latn','target':'eng_Latn'}}
KEY=Ed25519PrivateKey.generate()
torch.set_num_threads(2)
MODELS={}
GPU_MODELS={}
for direction,spec in SPECS.items():
 tokenizer=AutoTokenizer.from_pretrained(spec['id'],revision=spec['revision'],token=False)
 model=AutoModelForSeq2SeqLM.from_pretrained(spec['id'],revision=spec['revision'],torch_dtype=torch.float32,use_safetensors=True,low_cpu_mem_usage=True,token=False).eval()
 MODELS[direction]=(tokenizer,model)
 GPU_MODELS[direction]=copy.deepcopy(model).to('cuda').eval()

def b64(data): return base64.urlsafe_b64encode(data).rstrip(b'=').decode('ascii')
def public_key():
 return KEY.public_key().public_bytes(serialization.Encoding.PEM,serialization.PublicFormat.SubjectPublicKeyInfo).decode('ascii')

def run_translation(text,direction,device):
 if direction not in SPECS: raise gr.Error('Choose a translation direction.')
 if not isinstance(text,str) or not text.strip(): raise gr.Error('Enter a short message first.')
 text=text.strip()
 if len(text)>4000: raise gr.Error('Please use a shorter message.')
 tokenizer,model=MODELS[direction]; spec=SPECS[direction]
 if device=='cuda':model=GPU_MODELS[direction]
 tokenizer.src_lang=spec['source'];tokenizer.tgt_lang=spec['target']
 inputs=tokenizer(text,return_tensors='pt');count=int(inputs['input_ids'].shape[1])
 if count>128:raise gr.Error('This message exceeds 128 model tokens. Split it into shorter sentences.')
 start=time.perf_counter()
 with torch.inference_mode():
  generated=model.generate(**inputs.to(device),forced_bos_token_id=tokenizer.convert_tokens_to_ids(spec['target']),max_new_tokens=128,num_beams=4,do_sample=False)
 output=tokenizer.decode(generated[0],skip_special_tokens=True).strip()
 if not output:raise gr.Error('The model returned no translation. Try a shorter message.')
 data={'translation_id':uuid.uuid4().hex,'direction':direction,'source_text':text,'translation':output,'model_id':spec['id'],'model_revision':spec['revision'],'input_tokens':count,'latency_ms':round(1000*(time.perf_counter()-start),2),'created_at':datetime.now(timezone.utc).isoformat(),'serving_precision':'float32','serving_device':device,'num_beams':4,'max_new_tokens':128}
 raw=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode('utf-8')
 return {'result':data,'receipt':b64(raw)+'.'+b64(KEY.sign(raw))}

def translate(text,direction):
 return run_translation(text,direction,'cpu')

@spaces.GPU(duration=20)
def translate_gpu(text,direction):
 return run_translation(text,direction,'cuda')

with gr.Blocks(title='Po Tangle Translator',analytics_enabled=False) as demo:
 gr.Markdown('# Po Tangle Translator\nEnglish ↔ Po Tangle (Tangale West) · Research preview by Gideon George\n\nTranslations can contain errors. Please avoid sensitive personal information. Free GPU quotas and queue delays apply.')
 text=gr.Textbox(label='Your message',lines=4,max_length=4000)
 direction=gr.Dropdown(choices=[('English → Po Tangle','eng2tan'),('Po Tangle → English','tan2eng')],value='eng2tan',label='Direction')
 button=gr.Button('Translate',variant='primary');result=gr.JSON(label='Translation and research receipt')
 button.click(translate,[text,direction],result,api_name='translate',concurrency_limit=1,concurrency_id='translation')
 gr.Button('Optional GPU translation (daily quota applies)').click(translate_gpu,[text,direction],result,api_name='translate_gpu',concurrency_limit=1,concurrency_id='translation')
 key_output=gr.Textbox(visible=False)
 gr.Button(visible=False).click(public_key,None,key_output,api_name='public_key',queue=False)
 gr.Markdown('Use the community web interface for a simpler translation view and optional private research feedback. This Space uses the released models with the `hau_Latn` proxy tag; Po Tangle is distinct from Hausa.')
demo.queue(max_size=20,default_concurrency_limit=1).launch(show_error=False)
