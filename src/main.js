import {Client} from '@gradio/client';
const $=id=>document.getElementById(id);
const SPACE='gideongeorge/po-tangle-translator';
const errors=['Meaning changed','Missing words','Added text','Spelling or diacritics','Unintended Hausa','Hard to understand','Other'];
let clientPromise=null,current=null,busy=false,conversation=false,turns=[],job=null;
const source=$('source'),direction=$('direction');
function toast(text){$('toast').textContent=text;$('toast').hidden=false;setTimeout(()=>$('toast').hidden=true,3500);}
function status(text,error=false){$('translation-status').textContent=text;$('translation-status').hidden=!text;$('translation-status').classList.toggle('error',error);}
function update(){
 const english=direction.value==='eng2tan';
 $('source-label').textContent=english?'YOUR ENGLISH MESSAGE':'YOUR PO TANGLE MESSAGE';
 $('target-language').textContent=english?'Po Tangle':'English';
 $('character-count').textContent=`${source.value.length.toLocaleString()} / 4,000`;
 $('translate').disabled=busy||!source.value.trim();$('clear').disabled=busy||!source.value;
 source.disabled=busy;direction.disabled=busy;$('swap').disabled=busy;
 $('copy').disabled=!current||busy;$('result-actions').hidden=!current||busy;
 $('reply').hidden=!conversation;$('translate-tab').disabled=busy;$('conversation-tab').disabled=busy;
}
function invalidate(){current=null;$('output').replaceChildren();const span=document.createElement('span');span.className='output-placeholder';span.textContent=`Your words, in ${direction.value==='eng2tan'?'Po Tangle':'English'}.`;$('output').append(span);$('result-meta').textContent='Made possible by community research';status('');update();}
source.addEventListener('input',invalidate);direction.addEventListener('change',invalidate);
$('clear').onclick=()=>{source.value='';invalidate();source.focus();};
$('swap').onclick=()=>{const translated=current?.result.translation;direction.value=direction.value==='eng2tan'?'tan2eng':'eng2tan';source.value=translated||'';invalidate();source.focus();};
function mode(value){conversation=value;$('translate-tab').setAttribute('aria-selected',String(!value));$('conversation-tab').setAttribute('aria-selected',String(value));$('editor').setAttribute('aria-labelledby',value?'conversation-tab':'translate-tab');$('conversation-hint').hidden=!value;$('history').hidden=!value||!turns.length;$('history-actions').hidden=!value||!turns.length;update();}
$('translate-tab').onclick=()=>mode(false);$('conversation-tab').onclick=()=>mode(true);
for(const id of ['translate-tab','conversation-tab'])$(id).onkeydown=event=>{if(['ArrowLeft','ArrowRight'].includes(event.key)){event.preventDefault();mode(!conversation);$(conversation?'conversation-tab':'translate-tab').focus();}};
function renderHistory(){
 $('history').replaceChildren();for(const turn of turns){const article=document.createElement('article');article.className='turn';for(const [name,text] of [[turn.direction==='eng2tan'?'English':'Po Tangle',turn.source_text],[turn.direction==='eng2tan'?'Po Tangle':'English',turn.translation]]){const div=document.createElement('div'),label=document.createElement('span'),p=document.createElement('p');label.textContent=name;p.textContent=text;div.append(label,p);article.append(div);}$('history').append(article);}
 mode(conversation);$('history').scrollTop=$('history').scrollHeight;
}
$('clear-history').onclick=()=>{turns=[];renderHistory();toast('Conversation cleared from this tab.');};
$('reply').onclick=()=>{direction.value=direction.value==='eng2tan'?'tan2eng':'eng2tan';source.value='';invalidate();source.focus();};
async function copy(value){try{await navigator.clipboard.writeText(value);toast('Copied to clipboard.');}catch{toast('Copy is unavailable. Select the text and copy it.');}}
$('copy').onclick=()=>current&&copy(current.result.translation);$('copy-receipt').onclick=()=>copy($('receipt').value);
function niceError(error){const text=typeof error==='string'?error:(error?.message||'');if(/quota|exceeded.*GPU|GPU.*exceeded/i.test(text))return 'The free model service has reached its usage allowance. Please try later, or open the model service and sign in to your Hugging Face account for your own allowance.';if(/128|shorter|token|Enter a short|Choose a translation/.test(text))return text;if(/queue.*full/i.test(text))return 'The model queue is full. Please try again shortly.';return 'The model service could not finish this translation. It may be waking up or busy. Please try again shortly, or check “Open model service” below.';}
async function translate(){
 if(busy||!source.value.trim())return;
 current=null;busy=true;update();status('Connecting to the model service. A sleeping service can take a few minutes to wake up.');
 $('translate').textContent='Translating…';$('service-status').className='service-status busy';
 $('service-status').querySelector('span').textContent='Connecting to model';
 const started=performance.now();
 try{
  if(!clientPromise)clientPromise=Client.connect(SPACE,{events:['data','status'],status_callback:state=>{if(state.status!=='running')status('The model service is starting. Please keep this tab open.');}}).catch(error=>{clientPromise=null;throw error;});
  const client=await clientPromise;
  job=client.submit('/translate',{text:source.value.trim(),direction:direction.value});
  let received=null;
  for await(const event of job){
   if(event.type==='status'){
    if(event.stage==='error')throw Error(event.message||'Model service error');
    if(event.stage==='pending')status('Your message is in the free model queue. Please keep this tab open.');
    if(event.stage==='generating')status('Translating your message…');
   }else if(event.type==='data')received=event.data?.[0];
  }
  if(!received?.result?.translation||!received?.receipt)throw Error('Incomplete translation');
  current=received;
  $('output').textContent=current.result.translation;
  $('result-meta').textContent=`${current.result.input_tokens} input tokens · ${((performance.now()-started)/1000).toFixed(1)}s including queue`;
  if(conversation){turns.push(current.result);turns=turns.slice(-20);renderHistory();}
  status('Research preview: check the meaning with a fluent speaker, especially for important messages.');
  $('service-status').className='service-status active';$('service-status').querySelector('span').textContent='Translation complete';
 }catch(error){status(niceError(error),true);$('service-status').className='service-status';$('service-status').querySelector('span').textContent='Service unavailable';clientPromise=null;}
 finally{busy=false;job=null;$('translate').textContent='Translate message →';update();}
}
$('translate').onclick=translate;source.onkeydown=event=>{if((event.ctrlKey||event.metaKey)&&event.key==='Enter'){event.preventDefault();translate();}};
for(const dialog of document.querySelectorAll('dialog')){for(const close of dialog.querySelectorAll('.close'))close.onclick=()=>dialog.close();dialog.addEventListener('click',event=>{if(event.target===dialog){const rect=dialog.getBoundingClientRect();if(event.clientX<rect.left||event.clientX>rect.right||event.clientY<rect.top||event.clientY>rect.bottom)dialog.close();}});}
for(const id of ['about-button','research-button'])$(id).onclick=()=>$('about-dialog').showModal();
$('privacy-button').onclick=()=>$('privacy-dialog').showModal();$('review-privacy').onclick=()=>$('privacy-dialog').showModal();$('withdraw-button').onclick=()=>$('withdraw-dialog').showModal();
for(const name of errors){const label=document.createElement('label'),input=document.createElement('input');input.type='checkbox';input.name='errors';input.value=name;label.append(input,document.createTextNode(name));$('error-options').append(label);}
$('review-button').onclick=()=>{if(!current)return;$('review-form').reset();$('review-source').textContent=current.result.source_text;$('review-output').textContent=current.result.translation;$('review-status').textContent='';$('review-dialog').showModal();};
async function post(url,data){const response=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let result;try{result=await response.json();}catch{throw Error('This service is temporarily unavailable. Please try again.');}if(!response.ok)throw Error(result.error||'Please try again.');return result;}
$('review-form').onsubmit=async event=>{
 event.preventDefault();if(!current)return;
 const form=new FormData(event.currentTarget),button=$('submit-review');button.disabled=true;$('review-status').textContent='Saving your review privately…';
 const record={receipt:current.receipt,source_text:source.value.trim(),direction:direction.value,adult:form.has('adult'),consent:form.has('consent'),training_consent:form.has('training_consent'),confidence:form.get('confidence'),domain:form.get('domain'),accuracy:form.get('accuracy')==='null'?null:Number(form.get('accuracy')),readability:Number(form.get('readability')),ease:Number(form.get('ease')),errors:form.getAll('errors'),correction:form.get('correction'),comment:form.get('comment')};
 try{const saved=await post('/api/feedback',record);$('review-dialog').close();$('receipt').value=saved.receipt;$('receipt-dialog').showModal();}catch(error){$('review-status').textContent=error.message;}finally{button.disabled=false;}
};
$('withdraw-form').onsubmit=async event=>{event.preventDefault();const button=event.currentTarget.querySelector('[type=submit]');button.disabled=true;$('withdraw-status').textContent='Checking your receipt…';try{const output=await post('/api/withdraw',{receipt:new FormData(event.currentTarget).get('receipt')});$('withdraw-status').textContent=output.message;}catch(error){$('withdraw-status').textContent=error.message;}finally{button.disabled=false;}};
update();
