const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const G=require('../party-random-games'), L=require('../party-league'), A=require('../party-arena-rules'),{genre}=require('../party-core');
const source=fs.readFileSync('game.js','utf8'), host=fs.readFileSync('party-five-v9-host.js','utf8');
const entries=vm.runInNewContext(host.slice(host.indexOf('const entries='),host.indexOf('const WIDTH='))+'entries');
const games=vm.runInNewContext(source.slice(source.indexOf('const GAMES='),source.indexOf('function isRetiredGameIndex'))+'GAMES',{window:{MobPartyFiveV9Host:{entries}}});
const pool=G.tournamentPool(games,genre), clone=x=>JSON.parse(JSON.stringify(x));
const alphabet=Array.from({length:60},(_,i)=>'m'+i);
function league(scoring='raw'){const teams=Array.from({length:20},(_,i)=>({id:'t'+i,members:['a'+i,'b'+i]}));return L.create(teams,L.program(pool,Math.random,'tag',pool),{scoring});}
function king(){const players=Array.from({length:20},(_,i)=>({id:'p'+i,cpu:i>0}));return A.create('solo20',players.map(p=>({id:p.id,members:[p.id]})),players,pool);}
test('live catalogue includes every eligible ordinary game and Denden imports; no drawings or special modes',()=>{
 assert.ok(pool.length>75);
 for(const k of ['dendenHeadspin','dendenRabbitEscape','dendenDorayakiRace','dendenMiniBoxing','mobFoodFlash'])assert.ok(pool.includes(k),k);
 for(const k of ['painter','mobSpeedRacer','monsterMaster','waveMaster','minorityMob','focusBombMob','deathGameChallenge','summonMaster','plushCatcher'])assert.ok(!pool.includes(k),k);
 assert.equal(new Set(pool).size,pool.length);
 for(const g of games.filter(x=>!x.removed&&!x.leagueOnly&&!G.SPECIAL.has(x.key)&&genre(x)!=='お絵かき'))assert.ok(pool.includes(g.key),g.key);
});
test('unplayed visual candidates can recur and a revealed winner is not consumed until play',()=>{
 const draw=G.tournamentDraw(alphabet,[],1,()=>.9999);assert.equal(draw.selected[0],alphabet[0]);
 assert.deepEqual(G.tournamentDraw(alphabet,[],1,()=>.9999),draw);
 const state={};G.recordPlayed(state,'qualifier',draw.selected[0]);
 const next=G.tournamentDraw(alphabet,state.playedGames.qualifier,1,()=>.9999);
 assert.ok(!next.choices.includes(draw.selected[0]));
 assert.ok(next.choices.includes(draw.choices[1]));
 assert.deepEqual(G.tournamentDraw(alphabet,state.playedGames.main,1,()=>.9999),draw);
});
test('game king: prepared/revealed game not spent, actual start persists across reload and bomb still resolves ties',()=>{
 let s=king(),d=A.prepare(s,()=>.9999);d.revealed=true;
 assert.equal(s.playedGames.main,undefined);
 s=A.restore(clone(s),pool);assert.equal(A.prepare(s).key,d.key);
 A.started(s,s.pending);assert.deepEqual(s.playedGames.main,[d.key]);
 for(const id of s.pending.active)s.pending.representatives[id]=[id];
 s.totals.p0=50;s.totals.p1=50;s.lit=['p0','p1'];s.pending.litBefore=[...s.lit];
 const r=A.submit(s,d.id,Object.fromEntries(s.pending.active.map((id,i)=>[id,i<2?100:0])));
 assert.deepEqual(r.tiedContenders,['p0','p1']);
 assert.equal(A.prepare(s).key,'focusBombMob');
 assert.deepEqual(s.playedGames.main,[d.key]);
});
test('league qualifier and revival share played IDs; finals reset independently and fixed events remain',()=>{
 const s=league(),q=L.next(s,()=>.9999), first=q.key;
 assert.equal(s.playedGames.qualifier,undefined);
 assert.deepEqual(L.next(s,()=>0),q); // refresh reuses round plan, not an extra landing
 L.started(s,first,q);
 s.round++;assert.ok(!L.next(s,()=>.9999).roulette.includes(first));
 s.round=2;assert.equal(L.next(s).key,'minorityMob');
 s.round=8;assert.equal(L.next(s).key,'deathGameChallenge');
 s.round=9;const triple=L.next(s,()=>.9999);assert.equal(triple.key,'tripleChoice');
 assert.equal(triple.choices.length,3);assert.ok(!triple.roulette.includes(first));
 s.phase='repechage';s.round=0;assert.ok(!L.next(s,()=>.9999).roulette.includes(first));
 s.phase='final';s.round=0;assert.ok(L.next(s,()=>.9999).roulette.includes(first));
 s.round=4;assert.equal(L.next(s).key,'focusBombMob');
});
test('rank-only finals do not include a preliminary bucket; a tiny remainder never falls back to played games',()=>{
 const s=league('match-point'),d=L.next(s,()=>.9999);
 L.started(s,d.key,d);assert.deepEqual(s.playedGames.main,[d.key]);
 s.round++;assert.ok(!L.next(s,()=>.9999).roulette.includes(d.key));
 assert.deepEqual(G.tournamentDraw(['a','b'],['a'],1,()=>.9999),{choices:['b'],selected:['b']});
 assert.deepEqual(G.tournamentDraw(['a'],['a'],1,()=>.9999),{choices:[],selected:[]});
 s.round++;s.playedGames.main=[...pool];assert.equal(L.next(s).key,'focusBombMob');
});
test('production tracks at start only; preview does not call the start handler',()=>{
 const launched=[],context={window:{MobRandomGames:G,MobPartyCore:{genre}},GAMES:games,state:{},leagueRoundDone:null,pById:id=>({cpu:id==='cpu'}),leagueHost:{run(key,teams,d,done){context.leagueRoundDone=done;}},beginGameRun:index=>index};
 vm.runInNewContext(fs.readFileSync('party-tournament-catalog.js','utf8'),context);
 const index=games.findIndex(g=>g.key==='dendenMiniBoxing'),cb=()=>launched.push('launch');
 context.leagueHost.run('dendenMiniBoxing',[{members:['human']}],{onGameStart:cb},()=>{});
 assert.deepEqual(launched,[]); // selected and routed to the intro, but not begun
 context.beginGameRun(index+1);assert.deepEqual(launched,[]);
 context.beginGameRun(index);context.beginGameRun(index);assert.deepEqual(launched,['launch']);
 context.leagueHost.run('dendenMiniBoxing',[{members:['cpu']}],{onGameStart:cb},()=>{});
 assert.equal(launched.length,2);
 const html=fs.readFileSync('index.html','utf8');assert.ok(html.indexOf('party-tournament-catalog.js')>html.indexOf('src="game.js'));
});
module.exports={games,pool};
