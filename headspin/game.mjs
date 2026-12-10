import {GAUGES,scoreTicks,point,measureTick,completedTurns,spinAtlas,markerTick,markerPercent,HALF_MARKER,WIN_MARKER,ART,actualAtlas,atlasPosition} from './engine.mjs?v=record1';
const params=new URLSearchParams(location.search);const embedded=params.get('mode')==='collection'&&window.parent!==window; if(embedded) document.documentElement.classList.add('embedded');
const $=id=>document.getElementById(id);
const stage=$('stage'), sprite=$('sprite'), markerRoot=$('gauges'), start=$('action'), status=$('status'), count=$('rotations'), board=$('stage-label'), bestText=$('best');
const result=$('battle-result'), card=$('result-card'), stamp=$('result-stamp'), crackers=$('crackers'), crowd=stage.querySelector('.crowd');
if(crowd)crowd.innerHTML=Array.from({length:17},(_,i)=>'<i style="--n:'+i+';--rise:'+(3+i*11%12)+'px"></i>').join('');
const reducedMotion=()=>window.matchMedia?.('(prefers-reduced-motion: reduce)').matches===true;
const toprock=$('toprock'), rockArt=new Image(), rockUrl='./assets/toprock-sheet.webp?v=record1';
let rockGrid=actualAtlas(null,null,ART.topRockFrames);
function sizeAtlas(el,grid){el.style.backgroundSize=(grid.columns*100)+'% '+(grid.rows*100)+'%';}
rockArt.addEventListener('load',()=>{stage.classList.add('has-toprock');rockGrid=actualAtlas(rockArt.naturalWidth,rockArt.naturalHeight,ART.topRockFrames);sizeAtlas(toprock,rockGrid);toprock.style.backgroundImage='url("'+rockUrl+'")';});rockArt.fetchPriority='high';rockArt.src=rockUrl;
const finishArt=$('finish-pose'), finishUrl='./assets/finish-pose.webp?v=record1';
finishArt.addEventListener('load',()=>stage.classList.add('has-finish'));
finishArt.src=finishUrl;
const atlasNames=['headspin-sheet.webp','headspin-tuck.webp','headspin-split.webp'];
const atlas=atlasNames.map(name=>{
 const url='./assets/'+name+'?v=record1',img=new Image();
 const item={url,img,ready:false,grid:actualAtlas(null,null,ART.spinFrames)};
 img.addEventListener('load',()=>{item.grid=actualAtlas(img.naturalWidth,img.naturalHeight,ART.spinFrames);item.ready=true;if(name===atlasNames[0])stage.classList.add('has-frames');});
 img.fetchPriority=name===atlasNames[0]?'high':'low';img.src=url;return item;
});
const settings=[
 {start:'１本目：回転の入りを決めよう。',stop:'止める（1/3）'},
 {start:'２本目：軸を安定させよう。',stop:'止める（2/3）'},
 {start:'３本目：最後の一押し！',stop:'止める（3/3）'}
];
const rows=GAUGES.map(({name},i)=>{
 const box=document.createElement('div');
 box.className='gauge';box.dataset.state='wait';
 box.innerHTML='<div class="label"><span>0'+(i+1)+'　'+name+'</span><span class="marker-label">待機</span></div><div class="rail" aria-hidden="true"><i class="target"></i><i class="marker"></i></div>';
 const target=box.querySelector('.target');target.style.left=markerPercent(HALF_MARKER-WIN_MARKER);target.style.width=markerPercent(WIN_MARKER*2);
 markerRoot.append(box);
 return {box,marker:box.querySelector('.marker'),label:box.querySelector('.marker-label')};
});
let record=0;
try {record=Math.max(0,Math.min(100,Number(localStorage.getItem('mob-party-denden-headspin-judged-best-v3'))||0));} catch {}
const updateBest=()=>bestText.textContent=record?record+'点':'―';updateBest();
let mode='idle', active=0, stops=[], startAt=0, spinStart=0, spinTime=0, revealEnd=0, run, lastPaint=-1;
let displayed=0, lastAtlas=-1, rockStart=0, lastRock=-1;
let audio;
function blip(hz,type='sine',vol=.065,delay=0){
 if(params.get('mute')==='1')return;
 try{const Ctx=window.AudioContext||window.webkitAudioContext;if(!Ctx)return;audio??=new Ctx();if(audio.state==='suspended')void audio.resume()?.catch(()=>{});const t=audio.currentTime+delay,o=audio.createOscillator(),g=audio.createGain();o.type=type;o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(vol,t+.018);g.gain.exponentialRampToValueAtTime(.001,t+.17);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.18);}catch{}
}
const cone='<svg class="party-cone" viewBox="0 0 65 62" aria-hidden="true"><path class="cone-rope" d="M16 50c-12 4-3 13 4 5"/><path class="cone-shell" d="M13 49 40 9l20 19-41 27z"/><path class="cone-rib" d="m20 39 8 9m-1-19 12 13m-5-23 17 16"/><ellipse class="cone-mouth" cx="49" cy="18" rx="14" ry="6" transform="rotate(43 49 18)"/><path class="cone-highlight" d="m14 48 13-18" /></svg>';
const streamers=['M7 82C32 78 1 57 29 58S22 27 53 37 65 12 83 4','M15 90C9 67 45 77 39 53 33 25 73 51 70 17','M25 88C29 61 64 64 60 44 56 25 77 36 91 21'];
function crackerParty(rank){
 const count=rank==='perfect'?16:rank==='strong'?12:8;
 return ['berry','mint'].map((theme,side)=>{
  const curl='<svg class="party-ribbons" viewBox="0 0 100 100" aria-hidden="true">'+streamers.map((d,i)=>'<path style="--r:'+i+'" d="'+d+'"/>').join('')+'</svg>';
  const confetti=Array.from({length:count},(_,i)=>{
   const fraction=(i*(side?47:37)%101)/100, x=12+i*61%83, y=14+i*43%73;
   return '<i class="party-bit" style="--x:'+x+'%;--y:'+y+'%;--twist:'+(i*43-180)+'deg;--n:'+i+';--delay:'+Math.round(fraction*190)+'ms"></i>';
  }).join('');
  return '<div class="party-cracker '+theme+'">'+cone+curl+confetti+'</div>';
 }).join('');
}
function popCrackers(rank,offset=0){
 if(params.get('mute')==='1'||!audio)return;
 try{
  const seconds=.12,length=Math.floor(audio.sampleRate*seconds), buffer=audio.createBuffer(1,length,audio.sampleRate), values=buffer.getChannelData(0);
  for(let i=0;i<length;i++)values[i]=(Math.random()*2-1)*Math.exp(-i/length*9)*(i%3===0?1:.72);
  const volume=rank==='perfect'?.19:rank==='strong'?.16:.12;
  [0,.055].forEach((delay,i)=>{
   const src=audio.createBufferSource(), hp=audio.createBiquadFilter(), gain=audio.createGain();
   src.buffer=buffer;hp.type='highpass';hp.frequency.value=730+i*230;
   gain.gain.value=volume*(i?.75:1);src.connect(hp);hp.connect(gain);gain.connect(audio.destination);
   src.start(audio.currentTime+offset+delay);
  });
 }catch{}
}
function paintMarker(i,tick){const x=markerPercent(tick);if(rows[i].marker.style.left!==x)rows[i].marker.style.left=x;}
function paintSpin(value){
 const turn=Math.min(run.spins-1,Math.max(0,Math.floor(value)));
 const wanted=spinAtlas(turn,run.spins), which=atlas[wanted]?.ready?wanted:0;
 const grid=atlas[which].grid;
 const frame=Math.min(grid.count-1,Math.floor((value-Math.floor(value))*grid.count));
 if(which!==lastAtlas&&atlas[which].ready){
   sprite.style.backgroundImage='url("'+atlas[which].url+'")';sizeAtlas(sprite,grid);
   lastAtlas=which;sprite.dataset.atlas=String(which);
 }
 if(frame!==lastPaint||which!==Number(sprite.dataset.paintedAtlas)){lastPaint=frame;sprite.dataset.paintedAtlas=String(which);sprite.dataset.frame=String(frame);sprite.style.backgroundPosition=atlasPosition(frame,grid);}
}
function paintGauge(at){displayed=markerTick(point(at-startAt,active));paintMarker(active,displayed);}
function paintDance(at){
 const frame=reducedMotion()?1:Math.floor(Math.max(0,at-rockStart)/ART.topRockTick)%rockGrid.count;
 if(frame===lastRock)return;
 lastRock=frame;toprock.style.backgroundPosition=atlasPosition(frame,rockGrid);toprock.dataset.frame=String(frame);
}
function readyGauge(at){
 startAt=at;rows[active].box.dataset.state='active';rows[active].label.textContent='動作中';
 paintGauge(at);
 start.textContent=settings[active].stop;status.textContent=settings[active].start;
}
function begin(at){
 blip(240,'triangle',.038);
 active=0;stops=[];mode='gauges';run=undefined;window.MobGameplayFX?.begin(stage,{key:'dendenHeadspin',fxFamily:'beat'},()=>['gauges','spin','reveal'].includes(mode));lastPaint=-1;lastAtlas=-1;
 card.hidden=true;card.innerHTML='';delete card.dataset.newBest;delete card.dataset.perfect;
 stage.dataset.spinning='false';stage.dataset.finished='false'; stage.dataset.toprock='true';rockStart=at;lastRock=-1;paintDance(at);result.dataset.active='false'; delete result.dataset.rank; crackers.innerHTML=''; count.textContent='0';board.textContent='TOPROCK';
 for(const {box,label} of rows){box.dataset.state='wait';delete box.dataset.hit;label.textContent='待機';}
 readyGauge(at);
 queueFrame();
}
function spin(at){
 run=scoreTicks(stops);mode='spin';
 spinStart=at;spinTime=720+44*run.spins;stage.dataset.toprock='false';
 start.disabled=true;start.textContent='回転中…';
 status.textContent=run.perfect?'中央３本！パーフェクトの回転へ。':'デンデン、回転スタート！';
 stage.dataset.spinning=String(run.spins>0); board.textContent=run.perfect?'POWER ENTRY':'HEADSPIN';
 blip(run.perfect?370:220,'triangle',.04);
 paintSpin(0);
}
function reveal(at){
 mode='reveal';stage.dataset.spinning='false';stage.dataset.finished='true';count.textContent=String(run.spins);
 const rank=run.perfect?'perfect':run.score>=75?'strong':'open';
 result.dataset.rank=rank;
 stamp.textContent=run.perfect?'PERFECT':'';
 crackers.innerHTML=crackerParty(rank);
 popCrackers(rank,reducedMotion()?.23:0);
 result.dataset.active='true';board.textContent='BATTLE RESULT';
 status.textContent='フィニッシュ！';
 revealEnd=at+(reducedMotion()?0:460);
 if(revealEnd===at)finish();
}
function scoreImpact(){
 if(params.get('mute')==='1'||!audio)return;
 try{
  const t=audio.currentTime, osc=audio.createOscillator(), gain=audio.createGain();
  osc.type='sine';
  osc.frequency.setValueAtTime(92,t);osc.frequency.exponentialRampToValueAtTime(45,t+.13);
  gain.gain.setValueAtTime(.001,t);gain.gain.linearRampToValueAtTime(.108,t+.011);
  gain.gain.exponentialRampToValueAtTime(.001,t+.2);
  osc.connect(gain);gain.connect(audio.destination);osc.start(t);osc.stop(t+.21);
 }catch{}
}
function finish(){
 window.MobGameplayFX?.stop();
 mode='result';
 const improved=run.score>record;
 card.dataset.newBest=String(improved);card.dataset.perfect=String(run.perfect);
 card.innerHTML='<div class="record-kicker"><b>今回の記録</b>'+(improved?'<span>自己ベスト更新！</span>':'')+'</div><div class="record-value"><strong>'+run.spins+'<small>周</small></strong><i aria-hidden="true">／</i><strong>'+run.score+'<small>点</small></strong></div>';
 card.hidden=false;
 scoreImpact();
 if(run.perfect&&!reducedMotion()){[392,523,659].forEach((hz,i)=>blip(hz,'triangle',.024,.21+i*.075));}
 stage.dataset.spinning='false';board.textContent=run.perfect?'PERFECT !':'ROUND CLEAR';
 count.textContent=String(run.spins);
 status.textContent=embedded?'記録を確定できます。':'もう一度挑戦できます。';
 if(improved){record=run.score;try{localStorage.setItem('mob-party-denden-headspin-judged-best-v3',String(record));}catch{}updateBest();}
 start.disabled=false;start.textContent=embedded?'結果を確定':'もう１回';
}
function act(at=performance.now()){
 if(mode==='spin'||mode==='reveal') return;
 if(mode==='result'&&embedded){mode='submitted';window.parent.postMessage({type:'mob-denden-headspin-result-v6',round:params.get('round'),spins:run.spins,points:run.score,stops:[...stops]},location.origin);return;}
 if(mode==='idle'||mode==='result'){begin(at);return;}
 if(mode!=='gauges')return;
 const actual=displayed;stops.push(actual);
 const check=measureTick(actual).kind;
 blip(check==='perfect'?528+active*82:check==='good'?340:158,'triangle',.045);
 const row=rows[active];
 if(check==='perfect')window.MobGameplayFX?.signal('precision',0,'',row.box);
 paintMarker(active,actual); row.box.dataset.state='done';row.box.dataset.hit=check;
 const shift=actual-HALF_MARKER;const offset=(Math.abs(shift)/1000).toFixed(3);
 row.label.textContent=check==='perfect'?'中央':(shift<0?'左':'右')+offset+'%';
 active++;
 if(active===GAUGES.length) spin(at);else readyGauge(at);
}
// A touch/mouse fires on the press, not on release. Ignore the matching synthetic click.
let recentPointer=-Infinity;
start.addEventListener('pointerdown',e=>{if(e.isPrimary===false||(e.button!=null&&e.button!==0))return;e.preventDefault();recentPointer=performance.now();act(recentPointer);});
start.addEventListener('click',e=>{if((e.detail??0)>0&&performance.now()-recentPointer<900)return;act();});
document.addEventListener('keydown',e=>{
 if(e.code!=='Space') return;
 if(e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,select,textarea,[contenteditable=true]')) return;
 e.preventDefault();
 if(!e.repeat) act();
});
function frame(at){
 framePending=false;
 if(mode==='gauges'){paintGauge(at);paintDance(at);}
 if(mode==='spin'){
  const p=Math.max(0,Math.min(1,(at-spinStart)/spinTime));
  const exact=run.spins*(1-(1-p)**1.24);
  const counter=String(completedTurns(at-spinStart,spinTime,run.spins));if(count.textContent!==counter)count.textContent=counter;
  if(run.spins>0)paintSpin(exact);
  if(p>=1)reveal(at);
 }
 if(mode==='reveal'&&at>=revealEnd)finish();
 if(mode==='gauges'||mode==='spin'||mode==='reveal')queueFrame();
}
let framePending=false;
function queueFrame(){if(!framePending){framePending=true;requestAnimationFrame(frame);}}
