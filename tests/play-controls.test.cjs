const {test}=require('node:test'),assert=require('node:assert/strict');
const {family}=require('../party-play-controls.js');
test('direction legends use direction keys and preserve the existing glyph',()=>{
  assert.equal(family('←'),'left');assert.equal(family('上へ'),'up');assert.equal(family('下へ'),'down');
  assert.equal(family('','', 'R'),'right');assert.equal(family('◀️'),'left');
});
test('specialized actions stay visually and semantically distinct',()=>{
  assert.equal(family('発射'),'shoot');assert.equal(family('ジャンプ'),'jump');
  assert.equal(family('STOP'),'stop');assert.equal(family('キャッチ'),'grab');
  assert.equal(family('ガード'),'guard');assert.equal(family('回転'),'spin');
  assert.equal(family('スタート'),'go');assert.equal(family('87点'),'');
});
