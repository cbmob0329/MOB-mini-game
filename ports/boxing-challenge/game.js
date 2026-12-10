(() => {
 'use strict';
 const E=window.MobMiniBoxing,$=id=>document.getElementById(id),view=document.querySelector('.boxing'),stage=document.querySelector('.stage'),ctx=$('ring').getContext('2d');
 const params=new URLSearchParams(location.search),embedded=window.parent!==window&&params.get('mode')==='collection';
 const TRAINING_CUT_MS=1250;
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 const colors=['#ffe4a1','#f886a0','#8beef2','#fbac64'];
 const reels=[...$('reels').querySelectorAll('b')].map(cell=>{
   const strip=document.createElement('i'),a=document.createElement('em'),b=document.createElement('em');
   a.textContent='0';b.textContent='1';strip.append(a,b);cell.replaceChildren(strip);
   return {cell,strip,a,b};
 });
 const filenames={room:'room-mitts.webp',pad:'mitt-live.svg',ring:'arena-angle.svg',seats:'local-seats.webp',
  denden:'denden-atlas-approved.webp',guard:'denden-defense-atlas.webp',walk:'denden-walk-atlas.webp',winner:'denden-corner.webp',cross:'denden-approved-straight.webp',
  rival:'raptchy-atlas.webp',rGuard:'raptchy-defense-atlas.webp',rWalk:'raptchy-walk-atlas.webp',cut:'skill-straight-approved.webp',victory:'result-win.webp',loss:'result-loss.webp'};
 const images={};
 let sound=params.get('mute')!=='1',audio,gain,seed=0,phase='boot',begin=0,clock=0,delay=0,hiddenAt=null,lastDigit=-1,count=-1,submitted=false;
 let list=[],hitIds=[],hits=new Set(),live=new Map(),points=null,decision,attack=[],lastAttack=-1,displayed=null;
 let ringEnd=0,resultDigits='000',readyActor=null;
 const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
 let celAspect=1,mittDrift=null;
 new ResizeObserver(()=>{
   const r=stage.getBoundingClientRect();if(!r.width||!r.height)return;
   celAspect=(r.width/480)/(r.height/320);
   // Keep each center outside a neighbor's tappable rectangle on short phone stages.
   const safeHalf=clamp(window.innerWidth*.2,66,88)/2+3;
   mittDrift={x:clamp(26-safeHalf/r.width*100,0,15),y:clamp((22-safeHalf/r.height*100)/2,0,6)};
 }).observe(stage);
 function unlock(){
   if(!sound||audio?.state==='running')return;
   try{audio??=new(window.AudioContext||window.webkitAudioContext)();gain??=audio.createGain();gain.gain.value=.32;gain.connect(audio.destination);void audio.resume().catch(()=>{});}catch{}
 }
 function soundUI(){$('audio').textContent=sound?'音あり':'音なし';$('audio').setAttribute('aria-pressed',String(sound));}
 $('audio').onclick=()=>{sound=!sound;soundUI();if(sound)unlock();else audio?.suspend()?.catch(()=>{});};
 soundUI();
 function tone(parts){
   if(!sound||audio?.state!=='running')return;
   for(const [hz,t,len,vol,shape='triangle'] of parts){
     const at=audio.currentTime+t,o=audio.createOscillator(),a=audio.createGain();o.type=shape;
     o.frequency.setValueAtTime(hz,at);a.gain.setValueAtTime(.0001,at);a.gain.exponentialRampToValueAtTime(vol,at+.014);a.gain.exponentialRampToValueAtTime(.0001,at+len);o.connect(a);a.connect(gain);o.start(at);o.stop(at+len+.017);
   }
 }
 const bell=()=>tone([[480,0,.56,.29],[731,0,.38,.12],[1087,.006,.19,.077],[542,.12,.31,.06]]);
 const smack=strong=>tone([[strong?152:268,0,.12,.23,'square'],[strong?85:140,.018,.14,.32],[strong?719:580,.004,.04,.07,'sawtooth']]);
 const click=()=>tone([[555,0,.05,.14],[830,.025,.07,.19]]);
 function flashClass(e,name){e.classList.remove(name);void e.offsetWidth;e.classList.add(name);}
 function cue(text,judge=false){const el=$('fightcue');el.classList.toggle('judgment',judge);el.textContent=text;el.hidden=!text;if(text)flashClass(el,'pop');}
 function set(mark,now=performance.now()){
   phase=mark;begin=now;view.dataset.phase=mark;$('ring').classList.remove('cut');
   $('footer-caption').setAttribute('aria-live',mark==='train'?'off':'polite');
   $('training-cut').hidden=mark!=='training-cut';
   $('slate').hidden=mark!=='ready';$('countdown').hidden=mark!=='count';
   $('names').hidden=!['fight','end'].includes(mark);$('result').hidden=!['slot','result'].includes(mark);$('next').hidden=!['ready','result','error'].includes(mark);
   readyActor?.toggleAttribute('hidden',mark!=='ready'&&mark!=='count');
   if(mark!=='fight'&&mark!=='end')cue('');
   $('progress').innerHTML=['fight','end'].includes(mark)?'02 <span>試合</span>':['slot','result'].includes(mark)?'03 <span>得点発表</span>':'01 <span>ミット</span> / 02 <span>試合</span>';
 }
 function say(s){$('footer-caption').textContent=s;}
 function primary(s){$('next').firstElementChild.textContent=s;$('next').disabled=false;}
 function startReady(){
   set('ready');$('kicker').textContent='01 · TRAINING CAMP';$('headline').textContent='モブデンデン、ボクシングに挑戦';$('desc').textContent='逃げるミットをタップ。高い点数ほど早く消えるよ。';say('ミット練習8秒 → オート試合');primary('ミット練習へ');
 }
 function beginRound(){
   unlock();clearTargets();clock=0;hiddenAt=null;points=null;decision=null;submitted=false;seed=crypto.getRandomValues(new Uint32Array(1))[0];list=E.plan(seed);hitIds=[];hits=new Set();count=-1;lastAttack=-1;lastDigit=-1;
   set('count');say('3・2・1のあと、ミットをタップ！');flashClass($('strip'),'wipe');
 }
 function clearTargets(){for(const el of live.values())el.remove();live.clear();$('targets').replaceChildren();}
 function particle(className,x,y){
   const e=document.createElement('i');e.className=className;e.style.setProperty('--x',x+'%');e.style.setProperty('--y',y+'%');$('particles').append(e);e.addEventListener('animationend',()=>e.remove(),{once:true});setTimeout(()=>e.remove(),1050);return e;
 }
 function burst(x,y,count=9){
   particle('ping',x,y);
   if(motion.matches)return;
   for(let i=0;i<count;i++){
     const e=particle('paper',x,y),angle=(i/count)*Math.PI*2,j=28+(i%4)*13;
     e.style.setProperty('--dx',Math.round(Math.cos(angle)*j)+'px');e.style.setProperty('--dy',Math.round(Math.sin(angle)*j+18)+'px');e.style.setProperty('--spin',((i+3)*83)+'deg');e.style.setProperty('--c',colors[i%4]);
   }
 }
 function onPad(target,e){
   if(e?.type==='pointerdown'&&(e.button!==0||e.isPrimary===false))return;
   if(e?.type==='click'&&e.detail!==0)return;
   if(document.hidden||phase!=='train'||hits.has(target.id))return;
   const elapsed=performance.now()-begin;
   if(!E.isHittable(target,elapsed))return;
   hits.add(target.id);hitIds.push(target.id);
   const pos=E.positions(target,elapsed,mittDrift);live.get(target.id)?.remove();live.delete(target.id);burst(pos.x,pos.y,5);smack(target.value>=7);
 }
 function training(t){
   const tenths=Math.ceil((E.TRAIN_MS-t)/100);
   if(tenths!==clock){clock=tenths;say('ミットをタップ！　残り '+(tenths/10).toFixed(1)+'秒');}
   for(const target of list){
     if(t>=target.until||hits.has(target.id)){live.get(target.id)?.remove();live.delete(target.id);continue;}
     if(t<target.from-E.TELEGRAPH_MS)continue;
     let button=live.get(target.id);
     if(!button){
       button=document.createElement('button');button.type='button';button.className='mitt'+(target.value>=7?' rare':'');
       button.setAttribute('aria-label',target.value+'点のミット');button.style.setProperty('--life',target.life+'ms');
       button.dataset.mitt=String(target.id);
       const text=document.createElement('b');text.textContent=target.value;button.append(text);
       button.addEventListener('pointerdown',e=>{e.preventDefault();onPad(target,e);});
       button.addEventListener('click',e=>onPad(target,e));
       live.set(target.id,button);$('targets').append(button);
     }
     const active=E.isHittable(target,t);
     if(button.disabled===active){button.disabled=!active;button.classList.toggle('telegraph',!active);}
     const pos=E.positions(target,t,mittDrift);button.style.left=pos.x+'%';button.style.top=pos.y+'%';
   }
 }
 const FW=168,FH=180,W=480,H=320;
 function cel(im,i,x,y,scale=.82,wide=FW,tall=FH,sourceColumns=3){
   const sw=wide*scale,sh=tall*scale*Math.min(1,celAspect);ctx.drawImage(im,(i%sourceColumns)*wide,Math.floor(i/sourceColumns)*tall,wide,tall,x-sw/2,y-sh,sw,sh);
 }
 function drawn(i,t,d){
   const side=i===0?1:-1, neutral=240-side*69;
   let x=neutral+side*Math.sin(t/280+i*2.2)*5,y=225+Math.sin(t/330+i)*3,mode='guard',frame=0;
   const e=attack.find(a=>t>=a.t-195&&t<=a.t+275);
   const finishing=d.finish!==null&&t>=d.finish;
   if(finishing&&i!==d.winner){mode='guard';frame=3;x=neutral-side*47*Math.min(1,(t-d.finish)/260);y+=9;}
   else if(finishing&&i===d.winner&&t>d.finish+310){mode=i===0?'winner':'guard';x=neutral+side*28;}
   else if(e){
     const delta=t-e.t;
     if(i===e.side){
       x=neutral+side*(29+20*Math.max(0,1-Math.abs(delta)/200));
       if(e.move==='straight'&&i===0){
         mode='cross';frame=delta<-102?0:delta<-29?1:delta<92?2:3;
       }else if(delta>=-43&&delta<115){
         mode='base';frame=i===0?({jab:1,hook:2,upper:4,straight:6}[e.move]??1):(e.move==='straight'?2:1);
       }else if(delta< -29){mode='walk';frame=Math.max(0,Math.min(3,Math.floor((delta+195)/37)));}
     }else {
       const step=e.impact==='dodge'?12:24;
       const recoil=e.impact==='hit'?46:30;
       x=neutral+side*(step-recoil*clamp(delta/175,0,1)*Math.max(0,1-(delta-90)/245));
       if(e.impact==='dodge'&&delta>=-52){frame=2;}
       else if(e.impact==='guard'&&delta>=-26){frame=0;}
       else if(e.impact==='hit'&&delta>0){mode=i===0?'base':'guard';frame=i===0?5:2;}
     }
   }else if(t>390&&t<d.duration-330){mode='walk';frame=Math.floor(t/76+i)%4;x+=side*Math.sin(t/210)*9;}
   if(t>=d.duration&&d.finish===null){
     if(i===d.winner){mode=i===0?'winner':'base';frame=0;x=neutral+side*10;}
     else {mode='guard';frame=1;x=neutral-side*16;}
   }
   return {x,y,mode,frame};
 }
 function paintFighter(i,k,opacity=1){
   let im=i===0?images[k.mode==='base'?'denden':k.mode]:images[k.mode==='base'?'rival':k.mode==='walk'?'rWalk':'rGuard'];
   if(!im)return;
   ctx.save();ctx.globalAlpha=opacity;
   const down=k.frame===3&&k.mode==='guard',shadowSize=down?42:30;
   ctx.fillStyle='#14274638';ctx.beginPath();ctx.ellipse(k.x,k.y+1,shadowSize+6,8*Math.min(1,celAspect),0,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#13244086';ctx.beginPath();ctx.ellipse(k.x,k.y,shadowSize,5*Math.min(1,celAspect),0,0,Math.PI*2);ctx.fill();
   if(k.mode==='cross')cel(im,k.frame,k.x+12,k.y,0.625,200,208,2);
   else cel(im,k.frame,k.x,k.y,k.mode==='winner'?.8:.79);
   ctx.restore();
 }
 function impactAt(e,k){
   const dir=e.side===0?1:-1;
   return {x:k.x+dir*(e.move==='straight'?55:43),y:k.y-62*Math.min(1,celAspect)};
 }
 function ringFrame(t){
   if(!ctx||!decision)return;
   const d=decision,camera=Math.max(0,1-Math.abs(t-(d.finish??-1500))/255);
   ctx.save();ctx.clearRect(0,0,W,H);ctx.fillStyle='#1b2037';ctx.fillRect(0,0,W,H);
   if(!motion.matches&&camera>0){ctx.translate(W*.5,H*.58);ctx.scale(1+camera*.14,1+camera*.14);ctx.translate(-W*.5,-H*.58);}
   ctx.drawImage(images.ring,0,21,W,H-21);
   ctx.save();ctx.globalAlpha=.75;ctx.drawImage(images.seats,0,29,W,49);ctx.restore();
   const a=drawn(0,t,d),b=drawn(1,t,d),e=attack.find(z=>t>=z.t&&t<z.t+170);
   if(e&&!motion.matches){
     const k=e.side===0?a:b,side=e.side===0?1:-1;
     paintFighter(e.side,{...k,x:k.x-side*30},.15);paintFighter(e.side,{...k,x:k.x-side*17},.26);
   }
   paintFighter(0,a);paintFighter(1,b);
   const mark=e?.impact||'';
   if($('ring').dataset.contact!==mark)$('ring').dataset.contact=mark;
   if(e){const q=(t-e.t)/170,k=e.side===0?a:b,{x,y}=impactAt(e,k);
     ctx.save();ctx.globalAlpha=1-q;ctx.strokeStyle=e.impact==='guard'?'#9af1ff':'#ffce7b';ctx.lineWidth=e.impact==='down'?5:3;
     ctx.beginPath();ctx.arc(x,y,8+q*44,0,Math.PI*2);ctx.stroke();
     if(!motion.matches){ctx.beginPath();for(let n=0;n<10;n++){const a=n*Math.PI/5;ctx.moveTo(x+Math.cos(a)*(14+q*19),y+Math.sin(a)*(14+q*19));ctx.lineTo(x+Math.cos(a)*(18+q*60),y+Math.sin(a)*(18+q*51));}ctx.stroke();}
     ctx.restore();
   }
   if(!motion.matches&&d.key==='swift-ko'&&t>=d.finish-258&&t<d.finish-64){
     ctx.save();ctx.transform(1,0,-.20,1,28,0);const g=ctx.createLinearGradient(0,0,445,190);g.addColorStop(0,'#522247f4');g.addColorStop(1,'#e36587ea');ctx.fillStyle=g;ctx.fillRect(-50,31,560,135);ctx.strokeStyle='#ffd490';ctx.lineWidth=4;ctx.strokeRect(-55,35,570,125);ctx.restore();
     ctx.drawImage(images.cut,65,1,127,145);ctx.fillStyle='#fff2c9';ctx.font='900 30px system-ui';ctx.fillText('右ストレート！',204,91);
   }
   ctx.restore();
 }
 function trainingComplete(now){
   clearTargets();points=E.verify(seed,hitIds);
   set('training-cut',now);say('強くなったでやんすー！ まもなく試合開始');
   tone([[523,0,.14,.16],[659,.09,.15,.18],[784,.17,.2,.20],[1046,.26,.25,.21]]);
 }
 function beginMatch(now){
   decision=E.decision(points);attack=E.exchanges(decision);lastAttack=-1;displayed=null;set('fight',now);
   say('いざ勝負！ ミットの得点は試合後に発表');cue('ファイッ！');flashClass($('strip'),'wipe');bell();burst(50,29,12);ringFrame(0);
 }
 function match(t,now){
   while(lastAttack+1<attack.length&&t>=attack[lastAttack+1].t){
     const e=attack[++lastAttack];
     if(e.impact!=='dodge'){
       smack(e.impact==='down');
       const p=impactAt(e,drawn(e.side,e.t,decision));
       burst(p.x/W*100,p.y/H*100,e.impact==='down'?24:6);
     }
     if(e.impact==='down'){cue('K.O.!!');displayed='ko';$('ring').classList.add('cut');say('ゴング！');bell();}
   }
   if(t>570&&displayed===null){cue('');displayed='fight';}
   ringFrame(t);
   if(t>=decision.duration){
     ringEnd=decision.duration;set('end',now);
     if(!decision.finish){cue('判定',true);bell();}
     else cue('K.O.!!');
     say(decision.title+'！　続いて得点発表');burst(50,45,decision.winner===0?22:8);
   }
 }
 function startSlot(now){
   set('slot',now);lastDigit=-1;resultDigits=String(points).padStart(3,'0');
   $('result').dataset.outcome=decision.winner===0?'win':'loss';
   $('result').style.backgroundImage='url('+ (decision.winner===0?images.victory.src:images.loss.src) +')';
   $('verdict').textContent=decision.title;$('stamp').textContent='OFFICIAL SCORE';$('result-note').textContent='ミット練習の得点を発表！';say('リールが左から止まる…');reels.forEach(({cell})=>cell.classList.remove('lock'));flashClass($('strip'),'wipe');
 }
 function roll(t,now){
   reels.forEach(({cell,strip,a,b},i)=>{
     const lock=950+i*320,stopped=t>=lock,digit=E.slotDigit(resultDigits,t,i);
     const frame=t/(37+i*11)%1,displacement=stopped||motion.matches?0:-frame*50;
     if(a.textContent!==String(digit)){a.textContent=digit;b.textContent=(digit+1)%10;}
     strip.style.transform='translateY('+displacement+'%)';
     if(stopped&&i>lastDigit){cell.classList.add('lock');lastDigit=i;sound&&tone([[420+i*185,0,.14,.24],[750+i*206,.05,.12,.13]]);burst(32+i*15,57,6);}
   });
   if(t>=1810){
     set('result',now);$('stamp').textContent='FINAL SCORE';$('result-note').textContent=points+'点 ／ '+decision.title;
     say('正式スコア：'+points+'点');primary(embedded?'結果へ':'もう一度');$('next').focus({preventScroll:true});burst(50,58,decision.winner===0?28:12);
     tone(decision.winner===0?[[523,0,.17,.24],[659,.13,.17,.24],[784,.24,.2,.25],[1046,.37,.28,.28]]:[[393,0,.18,.22],[329,.17,.18,.25],[261,.34,.25,.28]]);
   }
 }
 $('next').addEventListener('click',()=>{
   if(phase==='error'){location.reload();return;}
   if(phase==='ready'){beginRound();return;}
   if(phase!=='result'||submitted)return;
   if(!embedded){startReady();return;}
   submitted=true;$('next').disabled=true;
   window.parent.postMessage({type:'mob-boxing-challenge-result-v1',round:params.get('round'),seed,hits:hitIds.slice(),points,duration:decision.duration,verdict:decision.key},location.origin);
 });
 function frame(now){
   if(!document.hidden){
     const t=Math.max(0,now-begin);
     if(phase==='count'){
       if(t>=E.LEAD_MS){set('train',now);say('ミットをタップ！');tone([[760,0,.2,.24]]);}
       else {const n=3-Math.floor(t/1000);if(n!==count){count=n;$('count').textContent=n;flashClass($('count'),'pop');tone([[420+80*(3-n),0,.15,.19]]);}}
     }else if(phase==='train'){if(t>=E.TRAIN_MS)trainingComplete(now);else training(t);}
     else if(phase==='training-cut'){if(t>=TRAINING_CUT_MS)beginMatch(now);}
     else if(phase==='fight')match(t,now);
     else if(phase==='end'){ringFrame(ringEnd);if(t>=640)startSlot(now);}
     else if(phase==='slot')roll(t,now);
   }
   requestAnimationFrame(frame);
 }
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){hiddenAt=performance.now();return;}
   if(hiddenAt!==null){begin+=performance.now()-hiddenAt;hiddenAt=null;}
 });
 stage.addEventListener('contextmenu',e=>e.preventDefault());stage.addEventListener('dblclick',e=>e.preventDefault());
 function load(path){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=()=>reject(Error(path));im.src='assets/'+path;});}
 Promise.all(Object.entries(filenames).map(async([name,path])=>{images[name]=await load(path);}))
   .then(()=>{
     if(!ctx)throw Error('canvas');
     readyActor=document.createElement('img');readyActor.src=images.cut.src;readyActor.className='ready-denden';readyActor.alt='';stage.prepend(readyActor);
     startReady();requestAnimationFrame(frame);
   })
   .catch(()=>{set('error');$('slate').hidden=false;$('kicker').textContent='LOAD ERROR';$('headline').textContent='素材が読み込めませんでした';$('desc').textContent='ネットに接続してこのゲームだけ再読み込みできます。';say('ボクシング');primary('再読み込み');});
})();
