const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const source=fs.readFileSync(require.resolve('../game.js'),'utf8'),ui=fs.readFileSync(require.resolve('../party-ui.js'),'utf8');
const Host=require('../party-five-v9-host.js');
const baseline=execFileSync('git',['show','ed40091:game.js'],{encoding:'utf8',maxBuffer:8*1024*1024});
function registry(code){
 const script=code.slice(code.indexOf('const GAMES=['),code.indexOf('function tagRacerIndex'));
 return vm.runInNewContext(script+';({games:GAMES,active:activeGameIndices(),legacyGameIndex,currentIndexFromLegacy})',{window:{MobPartyFiveV9Host:Host}});
}
test('100 active cards display precisely 1–100 in catalog order while historic IDs and rows are unchanged',()=>{
 const before=registry(baseline), after=registry(source);
 assert.deepEqual(Array.from(after.active,i=>after.games[i].catalogNo),Array.from({length:100},(_,i)=>i+1));
 assert.equal(JSON.stringify(before.games),JSON.stringify(after.games));
 assert.deepEqual(Array.from(after.active),Array.from(before.active));
 for(const [i,g] of after.games.entries()){
  assert.equal(after.legacyGameIndex(i),before.legacyGameIndex(i));
  assert.equal(after.currentIndexFromLegacy(g.legacy),before.currentIndexFromLegacy(g.legacy));
  if(!after.active.includes(i)) assert.equal(g.catalogNo,undefined);
 }
 assert.deepEqual(Array.from(after.active.slice(-5),i=>[after.games[i].catalogNo,after.games[i].legacy]),[[96,301],[97,302],[98,304],[99,306],[100,307]]);
});
test('catalog exact-number lookup handles stable numbers, leading zeroes, and Japanese full-width input',()=>{
 const r=registry(source),a=r.active.map(i=>r.games[i]);
 const match=vm.runInNewContext(ui.slice(ui.indexOf('  function matchesCatalogQuery'),ui.indexOf('  window.MobPartyUI='))+';matchesCatalogQuery');
 const hits=q=>Array.from(a.filter(g=>match(g,q.trim().normalize('NFKC').toLowerCase())),g=>g.catalogNo);
 assert.deepEqual(hits('１００'),[100]);assert.deepEqual(hits('Game 001'),[1]);assert.deepEqual(hits('#96'),[96]);assert.deepEqual(hits('099'),[99]);assert.deepEqual(hits('101'),[]);assert.deepEqual(hits('反射神経'),[1]);
 assert.deepEqual(hits('1990'),[6]);
 assert.deepEqual(hits('ワンハンドラビット'),[100]);
});
test('standard catalog, list, picker and intro render the catalog number, not the internal ID',()=>{
 for(const marker of ['free-game-card','game-guide-no-v119','compact-game-grid','custom-game-add','G${g.catalogNo}']){
  const idx=source.indexOf(marker);assert.ok(idx>=0,marker);assert.match(source.slice(idx,idx+600),/\$\{g\.catalogNo\}/,marker);
 }
 assert.match(ui,/class="catalog-number">\$\{g\.catalogNo\}/);assert.match(ui,/matchesCatalogQuery\(g,q\)/);
});
