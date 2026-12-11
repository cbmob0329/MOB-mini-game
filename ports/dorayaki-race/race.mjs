import {primaryJumpPointer} from './race-input.mjs';
import {feedback} from '../input-feedback.mjs?v=1';
const params=new URLSearchParams(location.search),embedded=params.get('mode')==='collection'&&window.parent!==window;
if(embedded)document.documentElement.classList.add('embedded');
const motionPref=matchMedia('(prefers-reduced-motion: reduce)');
import {createRace, requestJump, tick, score, terrain, pads, pits, speedAt, floorAt, foodAt, pickupPositions, STEP, FINISH} from './race-engine.mjs?v=dora-tune1';
const $=id=>document.getElementById(id), root=$('race'), canvas=$('track'), ctx=canvas.getContext('2d',{alpha:false});
let W=900,H=506,baseX=198,view={scale:1,offset:0,dpr:1,height:506};
function fit(){
 const box=canvas.getBoundingClientRect();if(box.width<1||box.height<1)return;
 const dpr=Math.min(2,window.devicePixelRatio||1),narrow=box.width<600&&box.height>box.width*.85;
 const scale=Math.min(box.width/(narrow?675:900),box.height/440),worldH=box.height/scale;
 W=box.width/scale;H=Math.max(506,worldH);baseX=narrow?149:Math.min(210,W*.23);
 view={scale,offset:worldH>563?worldH*.77-400:Math.max(-30,(worldH-506)*.28),dpr,height:box.height};
 const pw=Math.round(box.width*dpr),ph=Math.round(box.height*dpr);if(canvas.width!==pw||canvas.height!==ph){canvas.width=pw;canvas.height=ph;}
}
new ResizeObserver(fit).observe(canvas);fit();
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let race=createRace(),mode='home',beginAt=0,prior=0,acc=0,endingAt=0,fx=[],audio,sound=true,hudState='',toastUntil=0,lastPress=-Infinity;
const colors=['#ffd575','#ee6d95','#94d5bc','#6ed0dc','#fff0be'];
const art=Object.fromEntries(['run0','run1','run2','run3','jump','double','land','win','home'].map(k=>{const im=new Image();im.src='assets/'+k+'.webp';return [k,im]}));
try{sound=localStorage.getItem('mob-dora-race-sound')!=='off'}catch{}
if(embedded&&params.get('mute')==='1')sound=false;
$('hauled').textContent='どら焼き 0 / '+pickupPositions.length;
$('food-view').textContent='0 / '+pickupPositions.length;
if(embedded)$('retry').textContent='結果へ';
function soundUI(){const b=$('sound');b.ariaPressed=String(sound);b.textContent=sound?'音あり':'音なし'}
soundUI();
$('sound').addEventListener('click',()=>{sound=!sound;try{localStorage.setItem('mob-dora-race-sound',sound?'on':'off')}catch{}soundUI();unlock()});
function unlock(){if(!sound)return;try{audio??=new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')void audio.resume().catch(()=>{})}catch{}}
function tone(notes){if(!sound||audio?.state!=='running')return;for(const [hz,end,sec=.12,vol=.027] of notes){
 const o=audio.createOscillator(),a=audio.createGain(),t=audio.currentTime+end;o.type='triangle';o.frequency.setValueAtTime(hz,t);a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(vol,t+.009);a.gain.exponentialRampToValueAtTime(.0001,t+sec);o.connect(a);a.connect(audio.destination);o.start(t);o.stop(t+sec+.01)
}}
const mod=(a,b)=>((a%b)+b)%b;
function shape(points,fill,stroke,width=2){ctx.beginPath();for(let i=0;i<points.length;i++){const [x,y]=points[i];i?ctx.lineTo(x,y):ctx.moveTo(x,y)}ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke()}}
function rr(x,y,w,h,r,f,s=null,lw=2){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=f;ctx.fill();if(s){ctx.strokeStyle=s;ctx.lineWidth=lw;ctx.stroke()}}
function line(points,c,w=3){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=c;ctx.lineWidth=w;ctx.lineJoin='round';ctx.stroke()}
function oval(x,y,w,h,c,s=null,lw=2){ctx.beginPath();ctx.ellipse(x,y,w,h,0,0,Math.PI*2);ctx.fillStyle=c;ctx.fill();if(s){ctx.strokeStyle=s;ctx.lineWidth=lw;ctx.stroke()}}
function star(x,y,r,c){const v=[];for(let i=0;i<8;i++){const t=i*Math.PI/4-Math.PI/2,d=i%2?r*.28:r;v.push([x+Math.cos(t)*d,y+Math.sin(t)*d])}shape(v,c)}
function cloud(x,y,k){
 oval(x,y,65*k,18*k,'#fff2cb');oval(x-22*k,y-9*k,23*k,18*k,'#fff2cb');oval(x+11*k,y-13*k,29*k,21*k,'#fff2cb');
}
function landscape(cam,t){
 const sky=ctx.createLinearGradient(0,15,0,380);sky.addColorStop(0,'#54b5c8');sky.addColorStop(1,'#f6e6ad');ctx.fillStyle=sky;ctx.fillRect(0,0,W,H);
 oval(735-cam*.004,91,45,45,'#ffe5a0');
 for(let i=-1;i<5;i++)cloud(i*260-mod(cam*.053,260)+112,65+(i%3)*21,.57+mod(i,3)*.15);
 const far=-mod(cam*.16,420), spans=Math.ceil(W/420)+2;
 for(let i=-1;i<spans;i++){const x=far+i*420;shape([[x,330],[x+59,225],[x+124,205],[x+182,129],[x+259,207],[x+300,176],[x+420,313],[x+430,510],[x,510]],'#57918b','#447875');shape([[x+137,190],[x+182,129],[x+237,187],[x+205,176],[x+182,159],[x+158,187]],'#bfc89b')}
 rr(0,280,W,153,0,'#8ec6ad');
 for(let i=-2;i<Math.ceil(W/157)+2;i++){const x=(i*157-mod(cam*.27,157));line([[x,306+(i%3)*18],[x+50,306+(i%3)*18]],'#bce5c5',3)}
 const mid=-mod(cam*.45,300);for(let i=-1;i<Math.ceil(W/300)+2;i++){
  const x=i*300+mid;shape([[x-12,414],[x-17,389],[x+20,350],[x+59,344],[x+93,322],[x+170,336],[x+228,354],[x+290,345],[x+320,399],[x+320,520],[x-12,520]],'#79a47e','#527d6c');
  const bx=x+151, by=352;
  shape([[bx-33,by],[bx-33,by-55],[bx+14,by-91],[bx+57,by-57],[bx+57,by+3]],i%2?'#f6cb92':'#ed9e81','#62544c');
  shape([[bx-43,by-50],[bx+12,by-103],[bx+65,by-54],[bx+60,by-47],[bx+15,by-86],[bx-36,by-45]],'#a55a61','#6f4b54');
  rr(bx-18,by-47,20,23,3,'#79b4a8','#635a4f');rr(bx+18,by-39,18,39,2,'#905f63','#655053');
  for(let q=0;q<2;q++){let cx=x+34+q*48;rr(cx,337,6,26,2,'#906f61');oval(cx,329,22,26,'#478c70','#3e6b60',2);oval(cx-6,322,9,12,'#79a777');}
 }
}
function warning(x,y,txt,scheme){
 line([[x,y],[x,y-53]],'#754837',6);rr(x-43,y-75,86,28,6,scheme,'#543748',3);
 ctx.font='950 15px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#533344';ctx.fillText(txt,x,y-61);
}
function drawTrack(cam){
 for(const [a,b,ya,yb] of [[-1000,0,400,400],...terrain]){
  const x0=a-cam,x1=b-cam;if(x1<-10||x0>W+10)continue;
  shape([[x0,ya],[x1,yb],[x1,H+4],[x0,H+4]],'#af6a53','#875a55');
  shape([[x0,ya],[x1,yb],[x1,yb+11],[x0,ya+11]],'#f2ca8b','#65454b',2);
  shape([[x0,ya+13],[x1,yb+13],[x1,yb+29],[x0,ya+29]],'#d79061');
  for(let p=Math.max(Math.ceil(a/54)*54,Math.ceil(cam/54)*54);p<=Math.min(b,cam+W);p+=54){
   const y=ya+(yb-ya)*(p-a)/(b-a);
   line([[p-cam,y+15],[p-cam+12,y+28]],'#c17356',2);
   if(p%108===0)line([[p-cam,y+55],[p-cam+23,y+49],[p-cam+42,y+53]],'#966056',2);
  }
 }
 for(const [a,b] of pits){
  const l=a-cam,r=b-cam;if(l>W||r<0)continue;const ya=floorAt(a),yb=floorAt(b);
  shape([[l,ya],[l+22,ya+36],[l+24,H],[l,H]],'#754551');shape([[r-22,H],[r-21,yb+34],[r,yb],[r,H]],'#754551');
  const z=l-129;if(z>4&&z<W+44)warning(z,floorAt(a-129),'落とし穴','#ffd084');
  for(let n=0;n<3;n++){const hx=l-13-n*9;line([[hx,ya+4],[hx-6,ya+10]],'#743b52',4)}
 }
 for(const pad of pads){const x=pad.x-cam,y=floorAt(pad.x);if(x>W+60||x<0)continue;
  shape([[x-64,y],[x-11,y-41],[x+9,y-39],[x+15,y+1]],'#fc9b67','#693e53',4);
  line([[x-50,y-7],[x-12,y-35],[x+2,y-35]],'#fff2b6',5);
  warning(x-117,floorAt(pad.x-117)-3,'ジャンプ台','#99dfcc');
 }
 const goal=FINISH-cam,y=floorAt(FINISH);
 if(goal>-170&&goal<W+170){
  line([[goal-88,y],[goal-88,y-235]],'#704e52',9);line([[goal+88,y],[goal+88,y-235]],'#704e52',9);
  rr(goal-97,y-246,194,52,8,'#ffedaa','#593953',5);
  for(let i=0;i<16;i++)for(let j=0;j<2;j++)if((i+j)%2===0)rr(goal-91+11*i,y-241+j*8,11,8,0,'#b34169');
  ctx.font='950 20px system-ui';ctx.textAlign='center';ctx.fillStyle='#652f53';ctx.fillText('GOAL ・ どら焼き屋',goal,y-205);
 }
}
function dora(x,y,i,t){
 if(x<-49||x>W+49)return;
 const flutter=Math.sin(t*17+i)*6;
 shape([[x-16,y+1],[x-35,y-6-flutter],[x-28,y-12-flutter],[x-13,y-5]],'#fff5ce','#6c5961',1.4);
 shape([[x+15,y+2],[x+32,y-8+flutter],[x+22,y-12+flutter],[x+11,y-6]],'#fff5ce','#6c5961',1.4);
 oval(x,y+4,21,11,'#bd6931','#663e40',3);oval(x,y+1,21,9,'#75402d');
 oval(x,y-4,22,11,'#edab54','#663e40',3);oval(x-7,y-8,9,3,'#ffd57d');
}
function spark(x,y,n=9){
 const pool=reduced.matches?4:n;
 for(let i=0;i<pool;i++){const a=i*2.3998;fx.push({x,y,vx:Math.cos(a)*(28+i*10),vy:Math.sin(a)*(36+i*10)-65,s:2.5+i%4,age:0,c:colors[i%colors.length]});}
}
function player(cam,t){
 const px=race.x-cam,py=race.y;
 const p=mode==='home'||mode==='count'?'home':race.phase==='clear'?'win':race.phase==='fall'?'land':race.land>0?'land':!race.grounded?(race.jumps===2?'double':'jump'):'run'+Math.floor(t*19)%4;
 const f=floorAt(race.x);if(f!==null)oval(px,f-2,41,8,py<f-7?'#58465334':'#72474781');
 const im=art[p];
 if(im.complete&&im.naturalWidth){const z=p==='win'?151:126;ctx.drawImage(im,px-z*.49,py-z*.95,z,z)}
 else if(art.home.complete&&art.home.naturalWidth){ctx.drawImage(art.home,px-64,py-121,126,126)}
 if(race.wing>0&&!reduced.matches&&mode==='run'){
  for(let i=0;i<3;i++)line([[px-55-i*12,py-32+i*10],[px-29-i*12,py-36+i*10]],'#fff1c5',4);
 }
 if(mode==='run'&&!reduced.matches&&race.grounded&&Math.floor(t*14)%2===0){
  const tail=px-53;oval(tail,py-7,14,5,'#ffdba5b9');oval(tail-17,py-5,10,4,'#fff1c5af');
 }
}
function draw(t,dt){
 const cam=race.x-baseX;
 ctx.setTransform(1,0,0,1,0,0);
 const groundwash=ctx.createLinearGradient(0,0,0,canvas.height);
 groundwash.addColorStop(0,'#52adcb');groundwash.addColorStop(.51,'#a3d7c4');groundwash.addColorStop(1,'#e6ab7b');ctx.fillStyle=groundwash;ctx.fillRect(0,0,canvas.width,canvas.height);
 const transform=view.dpr*view.scale;ctx.setTransform(transform,0,0,transform,0,view.offset*transform);
 if(view.offset>15){const o=-(view.offset*.88);for(let i=0;i<3;i++)cloud((i+.5)*W/3-mod(cam*.02,100),o+35+(i%2)*83,.61);}
 landscape(cam,t);drawTrack(cam);
 if(mode==='run'&&race.time>.3&&!reduced.matches){
  const trail=mod(t*950,101);
  for(let i=0;i<8;i++){
   const x=mod(i*131+30-trail,W),y=127+i*29;
   line([[x,y],[Math.min(W,x+20+i*2),y-5]],'#fff1d54e',2);
  }
 }
 for(let i=0;i<pickupPositions.length;i++)if(!race.picked[i]){
  const a=foodAt(i,race);dora(a.x-cam,a.y,i,t);
 }
 player(cam,t);
 fx=fx.filter(p=>p.age<.75);
 for(const p of fx){p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=182*dt;ctx.globalAlpha=Math.max(0,1-p.age/.75);star(p.x-cam,p.y,p.s,p.c)}
 ctx.globalAlpha=1;
}
function record(){
 const r={score:score(race),count:race.count,time:race.time,clear:race.phase==='clear'};
 try{const k='mob-dora-race-party-best-tune1',old=JSON.parse(localStorage.getItem(k)||'null');
 if(!old||r.score>old.score||(r.score===old.score&&r.clear&&(!old.clear||r.time<old.time))){localStorage.setItem(k,JSON.stringify(r));return r;}
 return old;}catch{return r;}
}
function updateHud(){
 const pct=Math.floor(100*race.x/FINISH),sig=race.count+'-'+pct;if(sig===hudState)return;hudState=sig;
 $('hauled').textContent='どら焼き '+race.count+' / '+pickupPositions.length;$('remain').textContent=pct+'%';$('meter').style.width=pct+'%';
}
function phase(s){mode=s;root.dataset.mode=s}
function newRace(){
 unlock();race=createRace();hudState='';fx=[];acc=0;toastUntil=0;lastPress=-Infinity;updateHud();
 $('results').hidden=true;$('controls').hidden=false;$('celebrate').hidden=true;
 $('go').disabled=true;$('jump-label').textContent='スタート準備';$('guide').textContent='タップでジャンプ。空中でもう一度！';
 $('counter').hidden=false;$('counter').textContent='3';beginAt=performance.now()+3000;phase('count');tone([[392,0,.115]]);
}
function jump(e){
 if(Number.isFinite(e?.button)&&e.button>0)return;
 if(mode==='home'){newRace();return}
 if(mode!=='run')return;
 const now=performance.now();if(now-lastPress<45)return;lastPress=now;
 if(requestJump(race)){
  tone([[race.jumps===2?624:445,0,.15]]);spark(race.x-12,race.y-4,6);
  feedback($('jump-cue'),race.jumps===2?'double':'jump',motionPref.matches);
 }
}
function finish(now){
 phase('ending');endingAt=now+(race.phase==='clear'?1750:950);
 $('go').disabled=true;$('jump-label').textContent=race.phase==='clear'?'ゴール！':'コースアウト';
 $('celebrate').hidden=false;$('celebrate').textContent=race.phase==='clear'?'ゴール！':'コースアウト';
 if(race.phase==='clear'){tone([[523,0,.16],[659,.11,.16],[784,.22,.16],[1047,.36,.48]]);spark(race.x,race.y-83,37);spark(race.x+81,race.y-106,21)}
 else tone([[285,0,.16],[190,.135,.19]]);
}
function result(){
 const best=record();
 $('result-title').textContent=race.phase==='clear'?'ゴール！':'コースアウト';
 $('score-view').textContent=score(race)+'点';$('food-view').textContent=race.count+' / '+pickupPositions.length;
 $('time-view').textContent=race.time.toFixed(2)+'秒';$('best').textContent='調整後ベスト '+best.score+'点';
 $('celebrate').hidden=true;$('controls').hidden=true;$('results').hidden=false;phase('result');$('retry').focus({preventScroll:true});
}
$('go').addEventListener('pointerdown',e=>{if(mode==='run'&&primaryJumpPointer(e)){e.preventDefault();jump(e)}});
$('go').addEventListener('click',e=>{if(mode==='home')newRace();else if(mode==='run'&&e.detail===0)jump()});
canvas.addEventListener('pointerdown',e=>{if(mode==='run'&&primaryJumpPointer(e)){e.preventDefault();jump(e)}});
let reported=false;
function continueResult(){
 if(!embedded){newRace();return;}
 if(mode!=='result'||reported)return;
 reported=true;$('retry').disabled=true;
 window.parent.postMessage({type:'mob-dorayaki-race-result-v1',round:params.get('round'),points:score(race),count:race.count,elapsed:Math.round(race.time*1000),cleared:race.phase==='clear'},location.origin);
}
$('retry').addEventListener('click',continueResult);
canvas.addEventListener('contextmenu',e=>e.preventDefault());
canvas.addEventListener('dblclick',e=>e.preventDefault());
document.addEventListener('keydown',e=>{
 if(e.code!=='Space'||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target?.matches('a,#sound'))return;
 e.preventDefault();if(mode==='result')continueResult();else jump(e);
});
document.addEventListener('visibilitychange',()=>{
 if(document.hidden&&(mode==='run'||mode==='count')){
  phase('home');race=createRace();hudState='';updateHud();
  $('counter').hidden=true;$('go').disabled=false;$('jump-label').textContent='レースを始める';$('guide').textContent='ゲームを再開するには、もう一度スタート。';
 }
});
function animate(now){
 const dt=Math.min(.05,prior?(now-prior)/1000:0);prior=now;
 if(mode==='count'){
  const remain=Math.ceil((beginAt-now)/1000);
  if(remain<=0){$('counter').textContent='GO！';toastUntil=now+380;phase('run');$('jump-label').textContent='ジャンプ！';$('go').disabled=false;tone([[740,0,.24,.045]])}
  else if($('counter').textContent!==String(remain)){$('counter').textContent=String(remain);tone([[392,0,.115]])}
 }else if(mode==='run'){
  if(toastUntil&&now>=toastUntil){$('counter').hidden=true;toastUntil=0}
  acc+=dt;while(acc>=STEP&&mode==='run'){acc-=STEP;
   const e=tick(race);
   if(e.includes('food')){spark(race.x+6,race.y-44);tone([[980,0,.15,.025]])}
   if(e.includes('buffer-jump')){spark(race.x-12,race.y-4,6);tone([[445,0,.15]]);feedback($('jump-cue'),'buffer',motionPref.matches)}
   if(e.includes('pad')){spark(race.x-18,race.y,13);tone([[365,0,.11],[811,.07,.23,.043]])}
   if(race.phase!=='run')finish(now);
  }
  updateHud();
 }else if(mode==='ending'&&now>=endingAt)result();
 draw(now/1000,dt);requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
