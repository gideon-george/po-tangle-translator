const FIELDS=['translation_id','direction','source_text','translation','model_id','model_revision','created_at','submitted_at','input_tokens','latency_ms','serving_precision','serving_device','num_beams','max_new_tokens','adult','consent','accuracy','readability','ease','confidence','domain','errors','correction','comment','training_consent','protocol_version','is_test'];
export function reviewForResearch(id,record,withdrawn){
 const result={review_id:id};for(const key of FIELDS)if(Object.hasOwn(record,key))result[key]=record[key];
 result.is_test=record.is_test===true||record.source_text?.startsWith('[DEPLOYMENT TEST]')===true;
 result.withdrawn=withdrawn===true;
 result.analysis_eligible=record.adult===true&&record.consent===true&&!result.is_test&&!result.withdrawn;
 result.training_eligible=result.analysis_eligible&&record.training_consent===true;
 return result;
}
function csvCell(value){
 let text=Array.isArray(value)?value.join('; '):value==null?'':String(value);
 if(/^[\s]*[=+\-@]/.test(text))text="'"+text;
 return '"'+text.replaceAll('"','""')+'"';
}
export function reviewCSV(records){
 const fields=['review_id',...FIELDS,'withdrawn','analysis_eligible','training_eligible'];
 return '\uFEFF'+[fields.map(csvCell).join(','),...records.map(record=>fields.map(key=>csvCell(record[key])).join(','))].join('\r\n');
}
export function reviewSummary(records,complete){
 const eligible=records.filter(x=>x.analysis_eligible);const ratings={};
 for(const key of ['accuracy','readability','ease']){const values=eligible.map(x=>x[key]).filter(x=>Number.isInteger(x)&&x>=1&&x<=5);ratings[key]={n:values.length,mean:values.length?Number((values.reduce((a,b)=>a+b,0)/values.length).toFixed(3)):null};}
 const directions={},domains={};for(const row of eligible){directions[row.direction]=(directions[row.direction]||0)+1;domains[row.domain||'Unspecified']=(domains[row.domain||'Unspecified']||0)+1;}
 return {complete,total_loaded:records.length,eligible:eligible.length,excluded:records.length-eligible.length,withdrawn:records.filter(x=>x.withdrawn).length,tests:records.filter(x=>x.is_test).length,training_eligible:eligible.filter(x=>x.training_eligible).length,ratings,directions,domains};
}
