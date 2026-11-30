import {list,get} from '@vercel/blob';
import {reviewForResearch} from '../lib/review-data.js';
import {createResearchHandler} from '../lib/research-handler.js';
async function readPage(cursor){
 const page=await list({prefix:'reviews/',limit:25,cursor});const reviews=[];
 // Bounded concurrency keeps large collections within function and storage limits.
 for(let offset=0;offset<page.blobs.length;offset+=5){
  const batch=await Promise.all(page.blobs.slice(offset,offset+5).map(async blob=>{
   const match=/^reviews\/([a-f0-9]{64})\.json$/.exec(blob.pathname);if(!match)return null;
   const [stored,withdrawal]=await Promise.all([get(blob.pathname,{access:'private',useCache:false}),get(`withdrawals/${match[1]}.json`,{access:'private',useCache:false})]);
   if(!stored||stored.statusCode!==200)throw Error('Review could not be read.');
   if(withdrawal&&withdrawal.statusCode!==200)throw Error('Withdrawal status could not be confirmed.');
   return reviewForResearch(match[1],await new Response(stored.stream).json(),Boolean(withdrawal));
  }));reviews.push(...batch.filter(Boolean));
 }
 return {reviews,cursor:page.hasMore?page.cursor:null,loaded_at:new Date().toISOString()};
}
export default createResearchHandler({expectedHash:process.env.RESEARCHER_KEY_HASH,readPage});
