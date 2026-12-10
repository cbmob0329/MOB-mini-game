const {readFileSync}=require('node:fs');
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const src=readFileSync(require.resolve('../party-venues.js'),'utf8');
const css=readFileSync(require.resolve('../party-venues.css'),'utf8');
function mount(active=[],play=false){
 let callback,queued,called=0;const screen={dataset:{},classList:{contains:x=>x==='gameplay-fit'&&play},querySelector:s=>s.split(',').some(k=>active.includes(k))?{}:null};
 vm.runInNewContext(src,{document:{getElementById:()=>screen},MutationObserver:class{constructor(fn){callback=fn;}observe(){}},requestAnimationFrame(fn){queued=fn;return ++called;}});
 return {screen,change(next,isPlay=false){active=next;play=isPlay;callback();queued();}};
}
test('presentation routes each get their explicit illustrated space, not gameplay fallback',()=>{
 const pairs=[['.party-title','home'],['.arena:not(.arena-in-game)','game-king'],['.tag-league','tag'],['.character-picker-page','locker'],['.party-catalog','library'],['#guideBack','library'],['.party-options','settings'],['.party-counts','join'],['.ready-wrap','ready'],['#introStart','ready'],['.party-results','score'],['.ready-card .record-label','score'],['#resultNext','score'],['.arena-celebration','rewards'],['.league-award-winners','rewards'],['.champion-studio','rewards']];
 for(const [hook,venue] of pairs)assert.equal(mount([hook]).screen.dataset.venue,venue,hook);
});
test('active gameplay clears earlier category; returning to records does not leave stale art',()=>{
 const t=mount(['.party-title']);assert.equal(t.screen.dataset.venue,'home');
 t.change(['.ready-wrap','.tag-league'],true);assert.equal(t.screen.dataset.venue,'');
 t.change(['.ready-wrap','.ready-card .record-label']);assert.equal(t.screen.dataset.venue,'score');
 t.change([]);assert.equal(t.screen.dataset.venue,'');
});
test('home, arena, tag and award spaces all refer to different local background art',()=>{
 const assets=[...css.matchAll(/url\("([^"]+\.webp)"\)/g)].map(m=>m[1]);assert.equal(new Set(assets).size,4);
 const path=require('node:path');
 for(const asset of assets)assert.ok(readFileSync(path.resolve(__dirname,'..',asset)).subarray(0,4).equals(Buffer.from('RIFF')),asset);
});
