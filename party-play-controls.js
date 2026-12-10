/* Shared cabinet key families; leave playfield targets, labels and event wiring untouched. */
(function(root){
  'use strict';
  const groups=/\bcontrols\b|(?:control|controls|ufo-panel|drop-btn|stop-v127|stop-v203)(?:-|\b)/;
  const action=/発射|砲撃|撃つ|ショット|アタック|攻撃|^(?:hit|fire|shoot|attack)/i;
  const jump=/ジャンプ|飛ぶ|とぶ|跳ぶ|jump/i;
  const stop=/ストップ|止める|停止|ブレーキ|stop|brake/i;
  const grab=/つかむ|キャッチ|取る|拾う|落とす|下ろす|drop|catch|grab/i;
  const dive=/沈む|潜水|dive/i;
  const defence=/ガード|防御|盾|guard|block/i;
  const spin=/まわす|回す|回転|スピン|リズム|spin|rhythm/i;
  const plain=/^(?:go|start|action|ok)$|スタート|始める|開始|決定|押す|タップ|レッツゴー/i;
  const directions={
    '←':'left','◀':'left','⬅':'left','左':'left','L':'left',
    '→':'right','▶':'right','➡':'right','右':'right','R':'right',
    '↑':'up','▲':'up','上':'up','U':'up',
    '↓':'down','▼':'down','下':'down','D':'down'
  };
  function family(label='',id='',dataDirection=''){
    const compact=label.trim().replace(/[\uFE0F]/g,'');
    const explicit=directions[compact]||directions[dataDirection]||(/^(left|right|up|down)$/.test(dataDirection)?dataDirection:null);
    if(explicit)return explicit;
    if(dive.test(label)||dive.test(id))return 'dive';
    if(stop.test(label)||/^.+Stop(?:Btn|\d*)$/.test(id))return 'stop';
    if(spin.test(label))return 'spin';
    if(jump.test(label)||jump.test(id))return 'jump';
    if(grab.test(label)||grab.test(id))return 'grab';
    if(defence.test(label))return 'guard';
    if(action.test(label)||action.test(id)||/Shoot|Fire/.test(id))return 'shoot';
    if(/左へ|^左に|^左移動/.test(label)||/Left(?:Btn|\d*)$/.test(id))return 'left';
    if(/右へ|^右に|^右移動/.test(label)||/Right(?:Btn|\d*)$/.test(id))return 'right';
    if(/上へ|^上に/.test(label)||/Up(?:Btn|\d*)$/.test(id))return 'up';
    if(/下へ|^下に/.test(label)||/Down(?:Btn|\d*)$/.test(id))return 'down';
    if(plain.test(label)||plain.test(id))return 'go';
    return '';
  }
  function contextual(button,screen){
    for(let node=button;node&&node!==screen;node=node.parentElement){
      if(groups.test(node.getAttribute('class')||'')||node.hasAttribute('data-controls'))return true;
    }
    return false;
  }
  function scan(screen){
    if(!screen.classList.contains('gameplay-fit'))return;
    for(const key of screen.querySelectorAll('button:not([data-mob-key])')){
      if(key.matches('[data-hole],[data-mob],[data-card],[data-defender218],[data-pay],[aria-haspopup]')||
        key.closest('dialog,.countdown,.result,.game-result,.party-modal,[role="dialog"]'))continue;
      // CSS-positioned stage pieces must keep their original geometry.
      const style=getComputedStyle(key);
      if(style.position==='absolute'||style.position==='fixed')continue;
      const label=(key.getAttribute('aria-label')||key.textContent).replace(/\s+/g,' ').trim();
      const visualDirection=directions[label];
      const named=family(label,key.id,key.dataset.d||key.dataset.direction||'');
      if(!named&&!contextual(key,screen))continue;
      key.dataset.mobKey=named||'go';
      if(visualDirection||key.querySelector('svg,img'))key.dataset.mobLegend='original';
    }
  }
  if(typeof module!=='undefined')module.exports={family};
  if(typeof document==='undefined')return;
  const screen=document.getElementById('screen');if(!screen)return;
  let pending=false;
  const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;scan(screen);});};
  new MutationObserver(list=>{if(list.some(x=>x.type==='attributes'||Array.from(x.addedNodes).some(n=>n.nodeType===1)))schedule();})
    .observe(screen,{childList:true,subtree:true});
  new MutationObserver(schedule).observe(screen,{attributes:true,attributeFilter:['class']});
  schedule();
})(typeof window==='undefined'?globalThis:window);
