import {createHash,timingSafeEqual} from 'node:crypto';
export {reviewForResearch,reviewCSV,reviewSummary} from './review-data.js';
export function authorised(header,expectedHash){
 if(typeof expectedHash!=='string'||!/^[a-f0-9]{64}$/.test(expectedHash)||typeof header!=='string'||!header.startsWith('Bearer ')||header.length>300)return false;
 const key=header.slice(7);if(key.length<32)return false;
 const actual=createHash('sha256').update(key).digest();
 return timingSafeEqual(actual,Buffer.from(expectedHash,'hex'));
}
