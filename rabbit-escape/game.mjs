import {BEATS,LIMIT,TRAVEL,life,expire,tap,points,lineWidth} from './engine.mjs';
const q=id=>document.getElementById(id),go=q('go'),sound=q('sound'),canvas=q('stage'),ctx=canvas.getContext('2d'),screen=document.querySelector('.screen');
const params=new URLSearchParams(location.search),embedded=params.get('mode')==='collection'&&window.parent!==window;
if(embedded)document.documentElement.classList.add('embedded');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const sprite={};for(const phase of ['ground','jump','air','land']){
 const img=new Image();img.src='./assets/rabbit-'+phase+'.webp';img.onload=()=>draw(elapsed);sprite[phase]=img;
}
let state=life(),mode='menu',origin=0,elapsed=0,lastHit=-99,timeNode=q('time'),audio=null,mute=params.get('mute')==='1',scheduled=[],raf=0;
const X=151,L=278,R=461,T=52,Y=304,F=311;
const rect=(x,y,w,h,r,color)=>{ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=color;ctx.fill();};
function text(label,x,y,size,color){ctx.fillStyle=color;ctx.font='900 '+size+'px system-ui';ctx.fillText(label,x,y)}
function poly(arr,color){ctx.beginPath();arr.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=color;ctx.fill();}
function dot(x,y,r,c){ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill()}
function buildBackdrop(){
 const bg=ctx.createLinearGradient(0,0,0,375);bg.addColorStop(0,'#281b3d');bg.addColorStop(.80,'#704364');bg.addColorStop(1,'#2c243e');ctx.fillStyle=bg;ctx.fillRect(0,0,520,375);
 poly([[51,0],[91,0],[249,F],[26,F]],'#e5a97624');poly([[195,0],[220,0],[247,F],[112,F]],'#f6a18f20');
 for(let y=12;y<270;y+=19)for(let x=12;x<260;x+=19)dot(x,y,.75,'#fac6d23b');
 for(let i=0;i<13;i++){
  const x=i*24-20, h=15+(i*33)%63;rect(x,F-h,16,h,2,'#3d284e');if(i%3===0)dot(x+7,F-h+7,2,'#e884b5');
 }
 // Separate the back wall and floor: painted brick, fixed club lights, then receding boards.
 ctx.save();ctx.globalAlpha=.35;
 for(let row=0;row<7;row++){
  const y=93+row*25;
  rect(0,y,267,1,0,'#bd8ca7');
  for(let x=21+(row%2)*22;x<269;x+=44)rect(x,y,1,24,0,'#a67999');
 }
 ctx.restore();
 for(const [x,y,sx] of [[68,26,2],[195,25,-2]]){
  rect(x-12,y-8,24,12,3,'#21192d');rect(x-8,y-1,16,3,1,'#e9b084');
  dot(x+sx,y+5,2,'#fff0d6');
 }
 rect(0,F,520,64,0,'#42304a');
 for(let x=-252;x<800;x+=40)poly([[150+(x-150)*.28,F],[150+(x-147)*.28,F],[x+3,375],[x,375]],'#221e36aa');
 for(const y of [320,333,349,369])rect(0,y,520,1,0,'#e3a07f37');
 poly([[61,F],[239,F],[270,F+54],[18,F+54]],'#8b505f');poly([[68,F+3],[235,F+3],[253,F+38],[40,F+38]],'#624252');
 text('DEN DEN',36,61,24,'#ffbcac');text('ONE-HAND SESSION',37,78,9,'#f9d8c678');
 rect(L-13,12,R-L+26,347,17,'#20192e');rect(L-10,15,R-L+20,341,14,'#9a6085');rect(L-8,17,R-L+16,337,12,'#2d2544');
 rect(L,T,R-L,Y-T+21,8,'#141826');rect(L-1,Y+22,R-L+2,21,5,'#3b3352');
 text('TAP HERE',L+12,Y+37,10,'#f8e4aa');text('BEAT LANE',L+10,40,11,'#ffcfab');
}
const bg=document.createElement('canvas');bg.width=520;bg.height=375;buildBackdrop();bg.getContext('2d').drawImage(canvas,0,0);
function draw(t){
 ctx.drawImage(bg,0,0);
 const up=t-lastHit, active=up>=0&&up<.40, bounce=active&&!reduced?Math.sin(Math.PI*up/.40)*66:0;
 const phase=!active?'ground':up<.10?'jump':up<.28?'air':'land';
 const i=sprite[phase];
 ctx.save();ctx.translate(X,F-bounce);
 if(i?.naturalWidth){ const w=i.naturalWidth*.39,h=i.naturalHeight*.39;ctx.drawImage(i,-w/2,-h*.87,w,h); }
 ctx.restore();
 if(active&&!reduced){
  const k=up/.4, radius=14+84*k;
  ctx.save();ctx.globalAlpha=(1-k)*.82;ctx.strokeStyle='#ffe5a8';ctx.lineWidth=3.5*(1-k)+.5;
  ctx.beginPath();ctx.ellipse(X,F+3,radius,radius*.24,0,0,Math.PI*2);ctx.stroke();
  ctx.strokeStyle='#fc9dbf';ctx.beginPath();ctx.ellipse(X,F+4,radius*.67,radius*.17,0,0,Math.PI*2);ctx.stroke();ctx.restore();
 }
 if(active&&!reduced)for(let i=0;i<10;i++){const a=i*2.399;dot(X+Math.cos(a)*up*(130+i*9),F-30+Math.sin(a)*up*132,Math.max(1,4-up*9),i%2?'#ffebb4':'#fe91b2')}
 const w=lineWidth(state.hits);
 ctx.save();ctx.beginPath();ctx.rect(L,T,R-L,Y-T+20);ctx.clip();
 for(let j=state.next;j<BEATS.length;j++){
  const dt=BEATS[j]-t;if(dt>TRAVEL+.15)break;
  const y=Y-dt*(Y-T)/TRAVEL, col=j%4===0?'#ff9dc5':'#9aeac9';
  rect(L+4,y-w/2,R-L-8,w,Math.min(6,w*.24),j%4===0?'#96385a55':'#286b6055');
  rect(L+9,y-w/2+2,R-L-18,Math.max(2,w-4),Math.min(4,w*.15),col+'32');
  rect(L+9,y-Math.max(2,w*.083),R-L-18,Math.max(4,w*.166),2,col);
 }
 ctx.restore();
 if(active)rect(L-2,Y-12,R-L+4,24,6,'#fff6ab66');
 rect(L-3,Y-1.5,R-L+6,3,1,'#fff6bc');
 poly([[L-12,Y-6],[L-3,Y],[L-12,Y+6]],'#fff2ad');
 poly([[R+12,Y-6],[R+3,Y],[R+12,Y+6]],'#fff2ad');
}
function beep(t,f,vol=.10,d=.09,type='triangle',drop=.48){
 if(mute||!audio||audio.state!=='running')return;
 const o=audio.createOscillator(),a=audio.createGain();o.type=type;
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*drop,t+d);
 a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(vol,t+.006);a.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+d+.01);scheduled.push(o);
 o.onended=()=>{o.disconnect();a.disconnect();scheduled=scheduled.filter(x=>x!==o)};
}
function stopTones(){for(const o of scheduled)try{o.stop()}catch{}scheduled=[]}
function schedule(){
 if(mute||!audio||audio.state!=='running'||mode!=='play')return;
 const off=audio.currentTime-(performance.now()-origin)/1e3;
 for(let i=0;i<20;i++){
  const at=(i-3)*.5+BEATS[0],t=off+at;if(t<audio.currentTime+.014||at>=LIMIT)continue;
  beep(t,i%4===3?98:76,i%4===3?.25:.15,.12,'sine',.45);
  beep(t,i%2?2110:1670,.033,.046,'triangle',.65);
 }
}
function unlock(){
 if(mute)return;
 try{const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;audio??=new AC();
  if(audio.state==='running')schedule();else audio.resume().then(schedule).catch(()=>{});
 }catch{}
}
function syncSound(){sound.textContent=mute?'音 OFF':'音 ON';sound.setAttribute('aria-pressed',String(!mute))}
sound.addEventListener('click',()=>{mute=!mute;syncSound();if(mute)stopTones();else unlock()});syncSound();
function refresh(t){
 const str=(Math.max(0,LIMIT-t)).toFixed(1);
 if(timeNode.textContent!==str)timeNode.textContent=str;
 if(mode==='play')window.MobGameplayFX?.clockTick(Number(str),timeNode);
 q('hits').textContent=state.hits;q('combo').textContent=state.combo;
}
function mark(e){
 if(!e)return;
 const label=q('caption');
 if(e.type==='hit'){
  lastHit=e.t;label.value=Math.abs(e.error)<.048?'ピッタリ！':'ナイス！';label.className='live';
  window.MobGameplayFX?.signal(Math.abs(e.error)<.048?'precision':'gain',1,'回',q('hits'));
  if(audio?.state==='running')beep(audio.currentTime,570+Math.min(state.combo,12)*32,.067,.125,'triangle',1.39);
 }else{label.value='ミス';label.className='live miss';}
}
function showDone(){
 window.MobGameplayFX?.stop();
 mode='result';stopTones();screen.dataset.playing='false';
 q('result').hidden=false;q('result').classList.toggle('perfect',state.hits===BEATS.length);
 q('rank').textContent=state.hits===BEATS.length?'パーフェクト！':'チャレンジ終了';q('final').textContent=state.hits+' 回';
 q('stats').textContent='全 '+BEATS.length+' ビート / 最大 '+state.best+' 連続 / '+points(state)+' 点';
 q('caption').value='';go.textContent=embedded?'結果を確定':'もう一度';q('tip').textContent=embedded?'大会に今回の点数を記録します':'ビートをつないで記録更新';
}
function frame(now){
 if(mode!=='play')return;
 elapsed=Math.max(0,(now-origin)/1e3);
 const m=expire(state,elapsed);if(m.length)mark(m.at(-1));
 if(state.last&&elapsed-state.last.t>.40)q('caption').value='';
 refresh(elapsed);draw(elapsed);
 if(elapsed>=LIMIT){showDone();return}
 raf=requestAnimationFrame(frame);
}
function start(){
 cancelAnimationFrame(raf);stopTones();
 state=life();lastHit=-99;elapsed=0;origin=performance.now();mode='play';screen.dataset.playing='true';window.MobGameplayFX?.begin(screen,{key:'dendenRabbitEscape',fxFamily:'beat'},()=>mode==='play');
 q('intro').hidden=true;q('result').hidden=true;q('caption').value='';go.innerHTML='ジャンプ <span>SPACE</span>';q('tip').textContent='線が黄色いラインに重なった瞬間にタップ';
 draw(0);refresh(0);unlock();raf=requestAnimationFrame(frame);
}
function press(ev){
 if(mode==='menu'){start();return;}
 if(mode==='play'){
  let stamp=ev?.timeStamp??performance.now();
  if(stamp>1e12||stamp<origin)stamp=performance.now();
  const t=(stamp-origin)/1e3;mark(tap(state,t));refresh(t);draw(t);return;
 }
 if(mode==='result'&&embedded){
  mode='submitted';go.disabled=true;window.parent.postMessage({type:'mob-denden-rabbit-result-v1',round:params.get('round'),points:points(state),cleared:state.cleared},location.origin);
 }else if(mode==='result')start();
}
go.addEventListener('pointerdown',e=>{if(e.isPrimary&&e.button===0&&mode==='play'){e.preventDefault();press(e)}});
go.addEventListener('click',e=>{if(mode!=='play'||e.detail===0)press(e)});
canvas.addEventListener('pointerdown',e=>{if(mode==='play'&&e.isPrimary&&e.button===0){e.preventDefault();press(e)}});
document.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target!==sound&&!go.disabled){e.preventDefault();if(!e.repeat)press(e)}});
screen.addEventListener('contextmenu',e=>{if(mode==='play')e.preventDefault()});
draw(0);refresh(0);
