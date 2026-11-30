import test from 'node:test';
import assert from 'node:assert/strict';
import {translateRemote} from '../src/transport.js';
test('anonymous browser transport omits credentials and reads fragmented completion events',async()=>{
 const calls=[];const encoder=new TextEncoder();
 const mock=async(url,options)=>{calls.push({url,options});if(calls.length===1)return new Response(JSON.stringify({event_id:'abc123'}),{status:200});return new Response(new ReadableStream({start(c){for(const chunk of ['event: heartbeat\ndata: null\n\n','event: complete\nda','ta: [{"result":{"translation":"Hello"},"receipt":"signed"}]\n\n'])c.enqueue(encoder.encode(chunk));c.close();}}));};
 const output=await translateRemote('message','tan2eng',()=>{},mock);
 assert.equal(output.result.translation,'Hello');assert.equal(calls[0].options.credentials,'omit');assert.equal(calls[1].options.credentials,'omit');assert.deepEqual(JSON.parse(calls[0].options.body).data,['message','tan2eng']);
});
test('model errors and incomplete streams are surfaced without invented output',async()=>{
 for(const stream of ['event: error\ndata: "GPU quota exceeded"\n\n','event: heartbeat\ndata: null\n\n']){
 let count=0;const mock=async()=>++count===1?new Response('{"event_id":"id"}'):new Response(stream);
 await assert.rejects(translateRemote('text','eng2tan',()=>{},mock));
 }
});
