import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {demoResponse,demoEvents,DEMO_NOW} from './demo.mjs';
import {compare,selections} from '../worker/model.mjs';
const source=await readFile('worker/index.js','utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
let requests=0;globalThis.fetch=()=>{requests++;throw Error('Provider access forbidden')};
const request=path=>new Request('http://localhost'+path);
for(const path of ['/api/sports','/api/odds?sport=NBA','/api/markets?event='+ '1'.repeat(32),'/api/event-odds?event='+'1'.repeat(32)+'&market=player_points']){
 const response=await demoResponse(request(path),worker);assert.equal(response.status,200);assert.equal((await response.json()).demo,true);
}
const html=await (await demoResponse(request('/'),worker)).text();
assert(html.includes('Demo — fictional data, not live prices'));assert(html.includes('globalThis.LINE_LAB_DEMO=true'));
assert(!source.includes('globalThis.LINE_LAB_DEMO=true'));
assert.equal((await worker.fetch(request('/api/odds'),{},{})).status,503);
assert.notEqual(demoEvents('NFL')[0].id,demoEvents('NBA')[0].id);
const events=demoEvents(),picks=events.map(e=>selections(e,'h2h',DEMO_NOW).find(p=>p.name===e.home));
assert.equal(compare(picks.slice(0,2),events,'parlay',DEMO_NOW).books.filter(b=>b.complete).length,3);
assert(!compare([picks[0]],events,'singles',DEMO_NOW).legs[0].quotes.some(q=>q.book==='BetMGM'));
assert.equal(compare([picks[2]],events,'singles',DEMO_NOW).legs[0].quotes.length,0);
assert.equal(compare([picks[0],picks[0]],events,'parlay',DEMO_NOW).eligible,false);
const spread=selections(events[0],'spreads',DEMO_NOW).find(p=>p.point===-3.5);
assert(!compare([spread],events,'singles',DEMO_NOW).legs[0].quotes.some(q=>q.book==='Caesars'));
const away=selections(events[0],'h2h',DEMO_NOW).find(p=>p.name===events[0].away);
assert(!compare([away],events,'singles',DEMO_NOW).legs[0].quotes.some(q=>q.book==='Caesars'));
assert.equal(requests,0);
const client=await readFile('worker/client.js','utf8');
assert(client.includes("demo?'line-lab-demo-slip-v1':'line-lab-slip-v2'"));
console.log('Demo routes, zero provider requests, live failure isolation, clock, stale/missing/mismatched quotes, started games and same-game restrictions passed.');
