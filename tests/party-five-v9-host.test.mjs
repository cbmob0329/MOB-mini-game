import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import vm from 'node:vm';
import {PartyFive,gameIds,chargeCover} from '../party-five-v9/party-five.mjs';
import Host from '../party-five-v9-host.js';
const here=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const original=existsSync(new URL('../../base/game.js',import.meta.url))?here('../../base/game.js'):execFileSync('git',['-C',process.env.MOB_MINI_BASE||'.','show','5c12d4f347f8659321f4f63bee1e48890defe282:game.js'],{encoding:'utf8',maxBuffer:8*1024*1024}), patched=here('../game.js');
function ledger(s){
 const a=s.indexOf('const GAMES=['),b=s.indexOf('function legacyGameIndex',a);
 return vm.runInNewContext(s.slice(a,b)+';JSON.stringify({all:GAMES,active:activeGameIndices().map(i=>GAMES[i].key)})',{window:{MobPartyFiveV9Host:Host}});
}
test('exact runtime catalogue is 95 active => 100, no historic entry changed',()=>{
 const before=JSON.parse(ledger(original)),after=JSON.parse(ledger(patched));
 assert.equal(before.all.length,176);assert.equal(before.active.length,95);assert.equal(after.active.length,100);
 assert.deepEqual(after.all.slice(0,before.all.length),before.all);
 assert.deepEqual(after.active.slice(0,95),before.active);
 assert.deepEqual(after.active.slice(95),['chargeJumpV9Mob','clockworkV9Mob','halfFeastV9Mob','dendenHeadspin','dendenRabbitEscape']);
 assert(!after.all.some(g=>['skyPancakeV9Mob','nightTinsV9Mob','denden1990'].includes(g.key)));
 assert.deepEqual(Host.entries.map(d=>d.sourceId),gameIds);assert.equal(new Set(after.all.map(g=>g.key)).size,181);
 assert.equal(new Set(after.all.map(g=>g.no)).size,181);
 assert.equal(after.all.find(g=>g.no===175).removed,true);assert.equal(after.all.find(g=>g.no===42).removed,true);
 assert.deepEqual(Object.keys(PartyFive.games).map(Number),[...gameIds].sort((a,b)=>a-b));
});
test('real host production rules, CPU, native record and retry are reused, scores not renormalized',async()=>{
 const after=JSON.parse(ledger(patched)),records={},calls=[];
 const context={window:{MobPartyFiveV9Host:{...Host,load:async()=>PartyFive,run:o=>calls.push(o)},MobPartyCore:{characterRank:()=>2,cpuScore:()=>63}},GAMES:after.all,state:{records},screen:{},gameFit(){},esc:x=>String(x).replaceAll('<','&lt;'),isGameRunValid:()=>true,recordScreen:(...x)=>calls.push(x),partyCleanups:[]};
 const from=patched.indexOf('async function startFiveV9('),to=patched.indexOf('function startApprovedArcade(',from);
 const p0=patched.indexOf('function performancePoints('),p1=patched.indexOf('\n  if(GAMES[gameIndex]?.key===\'catcherExtremeMob\')',p0);
 const c0=patched.indexOf('function simulateOneCpu('),c1=patched.indexOf('\n  if(GAMES[gameIndex]?.key===\'catcherExtremeMob\')',c0);
 const r0=patched.indexOf('function scoreRuleForGame('),r1=patched.indexOf('\n  if(OCTOBER_RULES',r0);
 vm.createContext(context);
 vm.runInContext(patched.slice(from,to)+patched.slice(p0,p1)+'}\n'+patched.slice(c0,c1)+'}\n'+patched.slice(r0,r1)+'}',context);
 const def=Host.entries[0],player={id:'p1'},idx=after.all.length-5;
 await context.startFiveV9(def,player,0,16);assert.equal(calls[0].engine,PartyFive);
 calls[0].done(68,'<独自表示>');assert.equal(records[def.key].p1,68);assert.equal(calls[1][0],idx);assert.equal(calls[1][3],'68<small>pt</small>');assert.match(calls[1][4],/&lt;/);
 assert.equal(context.performancePoints(idx,68),68);context.simulateOneCpu(idx,{id:'cpu'});assert.equal(records[def.key].cpu,63);assert.match(context.scoreRuleForGame(idx),/10秒で5着地/);
 const html=here('../index.html');assert(html.indexOf('party-five-v9-host.js')<html.indexOf('game.js?v=20261203-five-v9'));
 assert.match(patched,/document\.getElementById\("soloReplay"\).*startFreeGame\(gameIndex\)/);
});
function element(){
 const proxy=new Proxy({canvas:null,measureText:()=>({width:50})},{get:(t,k)=>t[k]||(()=>({addColorStop(){}})),set:(t,k,v)=>(t[k]=v,true)});
 const handlers=new Map(),el={children:{},handlers,style:{},dataset:{},getBoundingClientRect:()=>({left:0,top:0,width:300,height:372}),setAttribute(){},remove(){},releasePointerCapture(){},setPointerCapture(){},addEventListener(n,f){handlers.set(n,f);},querySelector(s){return this.children[s]??=element();},getContext(){proxy.canvas=el;return proxy;}};
 return el;
}
test('all three approved legacy engines boot through host canvas/countdown, pause freezes time, each delivers once',async()=>{
 let raf=0,pending=new Map();
 globalThis.document=Object.assign(element(),{createElement:element,hidden:false});
 globalThis.addEventListener=()=>{};
 globalThis.Image=class{complete=true;naturalWidth=0;};
 globalThis.ResizeObserver=class{observe(){}disconnect(){}};
 globalThis.requestAnimationFrame=f=>{pending.set(++raf,f);return raf;};
 globalThis.cancelAnimationFrame=id=>pending.delete(id);
 const tmp=globalThis.Path2D;globalThis.Path2D=class {};
 assert.equal(Host.entries.length,3);
 try{
  for(const def of Host.entries){
   const screen=element(),runs=[],deliveries=[];let view,start=0,cleanups=[];
   const spy={...PartyFive,create(...args){start++; const s=PartyFive.create(...args);runs.push(s);return s;}};
   // Build real core states and rendering ops, but keep native paint focused on geometry
   // independently verified with the portable suite (node has no canvas/SVG renderer).
   spy.paint=(ctx,ops)=>assert(Array.isArray(ops)&&ops.length>0);
   screen.replaceChildren=v=>{view=v;};
   const h=Host.run({def,engine:spy,screen,player:{name:'MOB',img:'none'},esc:String,countdown:()=>view.dataset.phase==='ready',valid:()=>true,done:(...a)=>deliveries.push(a),own:d=>cleanups.push(d)});
   assert.equal(await h.ready,true);assert.equal(start,1);assert.equal(view.dataset.phase,'play');
   let now=0;
   function frame(ms){now+=ms;const pairs=[...pending];pending.clear();pairs.forEach(([,cb])=>cb(now));}
   frame(20);frame(20);const state=runs[0],pause=view.querySelector('[data-pause]');
   pause.handlers.get('click')();const frozen=state.t;for(let n=0;n<10;n++)frame(100);assert.equal(state.t,frozen);
   pause.handlers.get('click')();for(let n=0;n<120;n++)frame(100);
   assert(Math.abs(state.t-10)<1e-8);assert.equal(deliveries.length,1);assert.equal(deliveries[0][0],0);
   cleanups.forEach(fn=>fn());assert.equal(deliveries.length,1);
  }
 }finally{globalThis.Path2D=tmp;}
});

test('new playerless art covers 480×600 without stretch; plaque remains inside view and cover never touches core state',()=>{
 const b=chargeCover(1536,864,488,600);
 assert(Math.abs(b.sw/b.sh-488/600)<1e-9);
 assert(b.sx<=315&&b.sx+b.sw>=628);
 assert(b.sy>=0&&b.sy+b.sh<=864);
 assert.equal(PartyFive.defs[1].seconds,10);
 const s=PartyFive.create(2,7);assert.equal(s.score,0);assert.equal(s.target.w,122);
});
