const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const dir=__dirname+'/../',src=fs.readFileSync(dir+'party-presentation.js','utf8'),window={};
vm.runInNewContext(src,{window});
const {numeral,podium,decoration}=window.MobPresentation;
test('scoreboard prints digits without inventing scores or changing the denominator',()=>{
  assert.match(numeral(73,'/100 pt'),/aria-label="73 \/100 pt"/);
  assert.match(numeral(0),/aria-label="0 pt"/);assert.match(numeral(600),/aria-label="600 pt"/);
  assert.equal(numeral(undefined),'');assert.equal(numeral(NaN),'');
});
test('winner label and note are escaped and winning portrait artwork is kept',()=>{
  const result=podium({tone:'tag',caption:'タッグ',name:'A&<B>',portraits:'<img src="actual.webp">',note:'<決勝>',score:57});
  for(const text of ['mob-showtime--tag','A&amp;&lt;B&gt;','src="actual.webp"','&lt;決勝&gt;','57 pt'])assert.ok(result.includes(text),text);
  assert.doesNotMatch(decoration(),/mob-showtime__spark/);
  assert.match(decoration({spark:true}),/mob-showtime__spark/);
});
test('showtime code has local assets, focus controls and both animation opt-outs',()=>{
  const css=fs.readFileSync(dir+'party-showtime.css','utf8');
  for(const asset of ['arcade','tag','king','prize'])assert.ok(fs.statSync(dir+'art/party-venues/'+asset+'.webp').size>1000);
  assert.ok(fs.statSync(dir+'art/party-showtime/score-marquee.svg').size>1000);
  assert.match(css,/prefers-reduced-motion:reduce/);assert.match(css,/data-party-motion=off/);assert.match(src,/aria-labelledby/);assert.match(src,/Escape/);
});
