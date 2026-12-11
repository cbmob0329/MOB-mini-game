import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFileSync} from 'node:fs';
import {FOOD,score as visualScore} from '../ports/food-flash/engine.mjs';
import * as race from '../ports/dorayaki-race/race-engine.mjs';
const require=createRequire(import.meta.url);
const R=require('../party-random-games.js'),L=require('../party-league.js'),A=require('../party-arena-rules.js');
const app=readFileSync(new URL('../game.js',import.meta.url),'utf8');
const ports=['mobFoodFlash','dendenDorayakiRace'],retired=['summonMaster','plushCatcher'];
const roster=(n,count)=>Array.from({length:n},(_,i)=>({id:'team'+i,members:Array.from({length:count},(_,j)=>'p'+i+'-'+j)}));
const people=teams=>teams.flatMap(t=>t.members.map(id=>({id,cpu:true})));
function simulate(jumps){
 const s=race.createRace();let j=0;
 for(let n=0;n<2400&&s.phase==='run';n++){if(j<jumps.length&&s.x>=jumps[j]){race.requestJump(s);j++;}race.tick(s);}
 return [s.phase,s.count,race.score(s)];
}
const balancedPath=[665.6619,1369.8459,2173.9158,2808.1099,3112.8461,3758.6022,4979.0347,5519.761,5615.7406,6487.1511,6944.4209,7537.8481,8608.3242,9321.7521,9836.7158];
test('all 80 pickups remain reachable before the shorter finish; speed is modestly higher',()=>{
 assert.equal(race.FINISH,10080);
 assert.equal(race.pits.length,3);
 assert.ok(race.speedAt(0)>656&&race.speedAt(0)<706);
 assert.equal(new Set(race.pickupPositions.map(p=>p.join(','))).size,80);
 assert.ok(race.pickupPositions.every(([x])=>x>0&&x<race.FINISH));
});
test('ordinary clear and previous perfect route both score below 100, but a careful route can still max',()=>{
 assert.deepEqual(simulate([]),['fall',10,18]);
 assert.deepEqual(simulate([2355,2595,5615,5855,8535,8775]),['clear',31,66]);
 assert.deepEqual(simulate([500,819,1254,1747,2380,2650,3168,5555,5885,8510,8840]),['clear',37,77]);
 assert.deepEqual(simulate(balancedPath),['clear',68,100]);
 assert.equal(race.score({count:80,phase:'fall'}),90);
 assert.equal(race.score({count:50,phase:'clear'}),100);
 assert.equal(race.score({count:49,phase:'clear'}),98);
});
test('standalone engine and tournament parent share the same point calculation',()=>{
 const config=require('../ports/dorayaki-race/score.js')&&globalThis.MobDoraRaceScore;
 for(let n=0;n<=config.total;n++) for(const clear of [false,true]) assert.equal(race.score({count:n,phase:clear?'clear':'fall'}),config.calculate(n,clear));
 assert.match(app,/expected=scoring\.calculate\(d.count,d.cleared\)/);
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.indexOf('ports/dorayaki-race/score.js')>=0&&html.indexOf('ports/dorayaki-race/score.js')<html.indexOf('src="game.js'));
});
test('food graphics and 0–100 scoring preserve the original engine',()=>{
 assert.equal(FOOD.length,10);
 for(const d of FOOD)assert.ok(readFileSync(new URL('../ports/food-flash/assets/food/'+d.file,import.meta.url)).length>128);
 assert.equal(visualScore(2,1900,20,0).total,100);
 assert.equal(visualScore(2,2450,20,1).total,85);
 assert.equal(visualScore(1,15000,12,2).total,27);
});
test('new and old keys have separate stable internal IDs in solo and allowlists in both active tournaments',()=>{
 for(const k of retired){assert.match(app,new RegExp("RETIRED_GAME_KEYS.add\\('"+k+"'\\)"));assert.ok(R.RETIRED.includes(k));assert.ok(!L.TAG.includes(k)&&!L.CATCHERS.includes(k)&&!A.ALLOWED.some(g=>g.key===k));}
 for(const k of ports){assert.ok(R.ALLOWED.some(g=>g.key===k));assert.ok(L.PAIR_ROULETTE.includes(k));assert.ok(A.ALLOWED.some(g=>g.key===k));}
 assert.match(app,/key:'mobFoodFlash'[^\n]+legacy:308/);assert.match(app,/key:'dendenDorayakiRace'[^\n]+legacy:309/);
 assert.match(app,/key:"summonMaster"[^\n]+legacy:94/);assert.match(app,/key:"plushCatcher"[^\n]+legacy:52/);
});
test('a resumed Game King pending draw forgets retirement only, not scores or completed rounds',()=>{
 const teams=roster(20,1),s=A.create(A.KING_MODE.id,teams,people(teams));
 s.round=2;s.totals.team1=17;s.last={id:2,key:'plushCatcher',rows:[]};
 s.pending={key:'reaction',choices:['reaction','summonMaster','memory','cardShop','brake']};
 const restored=A.restore(s);assert.equal(restored.round,2);assert.equal(restored.last.key,'plushCatcher');assert.equal(restored.totals.team1,17);assert.equal(restored.pending,null);assert.equal(restored.phase,'draw');
 const next=A.prepare(restored,()=>.5);assert.equal(next.choices.length,5);assert.ok(!next.choices.some(k=>retired.includes(k)));
});
test('Tag Match Point replaces a stale draw but leaves prior totals and history intact',()=>{
 const teams=roster(20,2),s=L.create(teams,L.program(R.ALLOWED.map(d=>d.key)),{scoring:'match-point'});
 s.scores.team0=19;s.history.push({key:'summonMaster'});s.draws={};
 const key=s.phase+':'+s.division+':'+s.round+':'+s.history.length;s.draws[key]={choices:['summonMaster'],selected:['summonMaster']};s.schedule.pool.push('summonMaster','plushCatcher');
 const next=L.next(s,()=>.5);assert.ok(!next.roulette.some(k=>retired.includes(k)));assert.equal(next.roulette.length,5);assert.equal(s.scores.team0,19);assert.equal(s.history[0].key,'summonMaster');assert.ok(!s.schedule.pool.some(k=>retired.includes(k)));
});
