const {test}=require('node:test');
const assert=require('node:assert/strict');
const B=require('../party-game-balance.js');
const sequence=values=>()=>values.shift()??.6;
const rng=seed=>()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
test('players can make a perfect score via level six, and farming any lower levels never awards 100',()=>{
 for(const lv of [2,3,4,5]){
  let score=0;
  for(let i=0;i<100;i++) score=B.mergeScore(score,lv);
  assert.ok(score<100);
 }
 const field=[...B.MERGE_START];
 let total=0, moves=0;
 while(!field.includes(6)){
  const level=[5,4,3,2,1].find(lv=>field.filter(x=>x===lv).length>=2);
  assert.ok(level,'initial hand must suffice without a lucky refill');
  field.splice(field.indexOf(level),1);
  field.splice(field.indexOf(level),1);
  field.push(level+1);total=B.mergeScore(total,level+1);moves++;
 }
 assert.equal(total,100);
 assert.ok(moves<=10);
});
test('ordinary, extra, premium and MOB packs all go through one odds and score model',()=>{
 const normal=B.cardPack(sequence([.9,0,.38,.62,.82,.96,0]));
 assert.deepEqual(normal,{event:null,cards:['R','SR','SSR','UR','MOB','R'],total:73});
 assert.equal(B.cardPack(sequence([0])).cards.length,7);
 assert.deepEqual(B.cardPack(sequence([.071])),{event:'mob',cards:Array(6).fill('MOB'),total:100});
 assert.deepEqual(B.cardPack(sequence([.076,0,.5,0,.5,0,.5])),{event:'premium',cards:['MOB','UR','MOB','UR','MOB','UR'],total:100});
 assert.equal(B.cardPack(sequence([.90,...Array(6).fill(.999)])).total,100);
});
test('20-team prize draw keeps perfect packs rare without making them impossible',()=>{
 const random=rng(6210);const scores=Array.from({length:60000},()=>B.cardPack(random).total);
 const perfect=scores.filter(x=>x===100).length;
 assert.ok(perfect/scores.length>=.015&&perfect/scores.length<=.06,perfect);
 const allPerfectTeams=Array.from({length:3000},(_,i)=>scores.slice(i*20,i*20+20).filter(x=>x===100).length);
 assert.ok(allPerfectTeams.filter(n=>n>=5).length<=5);
 console.log('New odds:',perfect+'/'+scores.length,'mean',scores.reduce((a,b)=>a+b,0)/scores.length,'out of 3000 events with 5+ perfect teams:',allPerfectTeams.filter(n=>n>=5).length);
});

test('actual 20-team qualifier keeps independent pulls and preserves the 2x round rule',()=>{
 const league=require('../party-league');
 const teams=Array.from({length:20},(_,i)=>({id:'t'+i,members:['a'+i,'b'+i]}));
 const random=rng(9278);
 let perfectTeams=0,perfectPlayers=0;
 for(let i=0;i<1000;i++){
  const state=league.create(teams,league.program(['reaction','launch']));
  state.round=6;
  const draw=league.next(state,()=>0);
  assert.equal(draw.key,'cardShop');
  assert.equal(draw.multiplier,2);
  const scores=Object.fromEntries(teams.flatMap(t=>t.members.map(id=>[id,B.cardPack(random).total])));
  const {record}=league.submit(state,scores,draw);
  for(const t of teams){
   const raw=t.members.reduce((sum,id)=>sum+record.rawPoints[id],0);
   assert.equal(record.teamPoints[t.id],raw*2);
   perfectTeams+=raw===200?1:0;
   perfectPlayers+=t.members.filter(id=>record.rawPoints[id]===100).length;
  }
 }
 assert.ok(perfectTeams>0&&perfectTeams<40,perfectTeams);
 assert.ok(perfectPlayers>500&&perfectPlayers<1600,perfectPlayers);
});
