export const SPACE='gideongeorge/po-tangle-translator';
let cachedKey=null,keyTime=0;
export async function publicKey(refresh=false){
 if(!refresh&&cachedKey&&Date.now()-keyTime<300000)return cachedKey;
 const response=await fetch('https://gideongeorge-po-tangle-translator.hf.space/gradio_api/api/public_key',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({data:[]}),signal:AbortSignal.timeout(15000)
 });
 if(!response.ok)throw Error('Model verification service unavailable.');
 const output=await response.json();
 if(typeof output.data?.[0]!=='string'||!output.data[0].includes('BEGIN PUBLIC KEY'))throw Error('Invalid model verification key.');
 cachedKey=output.data[0];keyTime=Date.now();return cachedKey;
}
