import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {authorised,reviewForResearch,reviewCSV,reviewSummary} from '../lib/review-admin.js';
import {createResearchHandler} from '../lib/research-handler.js';
const key='a-long-random-owner-key-012345678901234567890';
const hash=createHash('sha256').update(key).digest('hex');
const row={source_text:'Hello',translation:'Output',direction:'eng2tan',adult:true,consent:true,accuracy:null,readability:4,ease:5,training_consent:false,withdrawal_hash:'never-send-this',is_test:false};
test('missing configuration and incorrect access keys never authenticate',()=>{
 assert.equal(authorised(`Bearer ${key}`,hash),true);
 for(const [token,value] of [[undefined,hash],[`Bearer ${key}`,undefined],['Bearer wrong',hash],[key,hash]])assert.equal(authorised(token,value),false);
});
test('test and withdrawn reviews are excluded, full text retained and credential fields removed',()=>{
 const result=reviewForResearch('id',row,false);
 assert.equal(result.analysis_eligible,true);assert.equal(result.withdrawal_hash,undefined);assert.equal(result.source_text,'Hello');
 assert.equal(reviewForResearch('id',{...row,is_test:true},false).analysis_eligible,false);
 assert.equal(reviewForResearch('id',row,true).analysis_eligible,false);
 assert.equal(reviewForResearch('id',{...row,consent:false},false).analysis_eligible,false);
});
test('CSV handles quotes, diacritics and spreadsheet formula injection',()=>{
 const csv=reviewCSV([{...reviewForResearch('id',row,false),source_text:' =HYPERLINK("bad")',comment:'Po Tangle, "review"\nŋ'}]);
 assert.ok(csv.includes("' =HYPERLINK"));assert.ok(csv.includes('""review""'));assert.ok(csv.includes('ŋ'));
});
test('summary uses eligible observations and explicit per-rating denominators',()=>{
 const records=[reviewForResearch('a',row,false),reviewForResearch('b',{...row,accuracy:2,readability:2,ease:3},false),reviewForResearch('c',{...row,accuracy:5,is_test:true},false),reviewForResearch('d',row,true)];
 const summary=reviewSummary(records,true);
 assert.equal(summary.eligible,2);assert.equal(summary.excluded,2);assert.deepEqual(summary.ratings.accuracy,{n:1,mean:2});assert.equal(summary.ratings.readability.mean,3);
});
test('unauthorised requests cannot trigger private storage reads',async()=>{
 let calls=0;const handler=createResearchHandler({expectedHash:hash,readPage:async()=>{calls++;return {reviews:[],cursor:null};}});
 const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(v){this.body=v;}};
 await handler({method:'POST',headers:{host:'test',authorization:'Bearer wrong'},body:{}},res);
 assert.equal(res.code,401);assert.equal(calls,0);assert.equal(res.headers['Cache-Control'],'no-store');
 await handler({method:'POST',headers:{host:'test',authorization:`Bearer ${key}`},body:{}},res);
 assert.equal(res.code,200);assert.equal(calls,1);
});
