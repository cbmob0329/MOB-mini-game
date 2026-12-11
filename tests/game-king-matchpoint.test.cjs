const test=require('node:test'),assert=require('node:assert/strict');
const R=require('../party-arena-rules.js');
const fresh=()=>{
 const players=Array.from({length:20},(_,i)=>({id:'p'+i,cpu:i>0}));
 const teams=players.map((p,i)=>({id:'t'+i,name:'Entrant '+(i+1),members:[p.id]}));
 return R.create(R.KING_MODE.id,teams,players);
};
function play(s,scores){const p=R.prepare(s,()=>.23);for(const id of p.active)p.representatives[id]=s.teams.find(t=>t.id===id).members;
 return R.submit(s,p.id,Object.fromEntries(p.active.map(id=>[p.representatives[id][0],scores[Number(id.slice(1))]??0])));}
const light=(s,...indices)=>indices.forEach(i=>{s.totals['t'+i]=50;s.lit.push('t'+i)});
test('Game King has 20 distinct entrants and one competitor per entry; legacy modes stay readable',()=>{
 const s=fresh();assert.equal(s.teams.length,20);assert.equal(s.players.length,20);assert.deepEqual(R.modeSpec(s.mode),R.KING_MODE);
 assert.throws(()=>R.create(s.mode,s.teams.slice(1),s.players.slice(1)),/Invalid entrants/);
 assert.throws(()=>R.create(s.mode,s.teams.map(t=>({...t,members:['p0']})),s.players),/Invalid entrants/);
 for(let r=1;r<=30;r++)assert.equal(R.count(s.mode,r),1);
 assert.equal(R.restore(JSON.parse(JSON.stringify(s))).mode,'solo20');
 assert.equal(R.modeSpec('solo40').teams,40);
});
test('exact ranking points and exact bonus cutoffs incl. 69, 80, 90, 95, 100',()=>{
 for(const [raw,n] of [[0,0],[68,0],[69,1],[79,1],[80,3],[89,3],[90,5],[94,5],[95,7],[99,7],[100,10]]) assert.equal(R.kingBonus(raw),n);
 const r=play(fresh(),[100,99,92,81,79,69,68]);
 assert.deepEqual(r.rows.slice(0,7).map(x=>[x.rank,x.rankPoints,x.bonus,x.earned]),[[1,10,10,20],[2,7,7,14],[3,5,5,10],[4,3,3,6],[5,1,1,2],[6,0,1,1],[7,0,0,0]]);
});
test('crossing 50 on a winning round lights exactly 50 but is not a title; next sole first wins',()=>{
 const s=fresh();s.totals.t0=30;
 const r=play(s,[100,97]);assert.equal(r.champion,null);assert.deepEqual(r.newlyLit,['t0']);assert.equal(s.totals.t0,50);
 assert.equal(play(s,[100,99]).champion,'t0');
});
test('shared win between only one lit and an unlit winner continues without an undeserved title',()=>{
 const s=fresh();light(s,0);const r=play(s,[100,100,99]);
 assert.equal(r.champion,null);assert.equal(r.tiedContenders,null);
 assert.deepEqual(r.rows.slice(0,3).map(r=>[r.rank,r.rankPoints]),[[1,10],[1,10],[3,5]]);
});
test('simultaneous threshold crossing at tied first does not trigger a decider yet',()=>{
 const s=fresh();s.totals.t0=s.totals.t1=30;
 const r=play(s,[100,100,90]);assert.deepEqual(r.newlyLit,['t0','t1']);assert.equal(r.tiedContenders,null);
 assert.notEqual(R.prepare(s).key,'focusBombMob');
});
test('only previously lit co-leaders advance to 1-second bomb; no cumulative changes, even on a repeated measured tie',()=>{
 let s=fresh();light(s,0,2,4);const r=play(s,[100,100,100,97,95]);
 assert.deepEqual(r.tiedContenders,['t0','t2']);assert.equal(r.champion,null);
 const totals={...s.totals},p=R.prepare(s);assert.equal(p.key,'focusBombMob');assert.deepEqual(p.active,['t0','t2']);
 // Persist before or between decider attempts, but never reroll into a regular game.
 s=R.restore(JSON.parse(JSON.stringify(s)));assert.deepEqual(R.prepare(s).active,['t0','t2']);
 const tied=play(s,[100,0,100]);assert.equal(tied.champion,null);assert.deepEqual(tied.rows.map(r=>[r.rankPoints,r.bonus,r.earned]),[[0,0,0],[0,0,0]]);
 s=R.restore(JSON.parse(JSON.stringify(s)));assert.equal(R.prepare(s).key,'focusBombMob');assert.deepEqual(R.prepare(s).active,['t0','t2']);
 assert.equal(play(s,[80,0,100]).champion,'t2');assert.deepEqual(s.totals,totals);
});
test('a rank tie among lit lower performers is not itself a title decider',()=>{
 const s=fresh();light(s,0,1);const r=play(s,[99,99,100]);assert.equal(r.tiedContenders,null);assert.equal(r.champion,null);
});
test('regular draws have exactly five distinct approved games and never include the decider',()=>{
 const s=fresh();
 for(let i=0;i<100;i++){s.pending=null;const p=R.prepare(s);assert.equal(p.choices.length,5);assert.equal(new Set(p.choices).size,5);assert.ok(p.choices.includes(p.key));assert.ok(!p.choices.includes('focusBombMob'));}
});

function flow(){
 const vm=require('node:vm'),fs=require('node:fs'),core=require('../party-core.js'),runs=[],nodes=new Map(),store=new Map();
 let html='',bomb,studio;
 const screen={
  get innerHTML(){return html},set innerHTML(markup){nodes.clear();html=markup},
  querySelector(selector){if(!nodes.has(selector))nodes.set(selector,{getBoundingClientRect:()=>({top:70}),style:{setProperty(){}},classList:{add(){}},disabled:false});return nodes.get(selector)}
 };
 const window={MobArenaRules:R,MobPartyCore:core,MobLeagueEvents:{run(api){bomb=api}},MobChampionStudio:{open(api){studio=api}}};
 vm.runInNewContext(fs.readFileSync(require.resolve('../party-arena.js'),'utf8'),{window,
  localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},
  document:{documentElement:{dataset:{}}},matchMedia:()=>({matches:true}),setTimeout:()=>1,clearTimeout(){}
 });
 const arena=window.MobGameKingArena.create({screen,esc:String,beep(){},home(){arena.stop()},top(){},clear(){},title:k=>k,
  configure(players){this.players=players},
  run(key,teams,d,done){const id=teams[0].members[0],i=runs.length;runs.push({key,id,d});done({[id]:i===0?100:i===1?96:i===2?92:i===3?82:i===4?75:40});}
 });
 const click=id=>{
  assert.match(html,new RegExp('id="'+id+'"'),'missing '+id);
  const n=screen.querySelector('#'+id);assert.equal(n.disabled,false,id+' disabled');n.onclick();
 };
 return {arena,screen,click,runs,store,get html(){return html},get bomb(){return bomb},get studio(){return studio}};
}
const SAVE='mob-game-king-arena-v2';
test('UI: setup → 20-player opening → roulette → full game scoreboard → aggregate → resume',()=>{
 const h=flow();h.arena.setup();assert.match(h.html,/20人の個人戦/);assert.match(h.html,/main\/60.png/);assert.doesNotMatch(h.html,/id="arenaMode"/);
 h.screen.querySelector('#arenaHumans').value='0';h.click('arenaEnter');assert.match(h.html,/20人のCPU/);
 h.click('arenaBegin');assert.match(h.html,/点灯した次の回から/);h.click('arenaOpeningGo');
 assert.equal((h.html.match(/data-arena-candidate=/g)||[]).length,5);
 h.click('arenaSpin');h.click('arenaSpin');assert.equal(h.runs.length,20);assert.equal(new Set(h.runs.map(x=>x.key)).size,1);
 assert.equal((h.html.match(/arena-scorecard/g)||[]).length,20);
 assert.match(h.html,/獲得 20pt/);assert.doesNotMatch(h.html,/arena-player-breakdown|点数ボーナス/);
 h.click('arenaTotalTab');assert.match(h.html,/現在の総合順位/);
 const s=JSON.parse(h.store.get(SAVE));assert.equal(s.totals.A0,20);assert.equal(s.totals.A1,14);
 h.arena.setup();h.click('arenaResume');assert.match(h.html,/今回の順位/);assert.deepEqual(JSON.parse(h.store.get(SAVE)).totals,s.totals);
});
test('UI: only tied finalists launch the existing game, then winner result and artwork route',()=>{
 const h=flow(),s=fresh();light(s,0,1);play(s,[100,100,100]);
 h.store.set(SAVE,JSON.stringify(s));h.arena.setup();h.click('arenaResume');assert.match(h.html,/同点のため優勝決定戦へ/);
 h.click('arenaTotalTab');h.click('arenaNextRound');assert.match(h.html,/点灯した2人が1位で並びました/);
 h.click('arenaBombGo');assert.equal(h.bomb.key,'focusBombMob');assert.equal(h.bomb.mode,'arena');
 assert.deepEqual(Array.from(h.bomb.entrants,p=>p.id),['p0','p1']);
 h.bomb.done({p0:100,p1:80});assert.match(h.html,/CHAMPION!/);
 assert.deepEqual(JSON.parse(h.store.get(SAVE)).totals,s.totals);
 h.click('arenaWallpaper');assert.equal(h.studio.teamName,'Entrant 1');
});
test('actual bomb event is a single final for tied entrants, does not show TOP10 qualifiers, and retains all 20 placements',async()=>{
 const vm=require('node:vm'),fs=require('node:fs'),pages=[],actions=[];
 const btn={dataset:{answer:'0'},set onclick(fn){queueMicrotask(fn)}},ops={set innerHTML(v){actions.push(v)},querySelectorAll:()=>[btn]};
 const screen={set innerHTML(markup){pages.push(markup)},querySelector:k=>k==='#eventActions'?ops:{style:{setProperty(){}}},getBoundingClientRect:()=>({top:60})};
 const window={};vm.runInNewContext(fs.readFileSync(require.resolve('../party-league-events.js'),'utf8'),{window,setTimeout:fn=>queueMicrotask(fn)});
 let raw;
 await window.MobLeagueEvents.run({key:'focusBombMob',mode:'arena',arenaMatchPoint:true,screen,esc:String,valid:()=>true,clear(){},top(){},beep(){},random:()=>.5,
  entrants:Array.from({length:20},(_,i)=>({id:'p'+i,name:'P'+i,team:'P'+i,cpu:true,no:i+1,img:'main/60.png'})),done:result=>raw=result});
 assert.equal(Object.keys(raw).length,20);assert.equal(new Set(Object.values(raw)).size,20);
 assert.match(pages[0],/点灯して1位で並んだ20人だけ/);assert.ok(!pages.some(x=>/TOP10|bomb-top-ten/.test(x)));
 assert.match(pages.at(-1),/累計ポイントは変わりません/);assert.match(actions.at(-1),/優勝セレモニーへ/);
});

test('player receipt separates raw score, rank, bonus and earned points; CPU and overall do not show receipts',()=>{
 const h=flow(),s=fresh();const raw=Array(20).fill(20);raw[0]=96;raw[1]=100;play(s,raw);
 h.store.set(SAVE,JSON.stringify(s));h.arena.setup();h.click('arenaResume');
 assert.equal((h.html.match(/class="arena-player-breakdown"/g)||[]).length,1);
 assert.match(h.html,/Entrant 1の獲得ポイント内訳/);
 assert.match(h.html,/<dt>ゲーム得点<\/dt><dd>96<small>点/);
 assert.match(h.html,/<dt>2位の順位ポイント<\/dt><dd>\+7<small>pt/);
 assert.match(h.html,/<dt>点数ボーナス<\/dt><dd>\+7<small>pt/);
 assert.match(h.html,/<dt>今回の獲得ポイント<\/dt><dd>14<small>pt/);
 assert.doesNotMatch(h.html,/Entrant 2の獲得ポイント内訳/);
 h.click('arenaTotalTab');assert.doesNotMatch(h.html,/class="arena-player-breakdown"/);
});
