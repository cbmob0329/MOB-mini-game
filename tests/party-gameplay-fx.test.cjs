const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const fx=require('../party-gameplay-fx.js'),host=require('../party-five-v9-host.js'),root=path.resolve(__dirname,'..');
const script=fs.readFileSync(path.join(root,'game.js'),'utf8');
const games=vm.runInNewContext(script.slice(script.indexOf('const GAMES=['),script.indexOf('function tagRacerIndex'))+';activeGameIndices().map(i=>GAMES[i])',{window:{MobPartyFiveV9Host:host}});
test('all 100 active titles have an explicit family in display order',()=>{
 assert.equal(games.length,100);assert.equal(fx.families.length,100);assert.equal(new Set(fx.families).size,9);
 assert.equal(games.every((g,i)=>g.catalogNo===i+1&&fx.group(g)===fx.families[i]),true);
 assert.equal(fx.group(games.find(g=>g.key==='swimmingMob')),'water');
 assert.equal(fx.group(games.find(g=>g.key==='dendenHeadspin')),'beat');
});
test('live native hooks are real ID-scoped counters; no elapsed clock or base game score is replaced',()=>{
 for(const id of [...Object.values(fx.metrics).map(([id])=>id),...Object.values(fx.countdownClocks)])assert(script.includes('id="'+id+'"'),id);
 assert(!Object.hasOwn(fx.countdownClocks,'cleaningMob'));
 for(const [raw,n] of [['SCORE 13',13],['4 / 30',4],['2 / 5 GOAL',2],['2.1秒',2.1],['COMBO 2',2],['3m',null],['-2',null],['BOOM 0',null],['1 / 10回',null]])assert.equal(fx.number(raw),n);
});
test('cast FX is decorative and reduces motion; genuine port-outcomes do not expose any game-state mutation',()=>{
 const css=fs.readFileSync(path.join(root,'party-gameplay-fx.css'),'utf8'),impl=fs.readFileSync(path.join(root,'party-gameplay-fx.js'),'utf8');
 assert.match(css,/pointer-events:none!important/);assert.match(css,/prefers-reduced-motion/);
 assert(!/addEventListener\(['"](?:click|pointerdown|touchstart|keydown)/.test(impl));
 assert.match(script,/if\(previewKey\)return true;[\s\S]*?effects\.begin\(screen/);
 assert.match(fs.readFileSync(path.join(root,'party-five-v9-host.js'),'utf8'),/state\.landings\?\.length>before/);
});
