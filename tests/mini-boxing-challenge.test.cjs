const {test}=require('node:test');
const a=require('node:assert/strict');
const E=require('../ports/boxing-challenge/rules.js');
const D=require('../party-random-games.js');
test('match score boundaries include 0 and 100, with ordinary and instant timing',()=>{
 for(const [i,key,winner] of [[0,'ko-loss',1],[20,'ko-loss',1],[21,'decision-loss',1],[49,'decision-loss',1],[50,'decision-win',0],[69,'decision-win',0],[70,'ko-win',0],[89,'ko-win',0],[90,'swift-ko',0],[100,'swift-ko',0]]){
  const match=E.decision(i);a.equal(match.key,key);a.equal(match.winner,winner);
  if(i>=90)a.equal(match.duration,3000);else a.ok(match.duration>=5000&&match.duration<=8000);
  const moves=E.exchanges(match);
  a.ok(moves.length>=3&&moves.every((m,j)=>j===0||m.t>moves[j-1].t));
  if(match.finish!==null){const m=moves.at(-1);a.equal(m.impact,'down');a.equal(m.side,winner);a.equal(m.move,'straight');}
  else a.ok(!moves.some(m=>m.impact==='down'));
 }
});
test('seeded mitts move, use distinct positions and lifetimes, and make every requested band achievable',()=>{
 for(const seed of [0,1,18,4023,0xffffffff]){
  const targets=E.plan(seed);a.deepEqual(targets,E.plan(seed));a.equal(targets.length,30);
  a.equal(new Set(targets.map(t=>t.id)).size,30);a.ok(targets.every((t,i)=>t.until<=E.TRAIN_MS&&(i===0||t.from>targets[i-1].from)));
  let achievable=new Set([0]);
  for(const t of targets){
   a.notDeepEqual(E.positions(t,t.from),E.positions(t,t.until));a.ok(t.value>=7?t.life===360:t.value>=5?t.life===500:t.life===650);
   for(const n of [...achievable])achievable.add(Math.min(100,n+t.value));
  }
  for(const n of [0,20,21,49,50,69,70,89,90,100])a.ok(achievable.has(n));
  a.equal(E.verify(seed,[]),0);a.equal(E.verify(seed,targets.map(t=>t.id)),100);
 }
 a.notDeepEqual(E.plan(1),E.plan(18));
 a.equal(E.verify(5,[1,1]),null);a.equal(E.verify(5,[100]),null);a.equal(E.verify(-1,[1]),null);
});
test('mitt time remains tappable in the added window without extending the 8s round or stacking live sectors',()=>{
 a.equal(E.TRAIN_MS,8000);a.equal(E.LEAD_MS,3000);
 for(let seed=1;seed<=4096;seed++){
  const targets=E.plan(seed);
  for(const [i,t] of targets.entries()){
   const old=t.value>=7?210:t.value>=5?350:500;
   a.equal(t.life,old+150);
   a.equal(t.until,t.from+old+150);a.ok(t.until<=8000);
   if(i>0)a.ok(t.from-targets[i-1].from>=150);
   a.equal(E.isHittable(t,t.from-1),false);
   a.equal(E.isHittable(t,t.from),true);
   a.equal(E.isHittable(t,t.until-1),true);
   a.equal(E.isHittable(t,t.until),false);
   a.equal(E.isHittable(t,8000),false);
   a.equal(E.verify(seed,[i]),t.value);
   a.ok(targets.slice(0,i).every(u=>u.sector!==t.sector||u.until<=t.from-E.TELEGRAPH_MS));
  }
 }
});
test('slot settles left to right and preserves leading zeroes',()=>{
 a.notEqual(E.slotDigit('100',500,0),1);
 a.equal(E.slotDigit('100',950,0),1);
 a.equal(E.slotDigit('100',1270,1),0);
 a.equal(E.slotDigit('100',1590,2),0);
 a.deepEqual([0,1,2].map(i=>E.slotDigit('073',1850,i)),[0,7,3]);
});
test('new ID is allowed by Game King and Tag, and distinct from the other port identifiers',()=>{
 const raw=require('node:fs').readFileSync(require('node:path').join(__dirname,'../game.js'),'utf8');
 a.match(raw,/key:'dendenMiniBoxing'[^\n]+legacy:310,sitePort:'boxing-challenge'/);
 a.ok(D.ALLOWED.some(g=>g.key==='dendenMiniBoxing'&&g.no===188));
 a.equal(D.RETIRED.includes('dendenMiniBoxing'),false);
});
