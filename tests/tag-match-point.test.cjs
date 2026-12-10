const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const L=require('../party-league'),Draw=require('../party-random-games'),Core=require('../party-core');
const teams=(n=20)=>Array.from({length:n},(_,i)=>({id:'t'+i,members:['a'+i,'b'+i]}));
const pool=Draw.ALLOWED.slice(0,16).map(g=>g.key);
const create=(n=20,keys=pool)=>L.create(teams(n),L.program(keys),{scoring:'match-point'});
const scores=(s,leaders=[[0,90,90]])=>Object.fromEntries(s.teams.flatMap((t,i)=>{
 const row=leaders.find(v=>v[0]===i);
 return t.members.map((id,j)=>[id,row?.[j+1]??0]);
}));
const play=(s,leaders,rng)=>L.submit(s,scores(s,leaders),L.next(s,rng));
const rng=()=>{let n=12648430;return ()=>((n=(n*1664525+1013904223)>>>0)/2**32);};
test('new rank variant is exactly 20 two-person teams and uses only the playable approved intersection',()=>{
 assert.throws(()=>create(30),/20 teams/);
 assert.throws(()=>create(20,['reaction','missing','hurdleRun']),/five playable/);
 const s=create(),r=rng(),sets=new Set();
 for(let i=0;i<45;i++){
   const d=L.next(s,r);
   assert.equal(d.phase,'final');assert.equal(d.active.length,20);
   assert.equal(d.stageLabel,'マッチポイント');
   assert.equal(d.multiplier,1);assert.equal(d.forcedBomb,false);
   assert.equal(d.choices,null);assert.equal(d.representative,false);
   assert.equal(new Set(d.roulette).size,5);
   assert.ok(d.roulette.every(k=>pool.includes(k)));
   assert.ok(d.roulette.includes(d.key));
   sets.add([...d.roulette].sort().join(','));
   const restored=JSON.parse(JSON.stringify(s));assert.deepEqual(L.next(restored,()=>0),d);
   L.submit(s,scores(s,[]),d); // accumulate only fixed rank ties; maintain chronology without a championship.
   s.lit=[];s.scores={};
 }
 assert.ok(sets.size>30);
 assert.equal(s.bombQueue,0);
});
test('50pt switches on only after the round, and a subsequent first place crowns the team',()=>{
 const s=create();assert.equal(s.threshold,50);assert.equal(s.phase,'final');
 assert.equal(play(s,[[0,90,90]]).record.earned.t0,26);
 const lamp=play(s,[[0,90,80]]);
 assert.equal(lamp.record.totals.t0,50);
 assert.deepEqual(lamp.event,{type:'round',ids:['t0']});
 assert.equal(s.champion,null);
 const win=play(s,[[0,75,75]]);
 assert.deepEqual(win.event,{type:'champion',ids:['t0']});
 assert.equal(s.champion,'t0');
});
test('only previously lit rank leaders are routed to the five-option tie-break',()=>{
 const s=create();
 play(s,[[0,90,90],[1,90,90]]);play(s,[[0,90,80],[1,80,90]]);
 const tie=play(s,[[0,90,90],[1,90,90],[2,90,90]]);
 assert.deepEqual(tie.event,{type:'championship',ids:['t0','t1']});
 const saved={...s.scores},draw=L.next(s,()=>.67);
 assert.equal(new Set(draw.roulette).size,5);assert.deepEqual(draw.active,['t0','t1']);
 const done=L.submit(s,scores(s,[[1,100,95],[0,90,85]]),draw);
 assert.equal(done.event.type,'champion');assert.equal(s.champion,'t1');assert.deepEqual(s.scores,saved);
});
test('invalid game, candidate, or repeated result does not add scoring',()=>{
 const s=create(),d=L.next(s,()=>0);
 for(const fake of [{...d,key:'focusBombMob'},{...d,roulette:['reaction']},{...d,multiplier:2}]){
   assert.throws(()=>L.submit(s,scores(s),fake),/Invalid match point draw/);
   assert.deepEqual(s.scores,{});assert.equal(s.history.length,0);
 }
 L.submit(s,scores(s),d);
 assert.throws(()=>L.submit(s,scores(s),d),/Stale league result/);
 assert.equal(s.history.length,1);
});
test('new setup exposes exactly two formats, shows five candidates, and reload preserves the roll',()=>{
 const formatButtons=['raw','match-point'].map(tagFormat=>({dataset:{tagFormat},setAttribute(k,v){this[k]=v}}));
 const elements=new Map(),mem=new Map();const css={add(){},toggle(){}};
 const screen={innerHTML:'',getBoundingClientRect:()=>({top:70}),querySelector(id){
  if(!elements.has(id))elements.set(id,{value:id==='#leagueLevel'?'ALL':0,style:{setProperty(){}},classList:css,insertAdjacentHTML(){}});
  return elements.get(id);
 },querySelectorAll(sel){return sel==='[data-tag-format]'?formatButtons:[]}};
 const window={MobPartyCore:Core,MobPartyLeague:L,MobRandomGames:Draw,localStorage:{setItem:(k,v)=>mem.set(k,v),getItem:k=>mem.get(k)}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../party-league-ui'),'utf8'),{window,Math});
 const api={screen,esc:String,clear(){},top(){},beep(){},home(){},pool:()=>pool,title:String,configure(){},
 run(key,rows,d,done){done(Object.fromEntries(rows.flatMap((t,i)=>t.members.map(id=>[id,i===0?90:30]))));},
 fastStage(){throw Error('Each CPU-only match-point game still needs the roulette');}
 };
 const ui=window.MobPartyLeagueUI.create(api),click=id=>screen.querySelector(id).onclick();
 ui.setup();assert.equal((screen.innerHTML.match(/data-tag-format=/g)||[]).length,2);assert.doesNotMatch(screen.innerHTML,/30チーム|40チーム/);
 formatButtons[1].onclick();assert.match(screen.querySelector('#leagueModeHelp').textContent,/50pt/);
 click('#leagueSelect');click('#leagueStart');assert.match(screen.innerHTML,/20チーム・順位制 開幕/);click('#leagueNext');
 assert.equal((screen.innerHTML.match(/data-roulette-option=/g)||[]).length,5);
 const first=JSON.parse(mem.get('mobTagLeagueProgressV2')).league.pendingRound;
 ui.stop();ui.setup();click('#leagueResume');
 assert.deepEqual(JSON.parse(mem.get('mobTagLeagueProgressV2')).league.pendingRound,first);
 click('#leagueNext');assert.equal(screen.querySelector('#rouletteCall').textContent,'決定！ '+first.key);
 click('#leagueNext');assert.match(screen.innerHTML,/NEXT GAME/);click('#leagueNext');
 const saved=JSON.parse(mem.get('mobTagLeagueProgressV2')).league;
 assert.equal(saved.history.length,1);assert.equal(saved.scores.L0,26);
 assert.match(screen.innerHTML,/GAME 1 結果発表/);
});

test('rank result shows only human-team tickets and their actual separate bonuses after resuming',()=>{
 const nodes=new Map(),css={add(){},toggle(){}};
 const screen={innerHTML:'',getBoundingClientRect:()=>({top:70}),querySelector(id){
   if(!nodes.has(id))nodes.set(id,{style:{setProperty(){}},classList:css,insertAdjacentHTML(){}});
   return nodes.get(id);
 },querySelectorAll(){return []}};
 const players=teams().flatMap((t,i)=>t.members.map((id,j)=>({
   id,name:i===0?['モブマニー','モブコドラ'][j]:'CPU '+i+' ＆ '+j,img:'test.png',cpu:i!==0||j===1,
 })));
 const s=create(),result=play(s,[[0,96,78],[1,98,67]],rng());
 assert.equal(result.record.teamPoints.t0,174);
 assert.deepEqual(result.record.rankDetails.t0,{rank:1,rankPoints:12,bonus:11,earned:23});
 s.pendingResult=result;
 let stored=JSON.stringify({version:2,league:s,players});
 const window={MobPartyCore:Core,MobPartyLeague:L,MobRandomGames:Draw,localStorage:{setItem:(_k,v)=>{stored=v},getItem:()=>stored}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../party-league-ui'),'utf8'),{window,Math});
 const ui=window.MobPartyLeagueUI.create({screen,esc:String,clear(){},top(){},beep(){},home(){},pool:()=>pool,title:String,configure(){}});
 ui.setup();screen.querySelector('#leagueResume').onclick();
 assert.match(screen.innerHTML,/GAME 1 結果発表/);
 screen.querySelector('#leagueNext').onclick();
 const cards=[...screen.innerHTML.matchAll(/<section class="league-player-breakdown".*?<\/section>/gs)].map(x=>x[0]);
 assert.equal(cards.length,1);
 assert.match(cards[0],/モブマニー ＆ モブコドラ/);
 assert.match(cards[0],/174<\/strong>点/);
 assert.match(cards[0],/1位<\/strong> · 順位ポイント.*?\+12<\/strong>pt/s);
 assert.match(cards[0],/モブマニー <b>\+7pt<\/b>.*?モブコドラ <b>\+4pt<\/b>/s);
 assert.match(cards[0],/このゲームで合計.*?<strong>23<small>pt<\/small>/s);
 assert.doesNotMatch(cards[0],/CPU/);
 assert.match(screen.innerHTML,/CPU 1/);
 assert.match(screen.innerHTML,/174点/);
 screen.querySelector('#leagueNext').onclick();screen.querySelector('#leagueNext').onclick();
 assert.match(screen.innerHTML,/ステージチーム総合/);
 assert.doesNotMatch(screen.innerHTML,/league-player-breakdown/);
 assert.equal(JSON.parse(stored).league.scores.t0,23);
});
