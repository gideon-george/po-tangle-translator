import {Client} from '@gradio/client';
export const SPACE='gideongeorge/po-tangle-translator';
let cachedKey=null,keyTime=0;
export async function publicKey(refresh=false){
 if(!refresh&&cachedKey&&Date.now()-keyTime<300000)return cachedKey;
 const client=await Client.connect(SPACE);
 const output=await client.predict('/public_key',[]);
 cachedKey=output.data[0];keyTime=Date.now();return cachedKey;
}
