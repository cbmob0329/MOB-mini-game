/* Host adapter only. The allowlisted original game engine lives in party-five-v9-engine.js. */
(function(root){
'use strict';
const entries=Object.freeze([
 [179,301,'chargeJumpV9Mob',2,'チャージジャンプ','長押しでためて離す。10秒で5着地。花の中央ほど高得点。落下で終了。'],
 [180,302,'clockworkV9Mob',103,'時計塔の五連歯車','光る歯車のタイミングを合わせる。10秒、最大100点。'],
 [182,304,'halfFeastV9Mob',201,'ごちそうを半分こ','皿の外から外へスワイプ。3皿を同じ大きさに切り分ける。'],
].map(([no,legacy,key,sourceId,title,sub])=>Object.freeze({no,legacy,key,sourceId,title,sub,fiveV9:true})));
const WIDTH=480,HEIGHT=600,STEP=.02;
const PLAY_GUIDES=Object.freeze({"chargeJumpV9Mob":["押す → 溜める → 離す","デンデンを長押しして、離すとジャンプ。着地点の中央を狙おう。","足場を外して落下すると終了。10秒で5回着地。"],"clockworkV9Mob":["振り子が中央でタップ","振り子が緑の帯の真ん中に来たら画面をタップ。Spaceキーでも操作できます。","10秒で歯車を5回かみ合わせる。"],"halfFeastV9Mob":["皿の外から外へ、一筆","ごちそうを同じ大きさに切り分けるよう、皿の外から外へスワイプ。","10秒で3皿。中央に近いほど高得点。"]});

const points=v=>Math.max(0,Math.min(100,Math.round(Number.isFinite(Number(v))?Number(v):0)));
const entry=key=>entries.find(d=>d.key===key);
const seed=()=>((Date.now()+ ++serial)>>>0);
let serial=0,loading=null,engine=null,originalActor=null;
function load(){
 if(loading)return loading;
 loading=import('./party-five-v9/party-five.mjs').then(bundle=>{
   if(bundle.gameIds.join(',')!=='2,103,201')throw Error('予期しないゲーム一覧です');
   engine=bundle.PartyFive;originalActor=bundle.loadPartyFiveArt();return engine;
 }).catch(err=>{loading=null;throw err;});
 return loading;
}
function run(api){
 const {def,screen,player,valid,countdown,done,own,esc}=api;
 const lab=api.engine||engine;
 if(!lab||!entry(def.key))throw Error('追加ゲームデータが読み込めません。再読み込みしてください。');
 const listener=new AbortController(),signal=listener.signal;
 const view=document.createElement('section');view.className='season-shell five-v9-shell';
 view.dataset.fiveGame=def.key;view.dataset.phase='ready';
 const guide=PLAY_GUIDES[def.key];
 view.innerHTML=`<header><div><small>MOB PARTY GAMES${def.catalogNo ? ' · G'+def.catalogNo : ''}</small><h2>${esc(def.title)}</h2></div><div class="five-v9-hud"><strong data-time aria-label="残り時間">10.0秒</strong><button type="button" data-pause disabled>一時停止</button></div></header><div class="season-world five-v9-world"><canvas width="480" height="600" aria-label="${esc(def.title)}の操作盤"></canvas></div><aside data-five-help><b>${esc(guide[0])}</b><p>${esc(guide[1])}</p><small>${esc(guide[2])}</small></aside>`;
 screen.replaceChildren(view);
 const canvas=view.querySelector('canvas'),ctx=canvas.getContext('2d'),stage=view.querySelector('.five-v9-world'),timer=view.querySelector('[data-time]'),pauseButton=view.querySelector('[data-pause]');
 if(!ctx)throw Error('ゲーム画面を準備できませんでした。');
 let state=lab.create(def.sourceId,seed()),previousScore=0,pointer=null,space=false,raf=0,disposed=false,active=false,paused=false,last=null,accum=0,observer=null,delivered=false,assetTimer=0,assetResolve=()=>{};
 const actor=new Image();
 const reduced=root.matchMedia?.('(prefers-reduced-motion: reduce)');
 const normalize=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)*WIDTH/r.width,y:(e.clientY-r.top)*HEIGHT/r.height};};
 const live=()=>!disposed&&active&&!paused&&!state.done&&valid()&&!document.hidden;
 const draw=()=>{if(!disposed&&valid()){lab.paint(ctx,lab.frame(state,HEIGHT),actor.naturalWidth?actor:originalActor||actor);const lit=state.flash>0&&active&&!paused?'on':'off';if(stage.dataset.hit!==lit)stage.dataset.hit=lit;const left=Math.max(0,10-state.t);timer.textContent=left.toFixed(1)+'秒';if(active&&!paused){root.MobGameplayFX?.clockTick(left,timer);const points=def.sourceId===2?lab.results(state).points:Math.round(state.score);if(points>previousScore)root.MobGameplayFX?.signal('gain',points-previousScore,'点');previousScore=points;}}};
 function fit(){
  if(disposed)return;
  const box=stage.getBoundingClientRect(),scale=Math.max(.01,Math.min(box.width/WIDTH,box.height/HEIGHT));
  canvas.style.width=(WIDTH*scale)+'px';canvas.style.height=(HEIGHT*scale)+'px';
  state.minTouchRadius=22/scale;state.reducedMotion=!!reduced?.matches;draw();
 }
 function cancel(){
  const prev=pointer,held=space||prev!==null;
  pointer=null;space=false;
  if(held)lab.input(state,'cancel',state.p||{x:240,y:300});
  if(prev!==null)try{canvas.releasePointerCapture(prev)}catch{}
 }
 function setPaused(value){
  if(disposed||!active||state.done||paused===value||!valid())return;
  paused=value;last=null;accum=0;

  if(paused)cancel();
  view.dataset.phase=paused?'paused':'play';pauseButton.textContent=paused?'再開':'一時停止';
  pauseButton.setAttribute('aria-pressed',String(paused));
 }
 function dispose(){
  if(disposed)return;
  cancel();disposed=true;active=false;

  cancelAnimationFrame(raf);clearTimeout(assetTimer);assetResolve();observer?.disconnect();
  listener.abort();view.remove();
 }
 own(dispose);
 function finish(){
  if(delivered||!state.done||!valid())return false;
  delivered=true;const result=lab.results(state),score=points(result.points),note=lab.resultLabel?.(state,result)||'';dispose();if(valid())done(score,note);return true;
 }
 function frame(now){
  if(disposed)return;
  if(!valid()){dispose();return;}
  if(finish())return;
  if(!live()){last=null;raf=requestAnimationFrame(frame);return;}
  const dt=last===null?0:Math.min(.25,Math.max(0,(now-last)/1000));last=now;
  accum+=dt;
  while(accum>=STEP&&!state.done){
    const before=state.landings?.length||0,y=state.target?.y;
    lab.step(state,STEP);accum-=STEP;
    if(state.landings?.length>before){const landing=state.landings.at(-1);root.MobGameplayFX?.impact(canvas,landing.x/WIDTH,y/HEIGHT,'landing');}
  }
  draw();
  if(finish())return;
  raf=requestAnimationFrame(frame);
 }
 function bind(el,name,cb,options={}){el.addEventListener(name,cb,{...options,signal});}
 bind(canvas,'pointerdown',e=>{
  if(!live()||pointer!==null||space||e.isPrimary===false||(e.pointerType==='mouse'&&e.button!==0))return;

  e.preventDefault();pointer=e.pointerId;try{canvas.setPointerCapture(pointer)}catch{}
  lab.input(state,'down',normalize(e));
 });
 bind(canvas,'pointermove',e=>{if(!live()||e.pointerId!==pointer)return;e.preventDefault();lab.input(state,'move',normalize(e));});
 bind(canvas,'pointerup',e=>{
  if(e.pointerId!==pointer)return;e.preventDefault();
  if(live()){
    const ratings=state.ratings?.length||0;
    lab.input(state,'up',normalize(e));
    if(state.ratings?.length>ratings&&state.cut){const {a,b}=state.cut;const dx=b.x-a.x,dy=b.y-a.y,at=Math.max(0,Math.min(1,((240-a.x)*dx+(317-a.y)*dy)/(dx*dx+dy*dy)));root.MobGameplayFX?.impact(canvas,(a.x+dx*at)/WIDTH,(a.y+dy*at)/HEIGHT,'cut');}
  }
  const prev=pointer;pointer=null;try{canvas.releasePointerCapture(prev)}catch{}
 });
 for(const name of ['pointercancel','lostpointercapture'])bind(canvas,name,e=>{if(pointer===e.pointerId)cancel();});
 for(const name of ['dblclick','contextmenu','dragstart'])bind(canvas,name,e=>e.preventDefault());
 bind(root,'keydown',e=>{
  if(!active||e.repeat||e.defaultPrevented||e.target?.closest?.('input,select,textarea,button,[contenteditable]'))return;
  if(e.code==='Escape'){e.preventDefault();setPaused(!paused);return;}
  if(e.code!=='Space'||!live()||pointer!==null||space)return;
  e.preventDefault();space=true;lab.input(state,'down',{x:240,y:400});
 });
 bind(root,'keyup',e=>{if(e.code!=='Space'||!space)return;e.preventDefault();space=false;if(live())lab.input(state,'up',{x:240,y:400});});
 bind(pauseButton,'click',()=>setPaused(!paused));
 bind(root,'blur',()=>setPaused(true));
 bind(document,'visibilitychange',()=>{if(document.hidden)setPaused(true);});
 bind(root,'pagehide',()=>setPaused(true));
 bind(reduced||root,'change',()=>{state.reducedMotion=!!reduced?.matches;});
 const assets=new Promise(resolve=>{assetResolve=resolve;actor.onload=actor.onerror=resolve;assetTimer=setTimeout(resolve,1200);actor.src=player.img;if(actor.complete)resolve();});
 if(root.ResizeObserver){observer=new root.ResizeObserver(fit);observer.observe(stage);}else bind(root,'resize',fit);
 fit();
 const ready=(async()=>{

  await assets;clearTimeout(assetTimer);
  if(disposed||!valid()){dispose();return false;}
  fit();if(!(await countdown())||disposed||!valid()){dispose();return false;}
  active=true;view.dataset.phase='play';pauseButton.disabled=false;
  raf=requestAnimationFrame(frame);return true;
 })();
 return {ready,dispose};
}
const api={entries,entry,points,run,load};
if(typeof module!=='undefined')module.exports=api;
else {root.MobPartyFiveV9Host=api;void load().catch(()=>{});}
})(typeof window==='undefined'?globalThis:window);
