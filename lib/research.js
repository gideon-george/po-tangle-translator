import {createHash,createPublicKey,timingSafeEqual,verify} from 'node:crypto';
export const MODELS={
 eng2tan:{id:'gideongeorge/english-to-tangale-translations',revision:'e8f25f76058dbd11cf236f512312584f684a5dfd'},
 tan2eng:{id:'gideongeorge/tangale-to-english-translations',revision:'cecaa5aa45bc553696d5f1d1e7c9c2d0bcd85660'}
};
export const ERROR_TYPES=['Meaning changed','Missing words','Added text','Spelling or diacritics','Unintended Hausa','Hard to understand','Other'];
export function verifyReceipt(receipt,pem,now=Date.now()){
 if(typeof receipt!=='string'||receipt.length>18000)throw Error('Invalid translation receipt.');
 const parts=receipt.split('.'); if(parts.length!==2)throw Error('Invalid translation receipt.');
 const bytes=Buffer.from(parts[0],'base64url');
 if(!verify(null,bytes,createPublicKey(pem),Buffer.from(parts[1],'base64url')))throw Error('Translation receipt could not be verified.');
 const data=JSON.parse(bytes.toString('utf8')); const spec=MODELS[data.direction];
 const age=now-Date.parse(data.created_at);
 if(!Number.isFinite(age)||age< -60000||age>86400000)throw Error('This review link has expired. Translate the message again.');
 if(!spec||data.model_id!==spec.id||data.model_revision!==spec.revision)throw Error('Unknown model version.');
 if(typeof data.translation_id!=='string'||typeof data.source_text!=='string'||typeof data.translation!=='string')throw Error('Incomplete receipt.');
 return data;
}
export function validateFeedback(form,result){
 if(form.adult!==true||form.consent!==true)throw Error('Confirm that you are 18 or older and agree to the research review.');
 if(form.source_text!==result.source_text||form.direction!==result.direction)throw Error('The message changed. Translate it again before reviewing.');
 for(const field of ['accuracy','readability','ease'])if(!(field==='accuracy'&&form[field]===null)&&(!Number.isInteger(form[field])||form[field]<1||form[field]>5))throw Error('Choose a rating from 1 to 5.');
 if(!['Fluent in both languages','Learning Po Tangle','Fluent in English','Fluent in Po Tangle','Prefer not to say'].includes(form.confidence))throw Error('Choose your language confidence.');
 if(!['Everyday conversation','Religious','Education','Health','Other','Prefer not to say'].includes(form.domain))throw Error('Choose a message domain.');
 if(!Array.isArray(form.errors)||form.errors.some(x=>!ERROR_TYPES.includes(x))||new Set(form.errors).size!==form.errors.length)throw Error('Invalid error categories.');
 for(const field of ['correction','comment'])if(typeof form[field]!=='string'||form[field].length>2000)throw Error('Keep optional text under 2,000 characters.');
 if(typeof form.training_consent!=='boolean')throw Error('Choose whether future training use is allowed.');
 return {...result,adult:true,consent:true,accuracy:form.accuracy,readability:form.readability,ease:form.ease,confidence:form.confidence,domain:form.domain,errors:form.errors,correction:form.correction.trim(),comment:form.comment.trim(),training_consent:form.training_consent,protocol_version:'2026-11-30-v1'};
}
export function withdrawalHash(token){return createHash('sha256').update(token).digest('hex');}
export function verifyWithdrawal(token,hash){if(typeof token!=='string'||!/^[a-f0-9]{64}$/.test(token)||typeof hash!=='string'||!/^[a-f0-9]{64}$/.test(hash))return false;return timingSafeEqual(Buffer.from(withdrawalHash(token),'hex'),Buffer.from(hash,'hex'));}
