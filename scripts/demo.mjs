// Local-only fixtures: never imported by the deployable Worker.
import {BOOKS} from '../worker/model.mjs';
export const DEMO_NOW=Date.parse('2030-01-15T18:00:00Z');
const iso=minutes=>new Date(DEMO_NOW+minutes*60000).toISOString();
export function demoEvents(sport='NBA') {
 return [['Harbor Owls','Summit Foxes'],['Cedar Comets','Valley Sparks'],['Maple Meteors','Lake Lynx']].map(([home,away],i)=>({
 id:(sport==='NBA'?'':Buffer.from(sport).toString('hex').slice(0,24))+String(i+1).repeat(sport==='NBA'?32:32-Math.min(Buffer.byteLength(sport)*2,24)),sport,home,away,starts:iso(i===2?-60:120+i*60),
 quotes:BOOKS.flatMap((book,b)=>{
 const updated=iso(b===2?-25:-2),decimal=1.9+b*.05;
 const q=(market,name,point=null,description='')=>({book,market,name,point,description,decimal,updated});
 return [q('h2h',home),...(b===3?[]:[q('h2h',away)]),q('spreads',home,b===3?-4.5:-3.5),q('spreads',away,3.5),q('totals','Over',210.5),q('totals','Under',210.5),q('player_points','Over',20.5,'Alex Example')];
 })
 }));
}
export async function demoResponse(request,worker){
 const u=new URL(request.url),path=u.pathname;
 const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
 if(request.method!=='GET')return json({error:'Method not allowed.'},405);
 if(path.startsWith('/api/')){
 const sport=u.searchParams.get('sport')||'NBA',events=demoEvents(sport),meta={demo:true,fetchedAt:iso(0),remaining:null,books:BOOKS};
 if(path==='/api/sports')return json({...meta,sports:[{key:'NBA',title:'Demo basketball',group:'Fictional'}]});
 if(path==='/api/odds')return json({...meta,events:events.map(e=>({...e,quotes:e.quotes.filter(q=>q.market!=='player_points')}))});
 const event=events.find(e=>e.id===u.searchParams.get('event'));
 if(!event)return json({error:'Demo event not found.'},404);
 if(path==='/api/markets')return json({...meta,markets:['h2h','spreads','totals','player_points']});
 if(path==='/api/event-odds')return json({...meta,events:[{...event,quotes:event.quotes.filter(q=>q.market===u.searchParams.get('market'))}]});
 return json({error:'Unknown demo endpoint.'},404);
 }
 const response=await worker.fetch(request,{}, {waitUntil:()=>{}});
 if(!response.headers.get('content-type')?.includes('text/html'))return response;
 const label='Demo — fictional data, not live prices';
 let html=await response.text();
 html=html.replace('<body>','<body><div role="status" style="position:sticky;top:0;z-index:100;background:#f6c453;color:#171717;padding:12px;text-align:center;font-weight:bold">'+label+' · Fixed clock: Jan 15, 2030</div>');
 html=html.replace('<script type="module">','<script>globalThis.LINE_LAB_DEMO=true;</script><script type="module">');
 html=html.replace('Real sportsbook data','Fictional demo data').replace('US feed · 4 sportsbooks','Demo fixtures · 4 book labels');
 html=html.replace('Your sportsbook comparison',label);
 return new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
}
