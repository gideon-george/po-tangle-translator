const ROOT='https://gideongeorge-po-tangle-translator.hf.space/gradio_api/call/translate';
/** Public cross-origin requests deliberately omit cookies; no user token is needed. */
export async function translateRemote(text,direction,onStatus=()=>{},request=fetch){
 const signal=AbortSignal.timeout(180000);
 const response=await request(ROOT,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[text,direction]}),signal});
 if(!response.ok)throw Error('The model service is unavailable.');
 const queued=await response.json();
 if(typeof queued.event_id!=='string'||!/^[a-zA-Z0-9_-]+$/.test(queued.event_id))throw Error('Invalid model queue response.');
 onStatus('Your message is in the free model queue. Please keep this tab open.');
 const stream=await request(`${ROOT}/${queued.event_id}`,{credentials:'omit',signal});
 if(!stream.ok||!stream.body)throw Error('Could not read the model response.');
 const reader=stream.body.getReader(),decoder=new TextDecoder();let buffer='';
 function parse(block){
  const lines=block.split('\n');const type=lines.find(x=>x.startsWith('event:'))?.slice(6).trim();
  const data=lines.filter(x=>x.startsWith('data:')).map(x=>x.slice(5).trimStart()).join('\n');
  if(type==='error'){let message;try{message=JSON.parse(data);}catch{message=data;}throw Error(typeof message==='string'?message:'Model service error. Please try again.');}
  if(type==='complete'){const output=JSON.parse(data)?.[0];if(!output?.result?.translation||!output?.receipt)throw Error('Incomplete translation response.');return output;}
  return null;
 }
 try{
  while(true){const {value,done}=await reader.read();buffer+=decoder.decode(value,{stream:!done}).replace(/\r\n/g,'\n');let boundary;
   while((boundary=buffer.indexOf('\n\n'))>=0){const block=buffer.slice(0,boundary);buffer=buffer.slice(boundary+2);const output=parse(block);if(output)return output;}
   if(done){if(buffer.trim()){const output=parse(buffer);if(output)return output;}break;}
  }
  throw Error('The connection ended before a translation was returned.');
 }finally{await reader.cancel().catch(()=>{});}
}
