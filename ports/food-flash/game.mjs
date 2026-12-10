import {feedback} from '../input-feedback.mjs?v=1';
import {FOOD,gap,phase,choosePair,score,shuffle,canPress,flightProgress,mashPoints} from './engine.mjs?v=7';
const params=new URLSearchParams(location.search),embedded=params.get('mode')==='collection'&&window.parent!==window;
if(embedded)document.documentElement.classList.add('embedded');
const PICK_TIMEOUT=15000;
const $=x=>document.getElementById(x);
const arena=$('arena'),stage=$('window'),trains=[...stage.querySelectorAll('.food-train')],startBtn=$('start'),tap=$('tap'),controls=$('controls');
const source=id=>'./assets/food/'+FOOD.find(x=>x.id===id).file, store='mob-food-flash-best-two-v2';
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let start=null,clicks=0,shown=0,pickAt=null,items=[],last=[],slots=[],answers=[],wrong=new Set(),cur='idle',loop=null,fxAt=-Infinity,fx=[];
let pending=null;
if(embedded)$('again').textContent='結果へ';
let best=0;try{best=Math.min(100,Math.max(0,Number(localStorage.getItem(store))||0));}catch{}
$('best').textContent=best;
const preload=url=>new Promise((resolve,reject)=>{const image=new Image();image.onload=()=>resolve(image);image.onerror=reject;image.src=url;});
const art=await Promise.all([...FOOD.map(x=>source(x.id)),'./assets/mural-denden.webp','./assets/mural-pink.webp','./assets/denden-ink.png','./assets/pink-ink.png'].map(preload)).then(()=>true,()=>false);
if(art)startBtn.disabled=false;
else $('hint').textContent='料理やシャッターの画像が読み込めませんでした。ページを再読み込みしてください。';

function doors(open){const width=(open*100).toFixed(2)+'%';stage.querySelector('.left').style.setProperty('--move','-'+width);stage.querySelector('.right').style.setProperty('--move',width);}
function switchTo(value){
 if(cur===value)return;
 cur=value;arena.dataset.phase=cur;
 controls.hidden=cur==='pick'||cur==='result';
 startBtn.hidden=cur!=='idle';
 tap.hidden=cur!=='press';$('meter').hidden=cur!=='press';$('mash-points').hidden=cur!=='press';
 $('count').hidden=!['lead','prepare','think'].includes(cur);
 $('choices').hidden=cur!=='pick';$('result').hidden=cur!=='result';

 const guidance={idle:'3秒連打でシャッターを開け、飛んでくる2品を見極めよう。',lead:'準備！ 合図が出てから連打しよう。',press:'',prepare:'カウントのあと、すき間をよく見て。',fly:'右から左へ、時間差で2品。',think:clicks?'今見えた2品は？ 次の3カウント後に選べます。':'連打がなかったので、扉は閉じたままでした。'};
 if(Object.hasOwn(guidance,cur))$('hint').textContent=guidance[cur];
 const heading={lead:'連打スタートまで',prepare:'料理が通るまで',think:'選択スタートまで'};
 if(heading[cur]){$('count-label').textContent=heading[cur];$('digits').textContent='3';}
 else {$('count-label').textContent='';$('digits').textContent='';}
 if(cur==='press')tap.focus({preventScroll:true});
 if(cur!=='fly')for(const train of trains){train.hidden=true;train.firstElementChild.removeAttribute('src');}
 if(cur==='think')doors(0);
 if(cur==='fly')trains.forEach((train,i)=>{train.firstElementChild.src=source(items[i].id);});
 if(cur==='pick')populate();
}
function onStart(){
 if(!art||!['idle','result'].includes(cur))return;
 if(loop!==null)cancelAnimationFrame(loop);
 start=performance.now();clicks=shown=0;pickAt=null;pending=null;
 items=choosePair(last);last=items.map(f=>f.id);slots=shuffle();answers=[];wrong.clear();$('mash-points').textContent='連打 ＋0 / 20点';
 $('grid').replaceChildren();$('result-food').replaceChildren();$('selection').textContent='0 / 2 品';
 tap.dataset.presses='0';$('meter').value=0;
 doors(0);fxAt=-Infinity;switchTo('lead');
 loop=requestAnimationFrame(tick);
}
function pulse(now){
 if(reduce.matches||now-fxAt<78)return;
 fxAt=now;for(const a of fx)a.cancel();
 if(!tap.animate)return;
 fx=[
  tap.querySelector('.mash-sparks').animate([{opacity:.87,transform:'scale(.86)'},{opacity:0,transform:'scale(1.09)'}],{duration:215,easing:'ease-out'}),
  tap.querySelector('.mash-ring').animate([{opacity:.72,transform:'scale(.82)'},{opacity:0,transform:'scale(1.04)'}],{duration:170,easing:'ease-out'})
 ];
}
function press(){
 const now=performance.now();
 if(cur!=='press'||!canPress(start,now))return;
 clicks++;pulse(now);
 tap.dataset.presses=String(clicks);$('meter').value=Math.min(clicks,30);$('mash-points').textContent='連打 ＋'+mashPoints(clicks)+' / 20点';
 doors(gap(clicks));
 feedback(tap.querySelector('.input-cue'),'mash',reduce.matches);
}
function tick(ms){
 if(cur==='idle'||cur==='result')return;
 const next=phase(start,ms);
 switchTo(next.key);
 if(next.left!==undefined){
  const n=Math.ceil(next.left/1000);
  $('digits').textContent=String(n);
 }
 if(cur==='fly'){
  const width=stage.clientWidth;
  trains.forEach((train,i)=>{
   const q=flightProgress(next.flight,i);
   train.hidden=q===null||(reduce.matches&&Math.abs(q-.5)>=.16);
   if(train.hidden)return;
   const size=train.offsetWidth;
   const x=reduce.matches?(width-size)/2:width+size-(width+2*size)*q;
   train.style.transform='translate('+x+'px,-50%)';
  });
 }
 if(cur==='pick'){
  if(pickAt===null){pickAt=performance.now();$('answer-time').textContent='0.00秒';}
  const e=Math.max(0,ms-pickAt);
  if(embedded&&e>=PICK_TIMEOUT){finish(PICK_TIMEOUT);return;}
  const hundred=Math.min(59999,Math.floor(e/10));
  if(hundred!==shown){shown=hundred;$('answer-time').textContent=embedded?'残り '+Math.max(0,(PICK_TIMEOUT-e)/1000).toFixed(2)+'秒':(hundred/100).toFixed(2)+'秒';}
 }
 loop=requestAnimationFrame(tick);
}
function populate(){
 const doc=document.createDocumentFragment();
 slots.forEach((entry,i)=>{
  const b=document.createElement('button'),pic=document.createElement('img'),k=document.createElement('span');
  b.type='button';b.setAttribute('aria-label',entry.name);b.dataset.key=String((i+1)%10);b.dataset.food=entry.id;b.setAttribute('aria-pressed','false');b.className='food-choice';
  pic.className='tile-art';pic.alt='';pic.src=source(entry.id);pic.draggable=false;
  k.className='key';k.textContent=(i+1)%10;k.setAttribute('aria-hidden','true');
  const cue=document.createElement('span');cue.className='input-cue';cue.setAttribute('aria-hidden','true');
  b.append(pic,k,cue);b.onclick=()=>selected(entry);doc.append(b);
 });
 $('grid').replaceChildren(doc);
}
function selected(entry){
 if(cur!=='pick'||pickAt===null||!entry)return;
 if(answers.some(f=>f.id===entry.id)||wrong.has(entry.id))return;
 const button=$('grid').querySelector('[data-food="'+entry.id+'"]');
 if(!items.some(f=>f.id===entry.id)){
  wrong.add(entry.id);button.dataset.miss='yes';button.disabled=true;button.setAttribute('aria-label',entry.name+'、不正解、マイナス5点');
  feedback(button.querySelector('.input-cue'),'miss',reduce.matches);
  $('selection').textContent=answers.length+' / 2 品 ｜ ミス −'+(wrong.size*5)+'点';
  return;
 }
 answers.push(entry);button.setAttribute('aria-pressed','true');button.disabled=true;button.setAttribute('aria-label',entry.name+'、正解');
 feedback(button.querySelector('.input-cue'),'correct',reduce.matches);
 $('selection').textContent=answers.length+' / 2 品'+(wrong.size?' ｜ ミス −'+(wrong.size*5)+'点':'');
 if(answers.length<2)return;
 finish(performance.now()-pickAt);
}
function finish(elapsed){
 if(cur!=='pick')return;
 const e=Math.max(0,Math.round(elapsed)),s=score(answers.length,e,clicks,wrong.size);
 pending={type:'mob-food-flash-result-v1',round:params.get('round'),points:s.total,correct:answers.length,taps:Math.min(clicks,20),misses:wrong.size,elapsed:e};
 if(loop!==null)cancelAnimationFrame(loop);
 if(s.total>best){
  best=s.total;$('best').textContent=best;
  try{localStorage.setItem(store,String(best));}catch{}
 }
 $('result-food').replaceChildren(...items.map(item=>{const image=new Image();image.src=source(item.id);image.alt=item.name;return image;}));
 $('score').textContent=s.total;
 $('judgment').textContent=(answers.length===2?'2品発見！ ':'時間切れ！ 正解：')+items.map(f=>f.name).join(' ＋ ');
 $('detail').textContent='正解 '+s.base+'点 ＋ 連打 '+s.mash+'点 ＋ 早押し '+s.bonus+'点'+(s.penalty?' − ミス '+s.penalty+'点':'')+' ／ '+(e/1000).toFixed(2)+'秒';
 $('grid').replaceChildren();
 switchTo('result');$('again').focus({preventScroll:true});
}
startBtn.onclick=onStart;
$('again').onclick=()=>{
 if(!embedded){onStart();return;}
 if(cur!=='result'||!pending)return;
 const scorecard=pending;pending=null;$('again').disabled=true;
 window.parent.postMessage(scorecard,location.origin);
};
tap.onclick=press;
document.addEventListener('keydown',e=>{
 if(e.repeat){if(cur==='press'&&(e.code==='Space'||e.code==='Enter'))e.preventDefault();return;}
 if(cur==='press'&&(e.code==='Space'||e.code==='Enter')){e.preventDefault();press();return;}
 const pos=e.key.length===1?'1234567890'.indexOf(e.key):-1;
 if(cur==='pick'&&pos>=0){e.preventDefault();selected(slots[pos]);}
});
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden||['idle','result'].includes(cur))return;
 if(loop!==null)cancelAnimationFrame(loop);
 start=null;doors(0);$('grid').replaceChildren();switchTo('idle');
});
// Cancel Safari's synthesized tap zoom without dropping any valid mash taps.
let touchStart=null,lastEnd=null;
arena.addEventListener('touchstart',e=>{
 if(e.touches.length!==1){touchStart=null;lastEnd=null;return;}
 const t=e.changedTouches[0];touchStart={id:t.identifier,x:t.clientX,y:t.clientY};
},{passive:true});
arena.addEventListener('touchcancel',()=>{touchStart=null;lastEnd=null;},{passive:true});
arena.addEventListener('touchend',e=>{
 const from=touchStart;touchStart=null;
 if(!from||e.touches.length!==0)return;
 const t=[...e.changedTouches].find(t=>t.identifier===from.id);
 if(!t||Math.hypot(t.clientX-from.x,t.clientY-from.y)>16)return;
 const now=performance.now(),button=e.target.closest('button');
 const repeated=lastEnd&&now-lastEnd.time<400&&Math.hypot(from.x-lastEnd.x,from.y-lastEnd.y)<32;
 lastEnd={time:now,x:from.x,y:from.y};
 if(!e.cancelable)return;
 if(button){
  e.preventDefault(); if(!button.disabled&&!button.hidden)button.click();
 }else if(repeated&&!e.target.closest('a'))e.preventDefault();
},{passive:false});
arena.addEventListener('dblclick',e=>e.preventDefault());
arena.addEventListener('contextmenu',e=>{if(e.target.closest('button'))e.preventDefault();});
