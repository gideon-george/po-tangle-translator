export function prepare(req,res){
 res.setHeader('Cache-Control','no-store');res.setHeader('Content-Type','application/json');
 if(req.method!=='POST'){res.setHeader('Allow','POST');res.status(405).json({error:'Use POST.'});return null;}
 if(req.headers.origin){try{if(new URL(req.headers.origin).host!==req.headers.host)throw Error();}catch{res.status(403).json({error:'Request origin is not allowed.'});return null;}}
 try{const body=typeof req.body==='string'?JSON.parse(req.body):req.body;if(!body||JSON.stringify(body).length>24000)throw Error();return body;}catch{res.status(400).json({error:'Invalid request.'});return null;}
}
