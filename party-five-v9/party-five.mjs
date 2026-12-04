/* MOB PARTY owner-authorized five games, pinned v9 df09eee29b70d862d8fa93d752eeb43259f50a59.
 No host DOM, navigation, accounts, storage, networking or excluded game binaries. */
const partyFiveScope={};

(function(root){const defs=[];defs[1]={id:2,title:'チャージジャンプ',category:'ため加減・着地精度',scene:'こもれび峡谷',help:'長押しでためる → 離してジャンプ。',goal:'10秒で5着地。中央の花へ着地で精度点。',risk:'足場はだんだん小さくなる。落下・時間切れで終了。',target:5,seconds:10};root.LabDefs=defs;})(partyFiveScope);

(function(root){
'use strict';
const defs=root.LabDefs||(typeof require==='function'?require('./catalog.js'):[]),games={};
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a)=>Math.atan2(Math.sin(a),Math.cos(a));
function rand(s,a=0,b=1){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return a+s.seed/4294967296*(b-a)}
const int=(s,a,b)=>Math.floor(rand(s,a,b+1)),pick=(s,a)=>a[int(s,0,a.length-1)];
function good(s,n=1){if(root.Lab?.metrics?.eligible(s)===false)return;root.Lab?.metrics?.good(s,n);s.score+=n;s.hits++;s.combo++;if(s.id===2)root.Lab?.markInk(s,s.x,s.target.y);s.message=n>=1?'成功 +'+Math.round(n):'その調子';s.flash=.45}
function bad(s,text='もう一度',cost=1){root.Lab?.metrics?.bad(s,text,cost);s.score=Math.max(0,s.score-cost);s.misses++;s.combo=0;s.message=text;s.flash=.7}
function create(id,seed=12345){if(!games[id])throw Error('Unknown game '+id);let s={id,seed:seed>>>0,t:0,score:0,hits:0,misses:0,combo:0,flash:0,message:'',done:false,won:false,down:null,p:{x:240,y:450},cool:0,round:0};games[id].init(s);return s}
function settle(s){if(s.done)return;if((!s.metrics||s.metrics.engaged)&&s.score+1e-8>=defs[s.id-1].target){s.done=true;s.won=true;s.endReason='clear';s.down=null}}
function step(s,dt){if(s.done)return;const limit=defs[s.id-1].seconds;dt=Math.min(clamp(dt,0,.04),Math.max(0,limit-s.t));s.t=Math.min(limit,s.t+dt);s.cool=Math.max(0,s.cool-dt);s.flash=Math.max(0,s.flash-dt);games[s.id].update?.(s,dt);settle(s);if(!s.done&&s.t>=limit-1e-8){s.t=limit;s.done=true;s.won=false;s.endReason='time';s.down=null}}
function input(s,type,p){if(s.done)return;p={x:clamp(p.x,0,480),y:clamp(p.y,0,600)};if(type==='cancel'){s.down=null;games[s.id].input?.(s,type,p);return}
 if(type==='down'){s.down={...p,t:s.t};s.p=p}if(type==='move'||type==='up')s.p=p;games[s.id].input?.(s,type,p);if(type==='up')s.down=null;settle(s)}
function swipe(s,p){if(!s.down)return null;let dx=p.x-s.down.x,dy=p.y-s.down.y;if(Math.hypot(dx,dy)<24)return null;return Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0)}
function cell(p,x=60,y=150,w=120,n=3){let a=Math.floor((p.x-x)/w),b=Math.floor((p.y-y)/w);return a>=0&&a<n&&b>=0&&b<n?a+b*n:-1}
const api={defs,games,add:(id,g)=>games[id]=g,create,step,input,clamp,dist,angle,rand,int,pick,good,bad,swipe,cell};
root.Lab=api;if(typeof module!=='undefined')module.exports=api;
})(partyFiveScope);


const Lab=partyFiveScope.Lab;

(function(L){'use strict';const {clamp,dist,rand,int,good,bad,swipe}=L;
L.add(2,{
 init(s){s.x=95;s.y=430;s.vx=0;s.vy=0;s.flight=false;s.power=0;s.target={x:270,y:400,w:132}},
 update(s,dt){if(s.down&&s.chargeOwned&&!s.flight)s.power=(s.power+dt*.75)%1.2;if(s.flight){let old=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=560*dt;if(s.vy>0&&old<=s.target.y&&s.y>=s.target.y&&Math.abs(s.x-s.target.x)<s.target.w/2){good(s);s.round++;s.flight=false;s.power=0;s.chargeOwned=false;if(s.round>=5){s.y=s.target.y;s.done=true;s.won=true;s.endReason='clear';s.down=null;return}s.x=95;s.y=430;s.target={x:rand(s,240,375),y:rand(s,335,435),w:[132,110,92,76,60][s.round]}}else if(s.y>570||s.x>490){bad(s,'足場を外した',0);s.flight=false;s.done=true;s.won=false;s.endReason='fall';s.down=null}}},
 input(s,t){if(t==='down'&&!s.flight)s.power=0;if(t==='up'&&!s.flight){s.vx=110+Math.min(1,s.power)*230;s.vy=-270-Math.min(1,s.power)*150;s.flight=true}if(t==='cancel')s.power=0},
 draw(s,g){
  const ledge=(x,y,w,start)=>{g.path(`M${x} ${y+9} Q${x+w*.18} ${y+4} ${x+w*.3} ${y+14} L${x+w*.8} ${y+10} Q${x+w-1} ${y+8} ${x+w-1} ${y+29} L${x+w-12} 600 L${x+9} 600 Z`,'#a96046','#413944',4);
   g.path(`M${x+8} ${y+34} Q${x+w*.4} ${y+22} ${x+w-8} ${y+42} L${x+w-9} ${y+66} Q${x+w*.4} ${y+49} ${x+9} ${y+62} Z`,'#e8a15e');
   g.path(`M${x+9} ${y+93} Q${x+w*.5} ${y+67} ${x+w-10} ${y+93} L${x+w-11} ${y+105} Q${x+w*.4} ${y+89} ${x+10} ${y+111} Z`,'#bd7751');
   g.path(`M${x+12} ${y+126} Q${x+w*.55} ${y+116} ${x+w-13} ${y+135} L${x+w-14} 600 L${x+12} 600 Z`,'#744d50');
   g.path(`M${x} ${y} Q${x+w*.2} ${y-5} ${x+w*.4} ${y} Q${x+w*.7} ${y-6} ${x+w} ${y} L${x+w} ${y+13} Q${x+w-12} ${y+27} ${x+w-23} ${y+14} Q${x+w*.5} ${y+21} ${x+w*.3} ${y+15} Q${x+12} ${y+25} ${x} ${y+13} Z`,'#728c40','#394b32',4);
   
   for(let k=0;k<3;k++){let xx=x+15+k*(w-30)/3;g.line(xx,y+48+k*20,xx+16,y+45+k*20,'#7d5057',2)}
   if(!start){g.line(x+w-21,y-29,x+w-21,y-3,'#5a4c56',3);g.path(`M${x+w-20} ${y-29} L${x+w-1} ${y-24} L${x+w-20} ${y-17} Z`,'#ffda81','#b77c58',1.5)}
  };
  ledge(20,430,150,true);ledge(s.target.x-s.target.w/2,s.target.y,s.target.w,false);
  if(!s.flight){g.ellipse(95,431,24,5,'#304c4f66');}else{g.ellipse(s.x,s.y+4,18,4,'#304c4f33')}
  g.ellipse(s.x,s.y+1,27,5,'#281c2d77');g.hero(s.x,s.y,76);
  g.round(108,511,264,63,18,'#fff0d8f2','#674a60',2);
  g.text(s.flight?'ぴょーん！':'長押し → 離す',240,535,17,'#5c4358');
  g.round(128,546,224,12,6,'#d9c3ad');
  g.round(128,546,224*Math.min(1,s.power),12,6,'#dd9d53');
  
 }
});
})(Lab);

(function(L){
'use strict';
const palettes=[
['#29334d','#8893b5'],['#4a354b','#bd8666'],['#5d9cb8','#d0e6e1'],['#171f3d','#7373ac'],['#352f40','#9d8464'],
['#286879','#69ac9b'],['#99b6c8','#edf3df'],['#242644','#8e7cbd'],['#303747','#777b84'],['#263c54','#6fbab7'],
['#493b59','#c39b86'],['#252d51','#b28bc8'],['#775269','#f4b49c'],['#374f65','#d4b66e'],['#41364c','#c8ac7b'],
['#293952','#8bc6dc'],['#6b91ad','#c5dfdf'],['#3e6978','#c7ba9c'],['#927259','#dbc394'],['#2c3158','#9887d8'],
['#253945','#7da2a4'],['#1f4553','#79bcae'],['#6d6474','#c6bca6'],['#27324d','#99b9cf'],['#284c42','#80a177'],
['#42545c','#c4bd9a'],['#634f46','#ba9972'],['#213e49','#6e9c9e'],['#68554d','#c9aa7d'],['#655c59','#bab28b'],
['#302744','#aa80a9'],['#342e53','#8e8bb8'],['#384856','#9eb3a0'],['#5c465b','#d6b393'],['#243f53','#7eaaa6'],
['#3b4356','#a7a6a0'],['#3c4051','#999fae'],['#523a42','#d69569'],['#263c55','#8cb5cd'],['#584166','#da9cb1'],
['#657477','#e2c5a0'],['#3b5265','#bbad9a'],['#3b665b','#b7d2a0'],['#5e746d','#c4bd9a'],['#376b82','#9dc7c2'],
['#5a6660','#bca882'],['#3d6971','#a3c6a4'],['#3c385d','#a59aba'],['#70785a','#d6c09a'],['#214963','#6ca8b0']
];
function painter(state){
 const ops=[],emit=(op,v)=>ops.push({op,...v});
 const g={
 image(name,x,y,w,h){emit('image',{name,x,y,w,h})},
 light(x,y,r,color){emit('light',{x,y,r,color})},
 box(x,y,w,h,fill,stroke){if(w<0||h<0)return;emit('box',{x,y,w,h,fill,stroke})},
 path(d,fill,stroke,width=2){emit('path',{d,fill,stroke,width})},
 ellipse(x,y,rx,ry,fill,stroke,width=2){emit('ellipse',{x,y,rx,ry,fill,stroke,width})},
 round(x,y,w,h,r,fill,stroke,width=2){if(w<=0||h<=0)return;emit('round',{x,y,w,h,r,fill,stroke,width})},
 gradient(x,y,w,h,top,bottom){emit('gradient',{x,y,w,h,top,bottom})},
 circle(x,y,r,fill){emit('circle',{x,y,r,fill})},
 ring(x,y,r,color,width=3){emit('ring',{x,y,r,color,width})},
 line(x,y,x2,y2,color,width=2){emit('line',{x,y,x2,y2,color,width})},
 poly(points,fill,stroke){emit('poly',{points,fill,stroke})},
 text(text,x,y,size=20,color='#fff3db',align='center'){emit('text',{text:String(text),x,y,size,color,align})},
 hero(x,y,h=70){emit('hero',{x,y,h})},
 bar(x,y,w,h,v,color){g.box(x,y,w,h,'#14243d');g.box(x,y,w*L.clamp(v,0,1),h,color);g.box(x,y,w,h,null,'#ffffff44')},
 button(x,y,w,h,text,active){const pressed=state?.down&&state.p.x>=x&&state.p.x<=x+w&&state.p.y>=y&&state.p.y<=y+h;g.round(x,y+4,w,h,10,'#102037aa');g.round(x,y+(pressed?3:0),w,h,10,active?'#f4d58e':pressed?'#638496':'#42586d',pressed?'#ffe3a0':'#ffffff40',pressed?3:2);g.text(text,x+w/2,y+h/2+8+(pressed?3:0),Math.min(26,h*.34),active?'#263448':'#fff3db')},
 coin(x,y){g.circle(x,y,17,'#ffda7e');g.ring(x,y,11,'#ae754c',2);g.line(x-5,y,x+5,y,'#81573d',3);g.line(x,y-7,x,y+7,'#81573d',3)},
 diamond(x,y,r,c){g.poly([[x,y-r],[x+r,y],[x,y+r],[x-r,y]],c,'#142238')},
 triangle(x,y,r,c){g.poly([[x,y-r],[x+r,y+r],[x-r,y+r]],c,'#142238')}
 };return {g,ops}
}
function canyonArt(s,g){if((L.assets?.ownerCanyon?.complete&&L.assets.ownerCanyon.naturalWidth)||(L.assets?.canyon?.complete&&L.assets.canyon.naturalWidth))return;
 // Authored three-depth canyon illustration. Keep the jump corridor quiet.
 g.gradient(0,0,480,600,'#f5cfb5','#f9e3c5');
 g.circle(372,113,42,'#fff2ce');g.circle(372,113,53,'#fff0cf38');
 const cloud=(x,y,k)=>{g.path(`M${x} ${y} c${-19*k} ${-7*k} ${-16*k} ${-26*k} ${1*k} ${-28*k} c${4*k} ${-26*k} ${43*k} ${-29*k} ${53*k} ${-9*k} c${24*k} ${-5*k} ${40*k} ${7*k} ${38*k} ${24*k} q${25*k} ${4*k} ${27*k} ${19*k} Z`,'#fff1d7a0')};
 cloud(31,154,.8);cloud(285,205,.54);cloud(386,73,.56);
 // Far mesas: erosion-rounded crowns and stratified walls, not mountains.
 g.path('M-40 316 L-28 231 Q-25 215 -10 211 L29 207 Q41 205 45 192 L51 172 Q55 161 71 163 L115 165 Q129 165 135 180 L142 216 Q148 227 164 226 L185 229 Q196 232 197 251 L205 330 Z','#d7b3b4');
 g.path('M153 365 L163 287 Q167 272 182 273 L208 271 Q220 271 224 257 L232 216 Q234 205 251 205 L282 205 Q298 205 300 219 L308 254 Q314 265 331 263 L355 264 Q368 267 371 284 L383 369 Z','#d1a7ad');
 g.path('M330 372 L338 238 Q341 222 357 220 L382 220 Q399 221 401 204 L406 182 Q408 171 422 171 L459 174 Q470 176 474 192 L493 249 L510 370 Z','#d7b3b4');
 g.path('M-9 252 Q72 232 145 252 M174 309 Q250 287 366 310 M349 258 Q409 241 483 257',null,'#ecc5b9',5);
 g.path('M48 190 Q91 181 133 190 M231 233 Q272 223 300 234 M406 200 Q439 190 469 201',null,'#e9c1b9',4);
 g.path('M5 310 C116 279 151 332 240 311 S370 314 480 289 L480 600 L0 600 Z','#c69fac');
 // Midground canyon walls and a far stone arch.
 g.path('M-20 600 L-20 323 Q-5 299 22 304 L53 309 Q65 311 73 300 L88 271 Q95 257 111 263 L149 273 Q165 278 165 294 L169 385 L185 600 Z','#b58b9b');
 g.path('M-10 341 Q56 324 100 343 T169 342 M-8 382 Q82 360 168 384 M-5 441 Q85 419 176 439',null,'#d1a39f',5);
 g.path('M356 600 L360 325 Q363 311 380 314 L401 320 Q415 323 420 308 L430 278 Q435 264 449 270 L489 282 L500 600 Z','#b58b9b');
 g.path('M360 361 Q411 348 487 369 M359 408 Q418 388 491 411 M358 462 Q421 440 491 461',null,'#d1a39f',5);
 g.path('M160 367 Q201 339 244 364 L241 377 Q202 358 170 386 Z','#b88e9c');
 g.path('M168 362 Q204 347 239 363',null,'#deb3ac',3);
 // The river is far below; its meander separates the middle and foreground.
 g.path('M260 379 C217 409 295 435 258 469 C219 501 188 530 189 600 L361 600 C315 554 269 525 290 490 C326 451 265 417 281 379 Z','#a5bcb7');
 g.path('M270 388 C236 414 299 441 274 467 C245 499 223 530 243 574',null,'#e2ddc0',4);
 // Narrow waterfall, curved lip, split streams, and soft base mist.
 g.path('M375 316 Q390 311 405 321 C396 349 404 388 394 425 Q389 443 377 431 C387 392 372 354 375 316 Z','#c4ded0');
 g.path('M381 321 C383 359 390 391 382 429 M396 324 C390 363 397 395 389 421',null,'#edf0d7',3);
 g.ellipse(386,433,30,9,'#dde2cc9e');g.ellipse(374,429,19,8,'#e4e5d2b0');g.ellipse(399,426,16,10,'#e4e5d299');
 // A tiny footbridge anchors the setting without masquerading as a target.
 g.path('M184 445 Q217 460 251 446',null,'#8b7b86',5);
 g.path('M184 432 Q219 450 251 434',null,'#917f89',2);
 for(let i=0;i<7;i++){let x=185+i*11;g.line(x,436+Math.sin(i/6*Math.PI)*10,x,447+Math.sin(i/6*Math.PI)*5,'#8d7b86',2)}
 // Plant silhouettes live on the edges so they never camouflage the landing.
 const shrub=(x,y,k,c)=>{g.path(`M${x-27*k} ${y} q${-10*k} ${-18*k} ${8*k} ${-21*k} q${-4*k} ${-22*k} ${15*k} ${-22*k} q${16*k} ${-3*k} ${20*k} ${17*k} q${22*k} ${-4*k} ${23*k} ${18*k} q${4*k} ${12*k} ${-15*k} ${11*k} Z`,c)};
 shrub(111,279,.5,'#7d9891');shrub(457,285,.65,'#7d9891');shrub(35,316,.4,'#80988f');
 g.path('M0 557 Q39 526 76 556 Q95 542 116 568 L136 600 L0 600 Z','#4e786d');
 g.path('M362 600 Q385 552 419 566 Q447 541 480 553 L480 600 Z','#4e786d');
 shrub(24,568,.9,'#6e966e');shrub(459,570,1.05,'#6e966e');
 const leaf=(x,y,dir)=>{g.path(`M${x} ${y} q${-17*dir} -17 ${-28*dir} -7 q${9*dir} 15 ${28*dir} 7 M${x} ${y} q${17*dir} -21 ${29*dir} -11 q${-5*dir} 17 ${-29*dir} 11`,'#b4ca80');g.path(`M${x} ${y+22} Q${x-5*dir} ${y} ${x+4*dir} ${y-26}`,null,'#395e57',3)};
 leaf(11,541,1);leaf(472,535,-1);
 g.circle(44,552,3,'#f5cd89');g.circle(431,558,3,'#f5cd89');
}

/* Hand-authored, code-native location art. No downloaded imagery, sprites or runtime randomness.
   All scenes preserve a quiet game plane; decorative objects never use collectible gold/cyan. */
function background(s,g){canyonArt(s,g)}
function sceneHUD(s,g){if(s.id!==2){g.round(14,13,269,57,16,'#101d33d9');g.text('T'+String(s.id).padStart(2,'0')+' / '+L.defs[s.id-1].scene,30,38,20,'#ffe3a2','left');g.text(L.defs[s.id-1].category+' ・ 10秒勝負',30,59,12,'#cbd8e5','left');g.hero(445,79,61)}}
// Presentation only. Owned by the confirmed scoring action, never by a tap/attempt.
L.markInk=(s,x,y)=>{
 if(!Number.isFinite(x)||!Number.isFinite(y))return;
 s.inkBeat={at:s.t,x,y,visualAge:0,serial:(s.inkBeat?.serial||0)+1};
};
L.paintInk=(s,g)=>{
const ink=s.inkBeat,age=ink?Math.max(s.t-ink.at,ink.visualAge||0):1;
 if(ink&&age>=0&&age<.29){
  const x=Math.min(451,Math.max(29,ink.x||240)),y=Math.min(542,Math.max(134,ink.y||330)),beat=Math.min(3,Math.floor(age/.29*4));
  const color=({2:'#ffeca6',103:'#93fbdf',109:'#b6e5ff',201:'#ffe89f',702:'#ffd4e5'})[s.id];
  if(color&&(!s.reducedMotion||beat<2)){
   const r=[15,24,31,37][beat];const d=s.id===2?`M${x-r} ${y-5} q${r*.42} -9 ${r*.65} 2 m${r*.7} -2 q${r*.35} -9 ${r*.68} 2`:s.id===103?`M${x-r} ${y-r} l-5 0 l0 12 M${x+r} ${y+r} l5 0 l0 -12`:s.id===109?`M${x-r} ${y-8} l10 -7 l7 8 M${x+r} ${y+9} l-10 7 l-7 -8`:s.id===201?`M${x-r} ${y} l12 -12 l12 12 M${x+r} ${y} l-12 12 l-12 -12`:`M${x-r} ${y-9} l12 -8 l7 0 M${x+r} ${y+9} l-12 8 l-7 0`;
   g.path(d,null,'#242738',beat===1?8:6);g.path(d,null,color,beat===1?5:3);
   if(!s.reducedMotion&&beat===1){g.circle(x-r*.61,y-r*.66,3,color);g.circle(x+r*.62,y+r*.66,2,color);}
  }
 }
};
function frame(s,viewHeight=600){
 const {g,ops}=painter(s),h=Math.max(600,viewHeight),extra=h-600,painted=s.id===2&&((L.assets?.ownerCanyon?.complete&&L.assets.ownerCanyon.naturalWidth)||(L.assets?.canyon?.complete&&L.assets.canyon.naturalWidth));
 if(painted){let drift=s.reducedMotion?0:Math.sin(s.t*.22)*2;g.image('canyon',-4+drift,0,488,h);g.light(240,h*.51,280,'#fae1c825')}
 if(extra&&!painted)ops.push({op:'scaleY',factor:h/600});
 background(s,g);
 if(extra&&!painted)ops.push({op:'scaleY',factor:600/h});
 if(extra)ops.push({op:'offset',y:extra/2});
 L.games[s.id].draw(s,g);
 L.paintInk(s,g);

 if(s.flash>0){g.round(92,87,296,34,17,s.id===2?'#fff3dbe8':'#102238dd');g.text(s.message,240,111,18,s.id===2?'#74576c':s.combo?'#a8efd0':'#ffd0b0')}
 if(extra)ops.push({op:'offset',y:-extra/2});
 sceneHUD(s,g);
 if(s.id===2){
  if(extra){g.path(`M0 ${h-50} Q75 ${h-96} 139 ${h-27} Q231 ${h-65} 309 ${h-4} L0 ${h} Z`,'#648a6e');g.path(`M320 ${h} Q367 ${h-69} 480 ${h-84} L480 ${h} Z`,'#3f6b60');g.path(`M437 ${h-30} q-34 -26 -43 -13 q14 17 43 13 M437 ${h-30} q10 -32 25 -25 q-2 20 -25 25`,'#85a475')}
  g.round(18,18,163,34,17,'#fff3dbe8');g.text('こもれび峡谷',99,41,18,'#74576c');for(let i=0;i<5;i++){g.circle(285+i*36,36,13,i<s.score?'#a5cf75':'#fff3dbb3');if(i<s.score)g.path(`M${279+i*36} 36 l4 5 l8 -10`,null,'#426951',2.5);else g.text(i+1,285+i*36,41,13,'#967985')}
 }
 return ops
}
function paint(ctx,ops,hero){ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,ctx.canvas.width,ctx.canvas.height);ctx.lineCap='round';ctx.lineJoin='round';for(const o of ops){ctx.lineWidth=o.width||2;ctx.fillStyle=o.fill||o.color||'#fff';ctx.strokeStyle=o.stroke||o.color||'#152338';switch(o.op){
 case'scaleY':ctx.scale(1,o.factor);break;
 case'image':{
 const custom=o.name==='canyon'&&L.assets?.ownerCanyon;
 const img=custom?.complete&&custom.naturalWidth?custom:L.assets?.[o.name];
 if(img?.complete&&img.naturalWidth){
   if(img===custom){
     const b=chargeCover(img.naturalWidth,img.naturalHeight,o.w,o.h);
     ctx.drawImage(img,b.sx,b.sy,b.sw,b.sh,o.x,o.y,o.w,o.h);
     // Presentation only: keep the artwork's podium below the real dark-outlined platforms.
     ctx.fillStyle='#1a355825';ctx.fillRect(o.x,o.y,o.w,o.h);
   }else ctx.drawImage(img,o.x,o.y,o.w,o.h);
 }
 break}
 case'light':{let gr=ctx.createRadialGradient(o.x,o.y,0,o.x,o.y,o.r);gr.addColorStop(0,o.color);gr.addColorStop(1,'#00000000');ctx.fillStyle=gr;ctx.fillRect(o.x-o.r,o.y-o.r,o.r*2,o.r*2);break}
 case'offset':ctx.translate(0,o.y);break;
 case'gradient':{let gr=ctx.createLinearGradient(0,o.y,0,o.y+o.h);gr.addColorStop(0,o.top);gr.addColorStop(1,o.bottom);ctx.fillStyle=gr;ctx.fillRect(o.x,o.y,o.w,o.h);break}
 case'path':{const p=new Path2D(o.d);if(o.fill)ctx.fill(p);if(o.stroke)ctx.stroke(p);break}
 case'round':ctx.beginPath();ctx.roundRect(o.x,o.y,o.w,o.h,o.r);if(o.fill)ctx.fill();if(o.stroke)ctx.stroke();break;
 case'ellipse':ctx.beginPath();ctx.ellipse(o.x,o.y,o.rx,o.ry,0,0,Math.PI*2);if(o.fill)ctx.fill();if(o.stroke)ctx.stroke();break;
 case'box':if(o.fill)ctx.fillRect(o.x,o.y,o.w,o.h);if(o.stroke)ctx.strokeRect(o.x,o.y,o.w,o.h);break;
 case'circle':case'ring':ctx.beginPath();ctx.arc(o.x,o.y,o.r,0,Math.PI*2);o.op==='circle'?ctx.fill():ctx.stroke();break;
 case'line':ctx.beginPath();ctx.moveTo(o.x,o.y);ctx.lineTo(o.x2,o.y2);ctx.stroke();break;
 case'poly':ctx.beginPath();o.points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();if(o.fill)ctx.fill();if(o.stroke)ctx.stroke();break;
 case'text':ctx.font=`700 ${o.size}px system-ui,sans-serif`;ctx.textAlign=o.align;ctx.fillText(o.text,o.x,o.y);break;
 case'hero':if(hero?.complete&&hero.naturalWidth){let k=Math.min(o.h*.95/hero.naturalWidth,o.h/hero.naturalHeight);ctx.drawImage(hero,o.x-hero.naturalWidth*k/2,o.y-hero.naturalHeight*k,hero.naturalWidth*k,hero.naturalHeight*k)}break;
 }}}
L.painter=painter;L.frame=frame;L.paint=paint;L.palettes=palettes;
})(typeof Lab==='undefined'?require('./engine.js'):Lab);


/* Strong-1: objective-aware scores. Raw mechanics remain separate. */
(function(L){'use strict';
const C=(x,a=0,b=1)=>Math.max(a,Math.min(b,Number.isFinite(x)?x:0));
const version='strong-1';
function mask(a){return a.reduce((m,v,i)=>m|(v<<i),0)}
const lightDistance=[];
function slideDistance(s){return s.board.reduce((v,n,i)=>v+(n?Math.abs(i%3-(n-1)%3)+Math.abs((i/3|0)-((n-1)/3|0)):0),0)}
function boxDistance(s){let start=[s.px,s.py,s.bx,s.by],key=a=>a.join(','),q=[[start,0]],seen=new Set([key(start)]),wall=(x,y)=>s.walls.some(p=>p[0]===x&&p[1]===y);for(let i=0;i<q.length&&i<5000;i++){let [[x,y,bx,by],n]=q[i];if(bx===s.tx&&by===s.ty)return n;for(let [dx,dy]of [[0,-1],[1,0],[0,1],[-1,0]]){let xx=x+dx,yy=y+dy,bbx=bx,bby=by;if(wall(xx,yy))continue;if(xx===bx&&yy===by){bbx+=dx;bby+=dy;if(wall(bbx,bby))continue}let a=[xx,yy,bbx,bby],k=key(a);if(!seen.has(k)){seen.add(k);q.push([a,n+1])}}}return Infinity}
function pipeLength(s){let at=0,inlet=8,seen=new Set();for(let k=0;k<10;k++){if(seen.has(at)||!(s.board[at]&inlet))break;seen.add(at);let out=s.board[at]^inlet;if(at===8&&out===2)return 10;let x=at%3,y=at/3|0;if(out===1)y--;else if(out===2)x++;else if(out===4)y++;else if(out===8)x--;else break;if(x<0||x>2||y<0||y>2)break;at=x+y*3;inlet=((out<<2)&15)|(out>>2)}return seen.size}
function initMetric(s){let m=s.metrics={gross:0,errors:0,qualitySum:0,qualityCount:0,inputs:0,engaged:false,bestPartial:0,lastEvent:null,events:[],start:{}};
 if(s.id===21)m.start.distance=lightDistance[mask(s.board)];if(s.id===22)m.start.path=pipeLength(s);if(s.id===23)m.start.distance=slideDistance(s);if(s.id===24)m.start.path=L.puzzle.beam(s).length;if(s.id===26)m.start.region=L.puzzle.floodRegion(s.board).size;if(s.id===27)m.start.distance=boxDistance(s);
 if(s.id===9)m.start.distance=Math.hypot(s.x-s.target.x,s.y-s.target.y);if(s.id===19)m.start.distance=Math.hypot(s.x-s.target.x,s.y-s.target.y);return m}
function quality(s,n){switch(s.id){case 21:return C(s.metrics.start.distance/Math.max(1,s.metrics.puzzleMoves),.5,1);case 2:return Math.abs(s.x-s.target.x)<=s.target.w*.24?1:.82;case 3:return Math.abs(s.y-(s.gates.find(a=>a.pass&&a.x<110)?.y??s.y))<25?1:.85;case 7:return 1;case 14:return Math.abs((s.box?.x??s.deck)-s.deck)<25?1:.85;case 17:return n>=5?1:n>=3?.9:.75;case 18:return Math.abs((s.b?.x??s.boat)-s.boat)<30?1:.85;case 31:return n>=1.5?1:.8;case 34:return Math.abs(s.beat-1.2)<.12?1:.85;case 37:return Math.abs(L.angle(s.a-s.target))<.1?1:.85;case 38:return Math.abs(s.beat-.9)<.12&&s.heat>.5&&s.heat<.76?1:.85;case 49:return s.focus>.85?1:.85;default:return 1}}
function good(s,n=1){let m=s.metrics;if(!m)return;m.gross+=n;let q=quality(s,n);m.qualitySum+=q;m.qualityCount++;m.lastEvent={kind:'good',at:s.t,value:n,q};m.events.push(m.lastEvent);if(m.events.length>24)m.events.shift()}
function bad(s,text,cost){let m=s.metrics;if(!m)return;m.errors++;m.lastEvent={kind:'bad',at:s.t,text};m.events.push(m.lastEvent);if(m.events.length>24)m.events.shift()}
function partial(s){let m=s.metrics,g=m.gross;if(g>=L.defs[s.id-1].target)return 0;switch(s.id){
 case 6:return C((5-s.row)/5)*.9;case 9:return C(1-Math.hypot(s.x-s.target.x,s.y-s.target.y)/m.start.distance)*.85;case 10:return C((s.x-45)/400)*.9;case 19:return C(1-Math.hypot(s.x-s.target.x,s.y-s.target.y)/m.start.distance)*.85;
 case 21:return C(1-lightDistance[mask(s.board)]/m.start.distance)*.9;case 22:return C((pipeLength(s)-m.start.path)/Math.max(1,10-m.start.path))*.9;case 23:return C(1-slideDistance(s)/m.start.distance)*.9;case 24:return C((L.puzzle.beam(s).length-m.start.path)/Math.max(1,s.mirrors.length+2-m.start.path))*.85;
 case 25:{let i=s.solutionPath.indexOf(s.at);return i>=0?i/(s.solutionPath.length-1)*.9:0}case 26:return C((L.puzzle.floodRegion(s.board).size-m.start.region)/(16-m.start.region))*.9;case 27:{let key=[s.px,s.py,s.bx,s.by].join(',');if(m.boxKey!==key){m.boxKey=key;m.boxDistance=boxDistance(s)}let d=m.boxDistance;return Number.isFinite(d)?C(1-d/m.start.distance)*.9:0}case 28:return s.paths.filter((p,i)=>p.at(-1)===s.ends[i][1]).length/3*.9;case 32:return s.phase==='input'?s.enter/s.seq.length*.8:0;case 41:return s.pans.reduce((n,p)=>n+(p.phase===2?.5+.45*C(p.heat/.65):p.phase===1?.4*C(p.heat/.65):0),0);case 43:return s.plants.reduce((n,p)=>n+(p.tended?C(p.grow)*.8:0),0);case 47:return s.phase==='reel'?C(s.progress)*.9:0;default:return 0}}
function progress(s){let m=s.metrics;if(!m||!m.engaged)return 0;let target=L.defs[s.id-1].target;let raw=m.gross;if(s.id===36)raw=Math.max(0,s.score-(m.passiveScore||0));if(s.id===39)raw=s.score;m.bestPartial=Math.max(m.bestPartial,C((raw+partial(s))/target));return s.won?1:m.bestPartial}
function results(s){if(s.finalResult)return s.finalResult;let m=s.metrics,p=progress(s),q=m?.qualityCount?m.qualitySum/m.qualityCount:1;if(s.id===39&&m?.qualityTime)q=m.qualityArea/m.qualityTime;let e=m?.engaged?m.errors:0;let points=p>0?Math.round(C(100*p*(.9+.1*q)-5*Math.min(e,4),0,100)):0;let r={points,progress:p,quality:q,mistakes:e,achieved:m?.engaged?(s.id===36||s.id===39?s.score:m.gross):0,target:L.defs[s.id-1].target,reason:s.endReason||'running',scoringVersion:version};if(s.done){s.finalResult=Object.freeze(r);return s.finalResult}return r}
function eligible(s){if(!s.metrics?.engaged)return false;if(s.id===13)return !!s.paddleReturned;if([3,4,7].includes(s.id))return !!s.down||s.t-(s.metrics?.lastControl??-99)<(s.id===4?.8:.3);if(s.id===12)return !!s.controlled;return true}
L.metrics={good,bad,eligible};L.results=results;L.scoringVersion=version;
const units=['コイン','着地','リング','鉱石','安全な分岐','渡河','ゲート','星','配達','橋の踏破','ゴール','バンパー評価','レンガ','荷積み','ピン','反射ターゲット','ハウス得点','船への着地','チェックポイント','宝石','全消灯','通水','整列','光の接続','迷路','全色統一','荷運び','全3組の接続','計量','安全マス','演奏評価','シーケンス','信号','バトン','暗号','走行目標','解錠','鍛打','受信時間','キャッチ','提供','仕分け','開花','安全通過','入港','防衛','釣果','ガード','写真','調査面積'];
L.resultLabel=function(s,r=results(s)){let n=r.achieved,a=Number.isInteger(n)?n:n.toFixed(1);if(r.target===1&&!s.won&&r.progress>0)return units[s.id-1]+' '+Math.round(r.progress*100)+'%';if(s.id===36)return units[35]+' '+Math.round(r.progress*100)+'%';return units[s.id-1]+' '+a+' / '+r.target};

const create=L.create,step=L.step,input=L.input;
L.create=function(id,seed){let s=create(id,seed);initMetric(s);return s};
L.step=function(s,dt){if(s.done){results(s);return}step(s,dt);if(s.id===36&&!s.metrics.engaged)s.metrics.passiveScore=s.score;if(s.id===39&&s.metrics.engaged&&s.quality>.65){s.metrics.qualityTime=(s.metrics.qualityTime||0)+dt;s.metrics.qualityArea=(s.metrics.qualityArea||0)+s.quality*dt}progress(s);if(s.done)results(s)};
L.input=function(s,t,p){if(s.done)return;if(t==='down'){s.metrics.inputs++;s.metrics.engaged=true;if(s.id===21&&L.cell(p,60,140)>=0)s.metrics.puzzleMoves=(s.metrics.puzzleMoves||0)+1}if(t==='down'||t==='move'&&s.down)s.metrics.lastControl=s.t;input(s,t,p);progress(s);if(s.done)results(s)};
// Input releases cannot launch unless a current, uncancelled charge owns them.
const jump=L.games[2].input;L.games[2].input=function(s,t,p){if(t==='down')s.chargeOwned=!s.flight;if(t==='cancel'){s.chargeOwned=false;s.power=0;return}if(t==='up'){if(!s.chargeOwned||!s.down)return;s.chargeOwned=false}jump(s,t,p)};
})(Lab);
/* MINI50 object-art / feedback extension v1.0.0
 * Install once AFTER the renderer and mechanics/scoring patches, BEFORE the UI IIFE.
 * No assets, DOM, clocks, random calls, physics changes, or extra input listeners.
 * Draws through the existing Lab painter, inside its responsive gameplay offset.
 */
(function (L) {
  'use strict';
  if (!L || !L.frame || !L.games) throw new Error('Mini50 art requires the Lab renderer');
  if (L.artExtension) return;
  const V = 'mini50-object-art-1', TAU = Math.PI * 2;
  const memory = new WeakMap(), clamp = (v,a,b)=>Math.max(a,Math.min(b,v));
  const color = ['#ffd47e','#9ae7d5','#f7b1bd','#bcb2f1'];
  const safe = n => Number.isFinite(n) ? n : 0;
  function meta(s) {
    let m=memory.get(s);
    if(!m){m={events:[],trail:[],lastTrail:-1,lastInput:null,signal:0};memory.set(s,m)}
    return m;
  }
  function point(s) {
    switch(s.id){
      case 1:return {x:100+s.lane*140,y:500-s.jump*80};
      case 2:return {x:s.x,y:s.y};case 3:return {x:110,y:s.y};
      case 5:{let u=s.progress/s.next;return{x:240+(s.choice?130:-130)*u,y:515-280*u}}
      case 6:return {x:s.x,y:160+(s.row-1)*75};case 7:return{x:s.x,y:478};
      case 8:return{x:240+155*Math.cos(s.a),y:325+155*Math.sin(s.a)};
      case 10:return{x:s.x,y:390};case 11:return s.ball||{x:115,y:455};
      case 12:case 13:return s.b;case 14:return s.box||{x:s.deck,y:440};
      case 15:return s.ball||{x:240,y:510};case 16:return s.b||{x:240,y:500};
      case 17:return s.stone||{x:240,y:510};case 18:return s.b||{x:s.boat,y:470};
      case 20:return{x:110,y:s.y};case 25:return{x:96+s.at%5*72,y:176+Math.floor(s.at/5)*72};
      case 27:return{x:90+s.bx*60,y:170+s.by*60};case 44:return{x:240,y:310};
      case 47:return{x:340,y:360};case 48:return{x:240+76*Math.cos(s.a),y:330+76*Math.sin(s.a)};
      case 49:return{x:s.x,y:s.y};
      default:return Number.isFinite(s.x)&&Number.isFinite(s.y)?{x:s.x,y:s.y}:s.p||{x:240,y:330};
    }
  }
  const tracks = new Set([1,3,4,7,8,11,12,13,15,16,17,18,19,20,25,49]);
  function snapshot(s) {
    const p=point(s);
    return {hits:s.hits,misses:s.misses,round:s.round,p:{x:safe(p?.x),y:safe(p?.y)},
      quality:s.quality,phase:s.phase,enter:s.enter,signal:s.signal,gear:s.gear,gravity:s.gravity,
      flight:s.flight,board:[21,23,26].includes(s.id)?s.board?.slice():null,
      pins:s.id===15?s.pins.map(p=>({...p})):null,
      bricks:s.id===13?s.bricks.filter(b=>b.on).map(b=>({x:b.x,y:b.y})):null,
      selected:s.id===42?s.items.find(a=>a.id===s.drag):null,
      goal:s.id===2?{...s.target}:null,pan:s.id===41?s.pans.map(p=>({...p})):null};
  }
  function add(s,type,p,extra={}){
    const m=meta(s);m.events.push({type,t:s.t,x:clamp(safe(p?.x),18,462),y:clamp(safe(p?.y),125,535),...extra});
    if(m.events.length>14)m.events.splice(0,m.events.length-14);
  }
  function observe(s,b,type,p) {
    const m=meta(s);m.events=m.events.filter(e=>s.t-e.t<.75);
    let at=b.p;
    if(s.id===2&&b.goal&&s.hits>b.hits)at={x:clamp(b.p.x,b.goal.x-b.goal.w/2,b.goal.x+b.goal.w/2),y:b.goal.y};
    if(s.id===11&&s.hits>b.hits)at={x:s.hoop,y:230};
    if(s.id===14)at={x:s.deck,y:445};
    if(s.id===18)at={x:s.boat,y:470};
    if(s.id===42&&b.selected)at={x:90+b.selected.kind*150,y:490};
    if(s.id===31&&p)at={x:75+clamp(Math.floor((p.x-20)/110),0,3)*110,y:475};
    if(s.id===38)at={x:240,y:215};
    if(s.hits>b.hits)add(s,'good',at,{amount:s.hits-b.hits});
    if(s.misses>b.misses)add(s,'bad',at);
    if(s.id===15&&b.pins)for(let i=0;i<b.pins.length;i++)if(b.pins[i].on&&!s.pins[i]?.on)add(s,'pin',b.pins[i]);
    if(s.id===13&&b.bricks){for(const q of b.bricks)if(!s.bricks.some(r=>r.on&&r.x===q.x&&r.y===q.y))add(s,'brick',{x:q.x+30,y:q.y+14})}
    if(s.id===21&&type==='down'&&p){let i=L.cell(p,60,140);if(i>=0)add(s,'cross',{x:120+i%3*120,y:200+Math.floor(i/3)*120},{cell:i})}
    if(s.id===23&&b.board&&b.board.some((v,i)=>v!==s.board[i])){let z=b.board.indexOf(0);add(s,'tile',{x:120+z%3*120,y:200+Math.floor(z/3)*120})}
    if(s.id===26&&b.board&&b.board.some((v,i)=>v!==s.board[i]))for(let i=0;i<16;i++)if(b.board[i]!==s.board[i])add(s,'leaf',{x:105+i%4*90,y:185+Math.floor(i/4)*90});
    if(s.id===32&&s.enter>b.enter&&p)add(s,'note',p);
    if(s.id===39&&b.quality<=.65&&s.quality>.65)add(s,'lock',{x:425,y:450});
    if(s.id===20&&s.gravity!==b.gravity)add(s,'flip',{x:110,y:s.y},{dir:s.gravity});
    if(s.id===36&&s.gear>b.gear)add(s,'gear',{x:240,y:200});
    if(s.id===41&&b.pan)for(let i=0;i<3;i++)if(b.pan[i].phase===1&&s.pans[i].phase===2)add(s,'flipcake',{x:90+i*150,y:330});
    if(type==='down'&&p)m.lastInput={...p,t:s.t};
    if(type==='cancel')m.lastInput=null;
    if(tracks.has(s.id)&&s.t-m.lastTrail>=.045){const a=point(s);if(a&&Number.isFinite(a.x)&&Number.isFinite(a.y))m.trail.push({x:a.x,y:a.y,t:s.t});m.trail=m.trail.filter(a=>s.t-a.t<.32).slice(-8);m.lastTrail=s.t}
  }
  const oldStep=L.step, oldInput=L.input;
  L.step=function(s,dt){const b=snapshot(s),out=oldStep.apply(this,arguments);observe(s,b);return out};
  L.input=function(s,type,p){const b=snapshot(s),out=oldInput.apply(this,arguments);observe(s,b,type,p);return out};
  function star(g,x,y,r,c,turn=0){const a=[];for(let i=0;i<10;i++){let t=turn+i*Math.PI/5-Math.PI/2,k=i%2?r*.45:r;a.push([x+Math.cos(t)*k,y+Math.sin(t)*k])}g.poly(a,c)}
  function glint(g,x,y,r=5,c='#fff3cf'){g.path(`M${x-r} ${y} h${r*2} M${x} ${y-r} v${r*2}`,null,c,1.5)}
  function chevron(g,x,y,d,c='#fff3cf',r=5){let a=[[x-r,y-r],[x,y],[x-r,y+r]];if(d<0)a=[[x+r,y-r],[x,y],[x+r,y+r]];g.path(`M${a[0]} L${a[1]} L${a[2]}`,null,c,2)}
  function facet(g,x,y,r,c='#e7ffff'){g.path(`M${x} ${y-r+3} L${x-r*.4} ${y} L${x} ${y+r-3} M${x-r+3} ${y} H${x+r-3}`,null,c,1.5)}
  function screws(g,x,y,w,h,c='#e9d5ab'){for(const [a,b] of [[x+6,y+6],[x+w-6,y+6],[x+6,y+h-6],[x+w-6,y+h-6]]){g.circle(a,b,2.2,c);g.line(a-1,b,a+1,b,'#405061',1)}}
  function crate(g,x,y,w,h){g.path(`M${x+5} ${y+5} H${x+w-5} V${y+h-5} H${x+5} Z M${x+7} ${y+h-7} L${x+w-7} ${y+7}`,null,'#784e3c',2.5);g.path(`M${x+8} ${y+8} L${x+w-8} ${y+8}`,null,'#ffe1a4',2);screws(g,x,y,w,h)}
  function rivet(g,x,y){g.circle(x,y,4,'#d2c7b4');g.circle(x-1,y-1,1.4,'#fff5dc')}
  function ball(g,x,y,r,c='#ffffffbb'){g.ellipse(x-r*.28,y-r*.32,r*.29,r*.16,c)}
  function mail(g,x,y,w=27,c='#fff0cb'){g.round(x-w/2,y-9,w,18,3,c,'#665c5b',1.5);g.path(`M${x-w/2+2} ${y-7} L${x} ${y+1} L${x+w/2-2} ${y-7}`,null,'#9c7d63',1.5)}
  function leaf(g,x,y,c='#bde4a0',k=1){g.path(`M${x} ${y} q${-14*k} ${-14*k} ${-20*k} ${-5*k} q${4*k} ${13*k} ${20*k} ${5*k} q${8*k} ${-16*k} ${20*k} ${-11*k} q${0} ${13*k} ${-20*k} ${11*k}`,c);g.line(x-11*k,y-5*k,x+11*k,y-8*k,'#537e60',1.5)}
  function marks(g,x,y,w,h,c){g.path(`M${x} ${y+8} V${y} H${x+8} M${x+w-8} ${y} H${x+w} V${y+8} M${x+w} ${y+h-8} V${y+h} H${x+w-8} M${x+8} ${y+h} H${x} V${y+h-8}`,null,c,2.5)}
  function before(s,g){
    const m=meta(s);if(s.reducedMotion||!tracks.has(s.id))return;
    const t=m.trail;if(t.length<2)return;
    for(let i=1;i<t.length;i++){
      let a=t[i-1],b=t[i];if(Math.hypot(a.x-b.x,a.y-b.y)>70)continue;
      const alpha=Math.round(18+35*i/t.length).toString(16).padStart(2,'0');
      g.line(a.x,a.y,b.x,b.y,(s.id===7?'#6d92a8':s.id===19?'#fff0c1':'#f6edd0')+alpha,s.id===7?3:2);
    }
  }
  const detail={
    2(s,g){let t=s.target;g.path(`M${t.x-t.w/2+6} ${t.y-1} Q${t.x} ${t.y-5} ${t.x+t.w/2-7} ${t.y-1}`,null,'#cee08a',2);for(let i=0;i<3;i++){let x=t.x-t.w/2+8+i*(t.w-18)/3;g.path(`M${x} ${t.y+21} l-2 9 l6 -4`,null,'#e3b67a',1.6)}if(s.down&&!s.flight){let u=clamp(s.power,0,1);g.ellipse(95,432,26+u*5,4,'#3c4b3c55');g.path(`M75 436 l-5 ${4+u*4} M115 436 l5 ${4+u*4}`,null,'#d7bd8c',2)}},
  };
  // Additional scene-specific perimeter set dressing. Existing backgrounds are never removed.
  // These muted props stay outside puzzle boards and under gameplay objects, never implying a target.
  function environment(s,g){
    const muted='#52616b', pale='#b4b4a1', wood='#88735e';
    switch(s.id){
      case 2:g.path('M3 477 q13 -9 20 0 q-3 -14 12 -20 q4 16 -12 20 M19 479 v24',null,'#46685d',3);g.path('M457 527 q-18 -10 -16 -25 q17 1 16 25 q7 -16 18 -12 q-2 13 -18 12 Z','#708c63');break;
    }
  }
  function feedback(s,g){
    const m=meta(s);
    for(const e of m.events){
      const age=s.t-e.t;if(age<0||age>.72)continue;
      const u=s.reducedMotion?0.25:clamp(age/.72,0,1),a=Math.round((1-clamp(age/.72,0,1))*.85*255).toString(16).padStart(2,'0');
      const ink=(c)=>c+a,x=e.x,y=e.y;
      if(e.type==='bad'){
        const c=ink('#f5b6a7');g.path(`M${x-22} ${y-17} l-7 -7 M${x+22} ${y-17} l7 -7 M${x-24} ${y+12} l-8 4 M${x+24} ${y+12} l8 4`,null,c,2.5);
        g.path(`M${x-8} ${y-7} l16 14 M${x+8} ${y-7} l-16 14`,null,c,3);continue;
      }
      if(e.type==='cross'){
        const i=e.cell;for(const j of [i,i%3?i-1:-1,i%3<2?i+1:-1,i-3,i+3])if(j>=0&&j<9){let xx=65+j%3*120,yy=145+Math.floor(j/3)*120;marks(g,xx+3,yy+3,104,104,ink('#fff3bb'))}continue;
      }
      if(e.type==='tile'){marks(g,x-50,y-50,100,100,ink('#fff2cb'));continue}
      if(e.type==='pin'){let d=(x<240?-1:1)*(8+u*21);g.line(x+d,y-7-u*4,x+d+u*12,y+13-u*4,ink('#f7e8d3'),7);continue}
      if(e.type==='brick'){for(let k=0;k<4;k++){let xx=x+(k-1.5)*(8+u*12),yy=y+u*23+Math.abs(k-1.5)*4;g.round(xx,yy,5,4,1,ink('#ffd8a2'))}continue}
      if(e.type==='leaf'){leaf(g,x,y-u*11,ink('#ecf4be'),.4);continue}
      if(e.type==='note'){g.path(`M${x+12} ${y-8-u*15} v-18 l9 3`,null,ink('#fff3c1'),3);g.ellipse(x+8,y-7-u*15,6,4,ink('#fff3c1'));continue}
      if(e.type==='flip'){g.path(`M${x-30} ${y-16} q-15 19 3 34 M${x-35} ${y+10} l8 9 l3 -11`,null,ink('#d5c6ff'),2.5);continue}
      if(e.type==='flipcake'){g.ellipse(x,y-12-Math.sin(u*Math.PI)*24,25,7+Math.abs(Math.cos(u*Math.PI))*8,ink('#f7d493'));continue}
      if(e.type==='lock'||e.type==='gear'){marks(g,x-25,y-19,50,38,ink('#d8f2b9'));continue}
      // Success feedback follows the material of each scene, rather than a full-screen flash.
      if([6,18,22,45,47,50].includes(s.id)){
        g.ellipse(x,y+7,17+u*29,5+u*8,null,ink('#d9f1dd'),2);for(let k=0;k<3;k++)g.circle(x+(k-1)*(12+u*12),y-8-Math.sin(u*Math.PI)*(12+k*5),3,ink('#c2efdf'));
      }else if([26,43].includes(s.id)){
        for(let k=0;k<3;k++)leaf(g,x+(k-1)*(12+u*14),y-8-u*(18+k*5),ink('#dff0af'),.35);
      }else if([31,32,34,38].includes(s.id)){
        for(let k=0;k<3;k++){let xx=x+(k-1)*(14+u*12),yy=y-10-u*(18+k*6);if(s.id===38)glint(g,xx,yy,4,ink('#ffe2ad'));else{g.line(xx,yy,xx,yy-11,ink('#fff1bd'),2);g.ellipse(xx-3,yy,4,3,ink('#fff1bd'))}}
      }else if([2,5,7,14,15,17,19,27,30].includes(s.id)){
        for(let k=0;k<5;k++){let xx=x+(k-2)*(9+u*9),yy=y+6-Math.sin(u*Math.PI)*(4+k%2*7);g.ellipse(xx,yy,3+u*4,2+u*2,ink('#ebd8b0'))}glint(g,x,y-16-u*15,6,ink('#fff1c5'));
      }else if(s.id===49){marks(g,x-37,y-37,74,74,ink('#eff9d1'));g.path(`M${x-10} ${y+32} l8 7 l15 -17`,null,ink('#e6f4c4'),3)}
      else{for(let k=0;k<4;k++){let a=k*Math.PI/2+.45,r=21+u*25;glint(g,x+Math.cos(a)*r,y+Math.sin(a)*r,4-u,ink('#fff2c4'))}}
    }
  }
  const originalDraw={};
  for(const id of [2]){
    const game=L.games[id];if(!game||typeof game.draw!=='function')throw new Error('Missing game draw '+id);
    originalDraw[id]=game.draw;
    game.draw=function(s,g){environment(s,g);before(s,g);originalDraw[id].call(this,s,g);detail[id](s,g);feedback(s,g)};
  }
  L.artExtension=Object.freeze({version:V,gameCount:1,mode:'existing-painter',externalAssets:0});
})(typeof Lab==='undefined'?globalThis.Lab:Lab);


/* Only the two requested revised games accompany the untouched original. */
Lab.newDefs=[{id:103,title:'時計塔の五連歯車',category:'タイミング',scene:'時をつなぐ歯車工房',target:100,seconds:10}];


/* v5: retain the original canyon, jump motion and 10s/5-landing rule;
   separate completing a jump from landing precisely. */
(function(L){'use strict';const game=L.games[2],init=game.init;const widths=[122,104,88,74,62];
game.init=function(s){init(s);s.landings=[];s.precisionTotal=0;s.target.w=widths[0];s.target.x=265;s.target.y=395;};
game.update=function(s,dt){
 if(s.down&&s.chargeOwned&&!s.flight)s.power=(s.power+dt*.75)%1.2;
 if(!s.flight)return;
 let ox=s.x,oy=s.y;s.x+=s.vx*dt;s.y+=s.vy*dt;s.vy+=560*dt;
 if(s.vy>0&&oy<=s.target.y&&s.y>=s.target.y){let ratio=(s.target.y-oy)/Math.max(.00001,s.y-oy),lx=ox+(s.x-ox)*ratio,err=Math.abs(lx-s.target.x),r=s.target.w/2;
 if(err<r){let perfect=5,q=L.clamp(1-Math.pow(Math.max(0,err-perfect)/(r-perfect),.6),0,1);s.landings.push({x:lx,target:s.target.x,error:err,width:s.target.w,quality:q,t:s.t});s.precisionTotal+=q;L.good(s);s.round++;s.flash=.65;s.message=q===1?'ど真ん中！':q>.6?'いい着地！':'ふちに着地！';s.flight=false;s.power=0;s.chargeOwned=false;
 if(s.round>=5){s.x=lx;s.y=s.target.y;s.done=true;s.won=true;s.endReason='clear';s.down=null;return}
 s.x=95;s.y=430;const patterns=[[290,370],[355,420],[265,345],[365,390],[315,340],[250,420]];let p=patterns[L.int(s,0,patterns.length-1)];s.target={x:p[0],y:p[1],w:widths[s.round]};return;}
 }
 if(s.y>570||s.x>490){L.bad(s,'足場を外した',0);s.flight=false;s.done=true;s.won=false;s.endReason='fall';s.down=null}
};
const draw=game.draw;game.draw=function(s,g){draw(s,g);let x=s.target.x,y=s.target.y;for(let i=0;i<5;i++){let a=i*Math.PI*2/5;g.circle(x+Math.cos(a)*3.6,y-8+Math.sin(a)*3.6,2.5,'#ffcf69')}g.circle(x,y-8,2,'#986740');g.text('5着地70点 ＋ 中心への精度30点',240,497,13,'#fff1cd');};
L.chargeResults=function(s){let n=s.landings?.length||0,precision=s.precisionTotal||0,points=Math.round(n*14+precision*6);if(n<5||s.landings.some(q=>q.quality<1-1e-8))points=Math.min(99,points);return{points,achieved:n,target:5,progress:n/5,reason:s.endReason||'running',precisionPoints:precision*6,landingPoints:n*14}};
L.chargeResultLabel=s=>{let r=L.chargeResults(s);return r.achieved+' / 5着地・'+r.points+'点\n着地 '+r.landingPoints+'/70　中心精度 '+Math.round(r.precisionPoints)+'/30\n'+(r.points===100?'すべて中心！':s.endReason==='fall'?'落下。足場の中央の花へ、ため方を変えよう。':'花の中心に着地するほど高得点。')};
})(Lab);


/* Foundation V3: original charge untouched, five accurate gears, one sky-high pancake. */
(function(L){'use strict';const C=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2;
function def(id,meta,game){Object.assign(L.newDefs.find(d=>d.id===id),meta);L.games[id]=game}
function say(s,m){s.message=m;s.flash=.6}
function hud(g,a,b){g.round(22,513,436,67,17,'#102c40ed','#d9e9d055',1);g.text(a,240,539,17,'#fff1ce');g.text(b,240,562,13,'#c2ddd8')}
def(103,{title:'時計塔の五連歯車',help:'振り子が中央に来たらタップ。10秒で5回！',goal:'5回成功。正確さ70点＋速さ30点。',risk:'金の中心は高精度。外れタップは−2点。'}, {
 init(s){Object.assign(s,{at:0,phase:-1.15,lock:0,quality:0,precisionPoints:0,timePoints:0,errors:0,marks:[],gearPulse:0})},
 update(s,dt){s.lock=Math.max(0,s.lock-dt);s.gearPulse=Math.max(0,s.gearPulse-dt);s.phase+=dt*TAU/(1.65-s.at*.08);if(!s.done)s.summary='正確さ '+Math.round(s.precisionPoints)+'/70　速さは5回成功で加点'},
 input(s,type){if(type!=='down'||s.lock||s.at>=5)return;let error=Math.abs(Math.sin(s.phase));s.lock=.2;if(error<=.42){let q=C(1-Math.max(0,error-.075)/.345,0,1);s.quality+=q;s.at++;s.marks.push(q);L.markInk(s,240+Math.sin(Math.sin(s.phase)*.75)*175,175+Math.cos(Math.sin(s.phase)*.75)*175);s.gearPulse=.3;s.precisionPoints=14*s.quality;s.score=Math.max(0,s.precisionPoints-s.errors*2);say(s,q>.99?'PERFECT！ '+s.at+' / 5':'かみ合った！ '+s.at+' / 5');if(s.at===5){s.timePoints=30*C((10-s.t)/6.65,0,1);s.score=C(s.precisionPoints+s.timePoints-s.errors*2,0,100);if(s.marks.some(q=>q<1-1e-8)||s.timePoints<30||s.errors)s.score=Math.min(99,s.score);s.done=true;s.won=true;s.endReason='clear';s.down=null;s.summary='正確さ '+Math.round(s.precisionPoints)+' / 70　速さ '+Math.round(s.timePoints)+' / 30'+(s.errors?'　外れ −'+s.errors*2:'')}}else{s.errors++;s.score=Math.max(0,s.precisionPoints-s.errors*2);say(s,'中央の緑を狙おう −2')}} ,
 draw(s,g){let a=Math.sin(s.phase)*.75,x=240+Math.sin(a)*175,y=175+Math.cos(a)*175;g.round(193,286,94,105,18,'#9dd7a83a');g.round(232,290,16,98,11,'#ffe6a660');g.line(240,175,x,y,'#75503e',10);g.line(238,175,x-2,y,'#e5be77',4);g.circle(240,175,17,'#d6ad67');g.ring(x,y,34,'#8e5f3c',12);g.ring(x,y,29,'#f1cf8a',7);g.circle(x,y,18,'#b88449');g.circle(x-6,y-7,6,'#f9df9e');for(let i=0;i<5;i++){let xx=110+i*65,yy=448;for(let k=0;k<8;k++){let t=k*Math.PI/4+(i<s.at?s.t*.65:0);g.line(xx+Math.cos(t)*15,yy+Math.sin(t)*15,xx+Math.cos(t)*25,yy+Math.sin(t)*25,i<s.at?'#f2cb85':'#677b82',6)}g.ring(xx,yy,16,i<s.at?'#e9bd70':'#839394',7);if(i<s.at)g.text(s.marks[i]>.99?'★':'✓',xx,yy+5,15,'#fff0bb')}g.text(s.at+' / 5',240,126,29,'#fff1bf');hud(g,'金の中心でタップ × 5回','正確さ70点 ＋ 速さ30点　残り '+Math.max(0,10-s.t).toFixed(1)+'秒')}
});
})(Lab);


/* Eight new short games: geometry, optics, rebound, pumping, authored paths, rotary manipulation, memory, orbital defense. */
(function(L){'use strict';const C=(v,a,b)=>Math.max(a,Math.min(b,v)),TAU=Math.PI*2,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
L.newDefs=L.newDefs||[];function add(id,title,category,scene,help,goal,risk,game){L.newDefs.push({id,title,category,scene,help,goal,risk,target:100,seconds:10});L.add(id,game)}
function say(s,m){s.message=m;s.flash=.6}function end(s){s.done=true;s.won=s.score>=70;s.endReason='complete';s.down=null}
function hud(g,a,b){g.round(20,514,440,66,17,'#102d40ef','#e4e1b544',1);g.text(a,240,540,17,'#fff0c9');g.text(b,240,563,13,'#c1ded9')}
function dots(g,n,total,y=122){for(let i=0;i<total;i++){let x=240+(i-(total-1)/2)*27;g.circle(x,y,11,'#17374ce8');g.circle(x,y,8,i<n?'#ffe2a1':'#24495c');g.ring(x,y,8,'#e1ebcf77',1)}}
function shapeArea(p){return Math.abs(p.reduce((a,v,i)=>{let q=p[(i+1)%p.length];return a+v.x*q.y-q.x*v.y},0))/2}
function inside(p,v){let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){let a=p[i],b=p[j];if((a.y>v.y)!==(b.y>v.y)&&v.x<(b.x-a.x)*(v.y-a.y)/(b.y-a.y)+a.x)c=!c}return c}
function clip(p,a,b,side){let dx=b.x-a.x,dy=b.y-a.y,f=q=>side*(dx*(q.y-a.y)-dy*(q.x-a.x)),out=[];for(let i=0;i<p.length;i++){let x=p[i],y=p[(i+1)%p.length],u=f(x),v=f(y);if(u>=0)out.push(x);if((u>=0)!==(v>=0)){let k=u/(u-v);out.push({x:x.x+(y.x-x.x)*k,y:x.y+(y.y-x.y)*k})}}return out}
const cakeShapes=[Array.from({length:24},(_,i)=>({x:240+Math.cos(i*TAU/24)*112,y:317+Math.sin(i*TAU/24)*95})),[{x:140,y:395},{x:133,y:285},{x:220,y:215},{x:335,y:285},{x:300,y:398}],[{x:117,y:246},{x:352,y:246},{x:351,y:395},{x:225,y:395},{x:225,y:330},{x:118,y:330}]];
add(201,'ごちそうを半分こ','面積カット','パティシエのガーデンテラス','ケーキの外から外へ線を引いて半分こ。','3皿を同じ面積の2切れに。','切る線は離すまで調整OK。見た目の中心と面積の半分は違う。',{
 init(s){Object.assign(s,{at:0,cut:null,knife:null,hold:0,parts:null,ratings:[],transition:0});s.cakes=cakeShapes.map((poly,i)=>{let angle=i===0?0:L.rand(s,-.8,.8),cx=240,cy=317;return poly.map(v=>({x:cx+(v.x-cx)*Math.cos(angle)-(v.y-cy)*Math.sin(angle),y:cy+(v.x-cx)*Math.sin(angle)+(v.y-cy)*Math.cos(angle)}))})},
 input(s,t,p){if(s.hold||s.transition>0||s.at>=3)return;if(t==='down')s.knife={a:{...p},b:{...p}};if(t==='move'&&s.knife)s.knife.b={...p};if(t==='cancel')s.knife=null;if(t==='up'&&s.knife){let {a}=s.knife,b=p,poly=s.cakes[s.at];s.knife=null;if(Math.hypot(b.x-a.x,b.y-a.y)<140||inside(poly,a)||inside(poly,b)){say(s,'ケーキの外から外まで切ろう');return}let left=clip(poly,a,b,1),right=clip(poly,a,b,-1),whole=shapeArea(poly),la=shapeArea(left),ra=shapeArea(right);if(la<whole*.04||ra<whole*.04){say(s,'ケーキを横切る線を引こう');return}let diff=Math.abs(la-ra)/whole,q=C(1-Math.max(0,diff-.015)/.50,0,1);s.pendingPoints=q*100/3;s.ratings.push({left:la/whole,right:ra/whole,q});s.cut={a,b};const cutT=Math.max(0,Math.min(1,((240-a.x)*(b.x-a.x)+(317-a.y)*(b.y-a.y))/((b.x-a.x)**2+(b.y-a.y)**2)));L.markInk(s,a.x+(b.x-a.x)*cutT,a.y+(b.y-a.y)*cutT);s.parts=[left,right];s.hold=1.05;say(s,q===1?'ぴったり半分こ！':Math.round(la/whole*100)+'：'+Math.round(ra/whole*100)+' に切れた')}} ,
 update(s,dt){s.transition=Math.max(0,s.transition-dt);if(s.hold){s.hold=Math.max(0,s.hold-dt);if(!s.hold){s.score+=s.pendingPoints||0;s.pendingPoints=0;s.at++;if(s.at===3){if(s.ratings.some(q=>q.q<1-1e-8))s.score=Math.min(99,s.score);end(s);return}s.transition=.32;s.parts=null;s.cut=null;say(s,'次のお皿へ！')}}},
 draw(s,g){let shift=s.transition>0?Math.pow(s.transition/.32,2)*470:(s.at<2&&s.hold>0&&s.hold<.25?-470*Math.pow(1-s.hold/.25,2):0);g.ellipse(240+shift,355,155,112,'#d5e8e1','#8fa8aa',4);g.ellipse(240+shift,345,144,101,'#fff3d7','#b7d0c7',3);let polys=s.parts||[s.cakes[Math.min(s.at,2)]];for(let i=0;i<polys.length;i++){let dx=shift,dy=0;if(s.parts){let a=s.cut.a,b=s.cut.b,d=Math.hypot(b.x-a.x,b.y-a.y),k=(i?-1:1)*Math.min(1,(1.05-s.hold)/.4)*15;dx=shift-(b.y-a.y)/d*k;dy=(b.x-a.x)/d*k}let pp=polys[i].map(v=>[v.x+dx,v.y+dy]);g.poly(pp.map(v=>[v[0],v[1]+17]),'#9a5d3c','#71432f');g.poly(pp,'#f1cc84','#a87542');let original=s.cakes[Math.min(s.at,2)];for(const p of original.filter((_,n)=>n%3===0)){let q={x:p.x*.75+60,y:p.y*.75+80};if(inside(original,q)){if(s.parts){for(const [ox,oy,r,color] of [[0,0,8,'#be6171'],[-2,-3,2,'#ffd4b6']]){let disc=Array.from({length:24},(_,n)=>({x:q.x+ox+Math.cos(n*TAU/24)*r,y:q.y+oy+Math.sin(n*TAU/24)*r}));let piece=clip(disc,s.cut.a,s.cut.b,i===0?1:-1);if(piece.length>2)g.poly(piece.map(v=>[v.x+dx,v.y+dy]),color)}}else{g.circle(q.x+dx,q.y+dy,8,'#be6171');g.circle(q.x+dx-2,q.y+dy-3,2,'#ffd4b6')}}}}if(s.knife){g.line(s.knife.a.x,s.knife.a.y,s.knife.b.x,s.knife.b.y,'#fff7cf',4);g.circle(s.knife.b.x,s.knife.b.y,8,'#f6d997')}if(s.parts){let r=s.ratings.at(-1);g.round(85,429,94,42,12,'#17374cf0','#d8e2c966',1);g.round(301,429,94,42,12,'#17374cf0','#d8e2c966',1);g.text(Math.round(r.left*100)+'%',132,459,25,'#ffe4a3');g.text(Math.round(r.right*100)+'%',348,459,25,'#ffe4a3')}dots(g,s.at,3);hud(g,'外から外へ1本スワイプ',Math.min(3,s.at+1)+'皿目　同じ大きさの2切れに')}
});
})(Lab);


(function(L){'use strict';
const original={create:L.create,step:L.step,input:L.input,frame:L.frame,results:L.results,resultLabel:L.resultLabel};
for(const d of L.newDefs||[])L.defs[d.id-1]=d;
L.catalog=L.defs.filter(Boolean);L.catalog.sort((a,b)=>a.id-b.id);
L.create=function(id,seed){if(id===2)return original.create(id,seed);if(!L.games[id]||id<51)throw Error('Not in ACTION 20');let s={id,seed:seed>>>0,t:0,score:0,hits:0,misses:0,combo:0,flash:0,message:'',done:false,won:false,down:null,p:{x:240,y:450},cool:0,round:0,engaged:false};L.games[id].init(s);s.juice=[];s.popups=[];return s};
L.input=function(s,type,p){if(s.id===2)return original.input(s,type,p);if(s.done||s.t>=10-1e-8)return; p={x:L.clamp(p.x,0,480),y:L.clamp(p.y,0,600)};if(type==='cancel'){s.down=null;L.games[s.id].input?.(s,type,p);return}if(type==='down'){if(s.down)return;s.engaged=true;s.down={...p,t:s.t};s.p=p}if(type==='up'&&!s.down)return;if(type==='move'||type==='up')s.p=p;L.games[s.id].input?.(s,type,p);if(type==='up')s.down=null};
L.step=function(s,dt){if(s.id===2)return original.step(s,dt);if(s.done)return;let resolveLimit=Math.min(1.6,Math.max(.4,s.resolveLimit||.4));let finishing=s.t>=10-1e-8&&(s.resolveRemaining||0)>0&&(s.finishElapsed||0)<resolveLimit;dt=Math.min(L.clamp(dt,0,.04),finishing?Math.min(s.resolveRemaining,resolveLimit-(s.finishElapsed||0)):Math.max(0,10-s.t));if(finishing){s.resolveRemaining=Math.max(0,s.resolveRemaining-dt);s.finishElapsed=(s.finishElapsed||0)+dt;s.down=null}else s.t=Math.min(10,s.t+dt);s.flash=Math.max(0,s.flash-dt);s.cool=Math.max(0,s.cool-dt);let before=s._drawScore??0;L.games[s.id].update?.(s,dt);for(const p of s.juice){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=200*dt;p.life-=dt}s.juice=s.juice.filter(p=>p.life>0);for(const p of s.popups){p.life-=dt;p.y-=25*dt}s.popups=s.popups.filter(p=>p.life>0);let delta=s.score-before;if(delta>1){let x=L.clamp(s.p.x,65,415),y=L.clamp(s.p.y-50,140,440);s.popups.push({x,y,life:.65,text:'+'+Math.round(delta)});for(let i=0;i<13;i++){let a=i*2.399;s.juice.push({x,y,life:.5,vx:Math.cos(a)*85,vy:Math.sin(a)*85-50})}}s._drawScore=s.score;s.score=L.clamp(s.score,0,100);if(!s.engaged)s.score=0;if(s.id===702&&s.done)return;if((s.t>=10-1e-8||s.score>=100)&&!((s.resolveRemaining||0)>0&&(s.finishElapsed||0)<resolveLimit)){s.done=true;s.won=s.score>=100;s.endReason=s.won?'clear':'time';s.down=null}};
L.results=function(s){if(s.id===2)return L.chargeResults(s);return{points:Math.round(s.engaged?s.score:0),achieved:Math.round(s.engaged?s.score:0),target:100,progress:s.score/100,reason:s.endReason||'running'}};
L.resultLabel=function(s,r){if(s.id===2)return L.chargeResultLabel(s);return '今回 '+L.results(s).points+' / 100点\n'+(s.summary?s.summary+'\n':'')+(s.endReason==='fall'?'落下。次は勢いと着地位置を見よう。':s.endReason==='ammo'?'弾切れ。門の開くタイミングを狙おう。':s.score>=99.5?'PERFECT！ 最高の一回。':s.id===702&&s.level===4?'全4缶に命中。 次は中心を狙おう。':s.score>=70?'クリア！ 次は精度ボーナスを狙おう。':L.defs[s.id-1].risk)};
L.frame=function(s,height=600){if(s.id===2)return original.frame(s,height);let {g,ops}=L.painter(s),extra=Math.max(0,height-600);g.gradient(0,0,480,Math.max(600,height),'#102c40','#31565b');let painted=L.assets?.['crafted'+s.id]?.complete&&L.assets['crafted'+s.id].naturalWidth;if(L.games[s.id].background){L.games[s.id].background(s,g,Math.max(600,height))}else if(painted){let h=Math.max(600,height),w=h*.8;g.image('crafted'+s.id,(480-w)/2,0,w,h)}if(extra)ops.push({op:'offset',y:extra/2});if(!painted)L.actionArt?.(s,g);L.games[s.id].draw(s,g);L.paintInk(s,g);if(!ops.some(o=>o.op==='hero')){g.ellipse(57,498,22,5,'#19384d55');g.hero(57,496-(s.flash>0?Math.sin(s.flash*12)*5:0),66)}for(const p of s.juice||[])g.circle(p.x,p.y,p.life*5,'#ffedb7');for(const p of s.popups||[]){g.text(p.text,p.x+1,p.y+2,25,'#493d56');g.text(p.text,p.x,p.y,25,'#fff2b3')}g.round(14,12,452,58,14,'#112439eb');g.text(L.defs[s.id-1].scene,30,38,19,'#ffe1a3','left');g.text('ACTION '+(L.catalog.findIndex(d=>d.id===s.id)+1)+'  /  10秒勝負',30,58,12,'#b5d8d4','left');g.text(Math.round(s.score)+'点',434,48,22,'#ffe1a3','right');if(s.flash>0&&s.message){g.round(35,76,410,35,14,'#fff0ddee');g.text(s.message,240,100,16,'#473e58')}if(extra)ops.push({op:'offset',y:-extra/2});return ops};
})(Lab);


(function(L){
'use strict';
const allowed=new Set([2,103,201]);
L.defs=L.defs.map(def=>def&&allowed.has(def.id)?def:undefined);
L.catalog=L.defs.filter(Boolean);
L.newDefs=(L.newDefs||[]).filter(def=>allowed.has(def.id));
for(const id of Object.keys(L.games))if(!allowed.has(Number(id)))delete L.games[id];
const create=L.create;
L.create=function(id,seed){if(!allowed.has(id))throw new RangeError('This game is not in the current collection.');return create(id,seed)};
})(Lab);
export function chargeCover(iw,ih,w,h){
 const scale=Math.max(w/iw,h/ih),sw=w/scale,sh=h/scale;
 return {sx:(iw-sw)*.29,sy:(ih-sh)/2,sw,sh};
}
export const PartyFive = Lab;
export const gameIds=Object.freeze([2,103,201]);
export function loadPartyFiveArt({onReady=()=>{},ImageCtor=globalThis.Image}={}){
 if(!ImageCtor) return null;
 const files={"canyon": "canyon.webp", "ownerCanyon": "charge-jump-paper.webp", "hero": "hero.webp", "crafted103": "crafted103.webp", "crafted201": "crafted201.webp"};
 const art={};
 for(const [k,v] of Object.entries(files)){
  const image=new ImageCtor();
  image.onload=onReady;
  image.src=new URL('./assets/'+v,import.meta.url).href;
  art[k]=image;
 }
 PartyFive.assets={canyon:art.canyon,ownerCanyon:art.ownerCanyon,crafted103:art.crafted103,crafted201:art.crafted201};
 return art.hero;
}
