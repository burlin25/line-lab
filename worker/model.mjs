export const BOOKS=['FanDuel','DraftKings','BetMGM','Caesars'];
export const MARKET_NAMES={h2h:'Moneyline',spreads:'Spread',totals:'Total',alternate_spreads:'Alternate spreads',alternate_totals:'Alternate totals',team_totals:'Team totals'};
export function marketName(key){return MARKET_NAMES[key]||key.replaceAll('_',' ').replace(/\b\w/g,c=>c.toUpperCase())}
export function pickKey(p){return JSON.stringify([p.eventId,p.market,p.name,p.description||'',p.point??null])}
export function samePick(q,p){return q.market===p.market&&q.name===p.name&&(q.description||'')===(p.description||'')&&(q.point??null)===(p.point??null)}
export function fresh(q,now=Date.now()){let t=Date.parse(q.updated);return Number.isFinite(t)&&t<=now+60000&&now-t<=900000&&Number.isFinite(q.decimal)&&q.decimal>1}
export function american(decimal){if(!Number.isFinite(decimal)||decimal<=1)return '—';let n=decimal>=2?Math.round((decimal-1)*100):Math.round(-100/(decimal-1));return (n>0?'+':'')+n}
export function label(p){return [p.description,p.name,p.point==null?'':(/spread/.test(p.market)&&p.point>0?'+':'')+p.point].filter(Boolean).join(' ')}
export function selections(event,market,now=Date.now()){const groups=new Map();for(const q of event.quotes.filter(q=>q.market===market)){const p={eventId:event.id,sport:event.sport,home:event.home,away:event.away,starts:event.starts,market:q.market,name:q.name,description:q.description,point:q.point};const key=pickKey(p);if(!groups.has(key))groups.set(key,{...p,key,quotes:[]});groups.get(key).quotes.push(q)}return [...groups.values()].map(p=>({...p,best:p.quotes.filter(q=>fresh(q,now)).sort((a,b)=>b.decimal-a.decimal)[0]||null})).sort((a,b)=>a.name.localeCompare(b.name)||(a.point??0)-(b.point??0))}
export function compare(picks,events,mode='singles',now=Date.now()){
 const warnings=[];let sameGame=new Set(picks.map(p=>p.eventId)).size!==picks.length;
 if(mode==='parlay'&&picks.length<2)warnings.push('Add at least two selections from different games to compare a parlay.');
 if(mode==='parlay'&&sameGame)warnings.push('Same-game selections need a sportsbook’s correlated parlay quote. Multiplying these prices would be misleading.');
 const legs=picks.map(p=>{let e=events.find(e=>e.id===p.eventId&&e.sport===p.sport),started=!e||Date.parse(e.starts)<=now;let quotes=started?[]:e.quotes.filter(q=>samePick(q,p)&&fresh(q,now));let byBook=new Map();for(const q of quotes)if(!byBook.has(q.book)||byBook.get(q.book).decimal<q.decimal)byBook.set(q.book,q);return {pick:p,started,quotes:[...byBook.values()].sort((a,b)=>b.decimal-a.decimal)}});
 let eligible=picks.length>0&&(mode!=='parlay'||(picks.length>=2&&!sameGame));
 let books=BOOKS.map(book=>{let offers=legs.map(l=>l.quotes.find(q=>q.book===book));let complete=eligible&&offers.every(Boolean);return {book,matched:offers.filter(Boolean).length,total:picks.length,offers,complete,decimal:complete&&mode==='parlay'?offers.reduce((n,q)=>n*q.decimal,1):null,average:complete?offers.reduce((n,q)=>n+q.decimal,0)/offers.length:null}}).sort((a,b)=>Number(b.complete)-Number(a.complete)||(mode==='parlay'?(b.decimal??0)-(a.decimal??0):(b.average??0)-(a.average??0)));
 if(legs.some(l=>l.started))warnings.push('A selected game has started or is missing from the refreshed feed. It is excluded from comparison.');
 if(legs.some(l=>!l.quotes.length))warnings.push('Some selections have no fresh matching quote. Refresh or remove them; different point lines are not substitutes.');
 if(eligible&&!books.some(b=>b.complete))warnings.push('No sportsbook has a fresh, exact match for every selection. Compare singles individually or revise the slip.');
 return {legs,books,warnings,sameGame,eligible};
}
