import {prepare} from './http.js';
import {authorised} from './review-admin.js';
export function createResearchHandler({expectedHash,readPage}){
 return async function handler(req,res){
  const body=prepare(req,res);if(!body)return;
  if(!expectedHash)return res.status(503).json({error:'Researcher access has not been configured yet. Reviews remain private.'});
  if(!authorised(req.headers.authorization,expectedHash))return res.status(401).json({error:'The researcher access key is incorrect.'});
  if(body.cursor!=null&&(typeof body.cursor!=='string'||body.cursor.length>4096))return res.status(400).json({error:'Invalid page cursor.'});
  try{return res.status(200).json(await readPage(body.cursor||undefined));}
  catch{return res.status(503).json({error:'Could not read the complete review page. Please try again. No partial data has been returned.'});}
 };
}
