import {put} from '@vercel/blob';
import {randomBytes,createHash} from 'node:crypto';
import {prepare} from '../lib/http.js';
import {publicKey} from '../lib/space.js';
import {verifyReceipt,validateFeedback,withdrawalHash} from '../lib/research.js';
export default async function handler(req,res){
 const form=prepare(req,res);if(!form)return;
 if(!process.env.BLOB_STORE_ID&&!process.env.BLOB_READ_WRITE_TOKEN)return res.status(503).json({error:'Research reviews are temporarily unavailable. Translation is still available.'});
 let result;
 try{
  let key=await publicKey();
  try{result=verifyReceipt(form.receipt,key);}catch{key=await publicKey(true);result=verifyReceipt(form.receipt,key);}
  const record=validateFeedback(form,result);
  // Synthetic deployment checks are never human-participant observations.
  record.is_test=result.source_text.startsWith('[DEPLOYMENT TEST]');
  const id=createHash('sha256').update(result.translation_id).digest('hex');
  const token=randomBytes(32).toString('hex');
  await put(`reviews/${id}.json`,JSON.stringify({...record,submitted_at:new Date().toISOString(),withdrawal_hash:withdrawalHash(token)}),{access:'private',addRandomSuffix:false,allowOverwrite:false,contentType:'application/json'});
  return res.status(201).json({receipt:`${id}.${token}`,message:'Thank you. Your review has been saved privately.'});
 }catch(error){
  if(error?.constructor?.name==='BlobPathnameConflictError')return res.status(409).json({error:'A review has already been submitted for this translation.'});
  const expected=/receipt|review link|model version|Confirm|message changed|rating|Choose|Invalid error|optional text|future training|Incomplete/.test(error.message||'');
  return res.status(expected?400:503).json({error:expected?error.message:'Could not save your review. Please try again shortly.'});
 }
}
