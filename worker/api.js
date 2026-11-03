const SPORTS={NBA:'basketball_nba',NFL:'americanfootball_nfl',NHL:'icehockey_nhl',MLB:'baseball_mlb',NCAAF:'americanfootball_ncaaf',NCAAB:'basketball_ncaab',EPL:'soccer_epl',WNBA:'basketball_wnba'};
const BOOK_KEYS={fanduel:'FanDuel',draftkings:'DraftKings',betmgm:'BetMGM',williamhill_us:'Caesars'};
const BOOKS=Object.values(BOOK_KEYS),pending=new Map();
function json(body,status=200){return new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json','Cache-Control':'no-store'}})}
function normalizeEvent(e,sport){return {id:e.id,sport,home:e.home_team,away:e.away_team,starts:e.commence_time,quotes:(e.bookmakers||[]).flatMap(b=>{const book=BOOK_KEYS[b.key];if(!book)return [];return (b.markets||[]).flatMap(m=>(m.outcomes||[]).filter(o=>typeof o.name==='string'&&Number.isFinite(o.price)&&o.price>1&&(o.point==null||Number.isFinite(o.point))).map(o=>({book,market:m.key,name:o.name,description:o.description||'',point:o.point??null,decimal:o.price,updated:m.last_update||b.last_update||null})))})}}
async function api(request,env,ctx){
 const u=new URL(request.url),path=u.pathname;
 const sport=u.searchParams.get('sport')||'NBA',sportKey=SPORTS[sport]||sport;
 if(path!=='/api/sports'&&!/^[a-z][a-z0-9_]{2,79}$/.test(sportKey))return json({error:'Unsupported sport.'},400);
 const event=u.searchParams.get('event'),market=u.searchParams.get('market');
 if(['/api/markets','/api/event-odds'].includes(path)&&!(/^[a-f0-9]{32}$/.test(event||'')))return json({error:'Invalid event.'},400);
 if(path==='/api/event-odds'&&!/^[a-z][a-z0-9_]{1,79}$/.test(market||''))return json({error:'Invalid market.'},400);
 if(!env.ODDS_API_KEY)return json({error:'The odds feed is not configured.'},503);
 const route=path==='/api/sports'?'/v4/sports':`/v4/sports/${sportKey}`+(path==='/api/odds'?'/odds':`/events/${event}/`+(path==='/api/markets'?'markets':'odds'));
 const cacheId=JSON.stringify([route,market]),ttl=path==='/api/sports'?3600:900;
 let cache;try{cache=await globalThis.caches?.open('line-lab-market-v3')}catch{}
 const cacheKey=new Request(new URL('/__cache/'+encodeURIComponent(cacheId),request.url));
 try{if(cache){const hit=await cache.match(cacheKey);if(hit)return json(await hit.json())}}catch{}
 if(pending.has(cacheId)){const data=await pending.get(cacheId);return json(data,data.error?502:200)}
 const job=(async()=>{
 const upstream=new URL('https://api.the-odds-api.com'+route),params={apiKey:env.ODDS_API_KEY};
 if(path!=='/api/sports')Object.assign(params,{regions:'us',bookmakers:Object.keys(BOOK_KEYS).join(',')});
 if(path==='/api/odds'||path==='/api/event-odds')Object.assign(params,{markets:path==='/api/odds'?'h2h,spreads,totals':market,oddsFormat:'decimal'});
 upstream.search=new URLSearchParams(params);
 let response;try{response=await fetch(upstream,{signal:AbortSignal.timeout(15000)})}catch{return {error:'The odds provider could not be reached. Try again shortly.'}}
 if(!response.ok)return {error:response.status===401?'The odds provider rejected the API key.':response.status===429?'The odds quota or rate limit has been reached.':response.status===404?'This event or league is no longer available.':'The odds provider returned an error ('+response.status+').'};
 let raw;try{raw=await response.json()}catch{return {error:'The provider returned an invalid response.'}}
 const data={fetchedAt:new Date().toISOString(),remaining:response.headers.get('x-requests-remaining'),books:BOOKS};
 if(path==='/api/sports'){if(!Array.isArray(raw))return {error:'Unexpected sports response.'};data.sports=raw.filter(s=>s.active&&!s.has_outrights).map(s=>({key:s.key,title:s.title,group:s.group}))}
 else if(path==='/api/markets'){data.markets=[...new Set((raw.bookmakers||[]).filter(b=>BOOK_KEYS[b.key]).flatMap(b=>(b.markets||[]).map(m=>m.key)))].sort()}
 else{if(path==='/api/odds'&&!Array.isArray(raw))return {error:'Unexpected odds response.'};data.events=(Array.isArray(raw)?raw:[raw]).map(e=>normalizeEvent(e,sport)).filter(e=>e.id&&e.quotes.length).sort((a,b)=>a.starts.localeCompare(b.starts))}
 if(cache){const saved=new Response(JSON.stringify(data),{headers:{'Content-Type':'application/json','Cache-Control':'public,max-age='+ttl}});ctx.waitUntil(cache.put(cacheKey,saved).catch(()=>{}))}
 return data;
 })();pending.set(cacheId,job);try{const data=await job;return json(data,data.error?502:200)}finally{pending.delete(cacheId)}
}
export default {async fetch(request,env,ctx){const path=new URL(request.url).pathname;if(request.method!=='GET')return json({error:'Method not allowed.'},405);if(['/api/odds','/api/sports','/api/markets','/api/event-odds'].includes(path))return api(request,env,ctx);if(path==='/'||path==='/index.html')return new Response(HTML,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});return new Response('Not found',{status:404})}};
