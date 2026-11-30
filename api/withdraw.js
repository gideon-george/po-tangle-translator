import {get,put} from '@vercel/blob';
import {prepare} from '../lib/http.js';
import {verifyWithdrawal} from '../lib/research.js';
export default async function handler(req,res){
 const form=prepare(req,res);if(!form)return;
 const parts=typeof form.receipt==='string'?form.receipt.trim().split('.'):[];
 if(parts.length!==2||!/^[a-f0-9]{64}$/.test(parts[0])||!/^[a-f0-9]{64}$/.test(parts[1]))return res.status(400).json({error:'Enter the complete withdrawal receipt.'});
 try{
  const stored=await get(`reviews/${parts[0]}.json`,{access:'private',useCache:false});
  if(!stored||stored.statusCode!==200)return res.status(404).json({error:'Receipt not found.'});
  const record=await new Response(stored.stream).json();
  if(!verifyWithdrawal(parts[1],record.withdrawal_hash))return res.status(404).json({error:'Receipt not found.'});
  await put(`withdrawals/${parts[0]}.json`,JSON.stringify({review_id:parts[0],withdrawn_at:new Date().toISOString()}),{access:'private',addRandomSuffix:false,allowOverwrite:true,contentType:'application/json'});
  return res.status(200).json({message:'Your review is marked for exclusion from future research analysis and training. Audit copies may remain in storage.'});
 }catch{return res.status(503).json({error:'Withdrawal is temporarily unavailable. Keep your receipt and try again.'});}
}
