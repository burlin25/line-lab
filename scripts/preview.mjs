import http from 'node:http';
import {readFile} from 'node:fs/promises';
import {createInterface} from 'node:readline';
import {demoResponse} from './demo.mjs';
const demo=process.argv.includes('--demo');
let key=demo?undefined:process.env.ODDS_API_KEY;
if(!demo&&!key){console.log('Ready for preview secret on stdin (use a terminal with echo disabled).');const input=createInterface({input:process.stdin,terminal:false});key=await new Promise(resolve=>input.once('line',resolve));input.close()}
const cached=new Map();globalThis.caches={open:async()=>({match:async req=>{const hit=cached.get(req.url);return hit&&hit.expires>Date.now()?hit.response.clone():undefined},put:async(req,response)=>{let maxAge=Number(/max-age=(\d+)/.exec(response.headers.get('cache-control'))?.[1]||900);cached.set(req.url,{expires:Date.now()+maxAge*1000,response:response.clone()})}})};
const source=await readFile(new URL('../worker/index.js',import.meta.url),'utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
const server=http.createServer(async(req,res)=>{try{const request=new Request('http://127.0.0.1:5175'+req.url,{method:req.method});const response=demo?await demoResponse(request,worker):await worker.fetch(new Request('http://127.0.0.1:5175'+req.url,{method:req.method}),{ODDS_API_KEY:key},{waitUntil:p=>p.catch(()=>{})});res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()))}catch{res.writeHead(500,{'Content-Type':'application/json'});res.end('{"error":"Local preview failed."}')}});
server.listen(5175,'127.0.0.1',()=>console.log('Local: http://127.0.0.1:5175'));
