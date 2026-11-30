import test from 'node:test';
import assert from 'node:assert/strict';
import {generateKeyPairSync, sign} from 'node:crypto';
import {verifyReceipt, validateFeedback, withdrawalHash, verifyWithdrawal} from '../lib/research.js';

const {privateKey,publicKey}=generateKeyPairSync('ed25519');
const pem=publicKey.export({type:'spki',format:'pem'});
const result={translation_id:'test-id',direction:'eng2tan',source_text:'Good morning.',translation:'Test output',model_id:'gideongeorge/english-to-tangale-translations',model_revision:'e8f25f76058dbd11cf236f512312584f684a5dfd',created_at:new Date().toISOString(),input_tokens:5,latency_ms:20};
function receipt(value=result){const p=Buffer.from(JSON.stringify(value));return `${p.toString('base64url')}.${sign(null,p,privateKey).toString('base64url')}`;}
const form={adult:true,consent:true,source_text:result.source_text,direction:'eng2tan',accuracy:3,readability:4,ease:4,confidence:'Fluent in both languages',domain:'Everyday conversation',errors:['Meaning changed'],correction:'',comment:'',training_consent:false};
test('signed receipts retain genuine source, model and direction',()=>assert.deepEqual(verifyReceipt(receipt(),pem),result));
test('tampered, expired and wrong-model receipts are rejected',()=>{
 assert.throws(()=>verifyReceipt(receipt().replace(/^./,'X'),pem));
 assert.throws(()=>verifyReceipt(receipt({...result,created_at:'2020-01-01T00:00:00Z'}),pem));
 assert.throws(()=>verifyReceipt(receipt({...result,model_id:'other/model'}),pem));
});
test('feedback requires adult research consent and cannot change the translated source',()=>{
 for(const patch of [{adult:false},{consent:false},{source_text:'changed'},{direction:'tan2eng'},{accuracy:6},{errors:['invented']},{training_consent:'yes'}])assert.throws(()=>validateFeedback({...form,...patch},result));
 const saved=validateFeedback({...form,name:'unrequested name',email:'ignored@example.com'},result);
 assert.equal(saved.training_consent,false); assert.equal(saved.name,undefined); assert.equal(saved.email,undefined);
 assert.equal(validateFeedback({...form,accuracy:null},result).accuracy,null);
});
test('withdrawal uses a hashed unguessable token, not a public identifier alone',()=>{
 const token='a'.repeat(64); const hash=withdrawalHash(token);
 assert.notEqual(hash,token);assert.equal(verifyWithdrawal(token,hash),true);assert.equal(verifyWithdrawal('b'.repeat(64),hash),false);
});
