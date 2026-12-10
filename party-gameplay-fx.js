/* Presentation only: shared cabinet cues + opt-in real counters. Never handles input or rewrites scores/clocks. */
(function(root){
  'use strict';
  const signatures={
    impact:['#ff996e','#5c253a','M17 17l12 9 18-16-5 18 12 6-17 5-9 16-3-14-16-5 13-6z'],
    brain:['#7df1d9','#193e4b','M10 18l13-8 11 7v14l-11 7-13-7zm24 0l12-8 12 7v14l-12 7-12-7zm-13 21l13-7 12 7v14l-12 7-13-7z'],
    air:['#b8e8ff','#274766','M10 47c21-6 26-25 42-33l-4 13 9 4-15 4c-10 14-20 16-31 16m5-12 22-14M20 54l13-6'],
    beat:['#ffb8ee','#522850','M8 39v-9m8 17V21m9 33V14m9 32V22m9 34V13m9 34V22m8 17v-9'],
    craft:['#ffcc83','#614630','M11 50l10-21L46 9l9 10-27 21zm10-21 7 11M8 54c14-7 25 7 44-5m-9-37 10 10'],
    sport:['#eeff92','#364631','M8 22h23m-18 9h19m-12 9h18m1-25c15-4 23 6 23 17s-8 20-20 20c-13 0-20-12-16-23m14-5 8 8-8 8'],
    water:['#7fecff','#21466e','M8 33c5-1 10-9 15-9s10 9 15 9 10-9 15-9c4 0 6 2 8 4M8 44c5-1 10-9 15-9s10 9 15 9 10-9 15-9c4 0 6 2 8 4m-27-27 3 8-7 2z'],
    chance:['#ffe084','#58405e','M10 24 35 12l22 12v24L35 58 10 47zm0 0 25 11 22-11M35 35v23m-15-22 2 2m22 4 2 2m-15-20 2 2'],
    space:['#cbb5ff','#392858','M45 15c11 8 11 23 1 31s-25 5-31-7 1-24 13-28m-19 37c17 4 50-16 52-26 1-5-8-4-13-3m-30 14c-9 7-13 13-9 15M50 9l8 4m-4-8v10']
  };
  // Immutable game keys retain visual identities when the display order changes.
  const familyByGame=Object.freeze({
    reaction:'impact', memory:'brain', puzzle:'brain', launch:'air',
    stack:'craft', breakdance:'beat', factory:'craft', catcher:'craft',
    tidy:'brain', ski:'air', slot:'chance', pk:'sport',
    cut:'craft', errand:'brain', dontHitMob:'impact', mobStop:'impact',
    overlap:'brain', parachute:'air', brake:'sport', bomb:'impact',
    jumpingMob:'air', painter:'craft', bikeJump:'air', giantMob:'impact',
    brawlerMob:'impact', summonerMob:'space', blackjackMob:'chance', mobIssen:'impact',
    guardianMob:'impact', mob50m:'sport', mobRacePredict:'chance', mobRocket:'air',
    toyOnOff:'brain', amidakujiMob:'chance', mobDice:'chance', electricMaze:'brain',
    cardShop:'chance', bungeeMob:'air', tankMob:'impact', curlingMob:'sport',
    changeMob:'brain', treasureMob:'chance', oldMaidDuel:'chance', monsterMaster:'brain',
    atafutaSurvival:'impact', waveMaster:'space', littleMobShot:'space', monsterBoxMob:'air',
    iaidoMaster:'impact', mobPinball:'sport', longJumpMob:'sport', threePoint:'sport',
    waterSkip:'water', tamaireMob:'sport', airHockeyMob:'sport', ropeSwingMob:'air',
    billiardsMob:'sport', deathGameChallenge:'chance', amidakujiMasters:'chance', djMaster:'beat',
    fruitCatchMob:'craft', tableclothPull:'craft', bombPassMob:'impact', obstacleRaceMob:'sport',
    frontFlipMob:'air', swimmingMob:'water', zeroOrHundredMob:'chance', poiGameMob:'brain',
    cleaningMob:'craft', ohajikiMob:'sport', ohajikiShootMob:'sport', fishingMob:'water',
    othelloOneMoveMob:'brain', gomokuOneMoveMob:'brain', reverseJankenMob:'brain', mergeMob:'brain',
    parkingEscapeMob:'brain', survivorMob:'impact', bowling3DMob:'sport', treasureEscapeParty:'chance',
    minorityMob:'brain', focusBombMob:'impact', bananaBoatMob:'water', warpedWallMob:'air',
    santaClausMob:'craft', juiceArcadeMob:'craft', rallyArcadeMob:'sport', potteryArcadeMob:'craft',
    galaxyArcadeMob:'space', lockArcadeMob:'brain', shieldArcadeMob:'impact', dockingArcadeMob:'space',
    cargoArcadeMob:'craft', chargeJumpV9Mob:'air', clockworkV9Mob:'beat', halfFeastV9Mob:'craft',
    dendenHeadspin:'beat', dendenRabbitEscape:'beat', mobFoodFlash:'brain', dendenDorayakiRace:'sport', dendenMiniBoxing:'impact',
  });
  const families=Object.values(familyByGame);
  // Native live indicators only; not substring guessing, result screens, HP, estimates, or controls.
  const metrics={
    bomb:['bombScore','点'],
    bombPassMob:['bombPassScore202','点'],
    tamaireMob:['tamaIn170','個'],
    djMaster:['djHit186','回'],
    fruitCatchMob:['fruitGet199','個'],
    swimmingMob:['swimCombo203','連続'],
    cleaningMob:['cleanScore203','個'],
    airHockeyMob:['airhScore174','点'],
    ohajikiShootMob:['ohsScore220','ゴール']
  };
  const countdownClocks={
    toyOnOff:'toySwitchTime',littleMobShot:'lsTime138',tamaireMob:'tamaTime218',
    djMaster:'djTime186',fruitCatchMob:'fruitTime199',swimmingMob:'swimTime203',
    airHockeyMob:'airhTime174',ohajikiShootMob:'ohsTime220'
  };
  let current=null;
  const group=g=>signatures[g?.fxFamily]?g.fxFamily:familyByGame[g?.key]||'impact';
  const number=(text='')=>{
    const m=String(text).trim().match(/^(?:SCORE |COMBO )?(\d+(?:\.\d+)?)(?:\s*(?:秒|点|回|個|pt|連続|体|\/\s*\d+(?:\s+GOAL)?))?$/i);
    return m?Number(m[1]):null;
  };
  function icon(family){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),shape=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 68 68');svg.setAttribute('aria-hidden','true');shape.setAttribute('d',signatures[family][2]);svg.append(shape);return svg;
  }
  function decorate(node,game){
    const family=group(game),[color,base]=signatures[family];node.style.setProperty('--cabinet-fx',color);node.style.setProperty('--cabinet-shadow',base);
    node.dataset.fxFamily=family;return family;
  }
  function countdown(layer,game){
    const family=decorate(layer,game),medal=document.createElement('div');medal.className='cabinet-start-medal';medal.setAttribute('aria-hidden','true');medal.append(icon(family));
    layer.prepend(medal);
  }
  function stop(){
    if(!current)return;const prev=current;current=null;
    prev.observer?.disconnect();root.cancelAnimationFrame(prev.raf);prev.stage.remove();prev.impacts.forEach(node=>node.remove());prev.watch?.classList.remove('cabinet-time-watch');prev.hit?.classList.remove('cabinet-score-ping');
  }
  function begin(anchor,game,alive=()=>true){
    stop();
    if(!anchor||!game)return;
    const stage=document.createElement('div');stage.className='cabinet-live-fx';stage.setAttribute('aria-hidden','true');
    const family=decorate(stage,game);
    const cue=document.createElement('span');cue.className='cabinet-live-cue';cue.append(icon(family));
    stage.append(cue);
    for(const n of ['tl','tr','bl','br']){const corner=document.createElement('i');corner.className='cabinet-live-corner cabinet-live-'+n;stage.append(corner);}
    const counters=metrics[game.key],clock=countdownClocks[game.key],read=id=>id?anchor.querySelector('#'+id):null;
    const c={stage,anchor,cue,alive,impacts:new Set(),clock:null,metric:null,prior:null,second:null,at:-Infinity,priority:0,raf:0};
    current=c;document.body.append(stage);
    function position(){
      const r=anchor.getBoundingClientRect();stage.style.left=r.left+'px';stage.style.top=r.top+'px';
      stage.style.width=r.width+'px';stage.style.height=r.height+'px';
    }
    function sync(){
      if(current!==c||!alive()||!anchor.isConnected){if(current===c)stop();return;}
      c.metric=read(counters?.[0]);c.clock=read(clock);
      if(c.metric){const value=number(c.metric.textContent);if(value!==null){if(c.prior!==null&&value>c.prior)signal('gain',value-c.prior,counters[1],c.metric);c.prior=value;}}
      if(c.clock&&(!c.clock.closest('[data-phase]')||c.clock.closest('[data-phase]').dataset.phase==='play'))clockTick(number(c.clock.textContent),c.clock);
    }
    const rescan=()=>{
      if(current!==c||c.raf)return;
      c.raf=root.requestAnimationFrame(()=>{c.raf=0;sync();});
    };
    // Filter before queuing; animated DOM may churn the whole stage every frame.
    if(counters||clock){
      c.observer=new MutationObserver(items=>{
        if(items.some(m=>[c.metric,c.clock].some(el=>el&&el.contains(m.target))||m.type==='childList'&&(!c.metric&&!c.clock)))rescan();
      });
      c.observer.observe(anchor,{subtree:true,childList:true,characterData:true});
    }
    const resizes=new AbortController();
    root.addEventListener('resize',position,{signal:resizes.signal});root.visualViewport?.addEventListener('resize',position,{signal:resizes.signal});
    root.addEventListener('scroll',position,{signal:resizes.signal,capture:true,passive:true});
    const resizeObserver=root.ResizeObserver?new root.ResizeObserver(position):null;resizeObserver?.observe(anchor);
    const prevObserver=c.observer;c.observer={disconnect(){prevObserver?.disconnect();resizeObserver?.disconnect();resizes.abort();}};
    position();sync();signal('start');
  }
  function clockTick(value,element){
    const c=current;if(!c||value===null||!Number.isFinite(value)||document.hidden)return;
    const next=Math.ceil(value),prior=c.second;c.second=next;
    const watch=value>0&&value<=3?element:null;
    if(watch!==c.watch){c.watch?.classList.remove('cabinet-time-watch');watch?.classList.add('cabinet-time-watch');c.watch=watch;}
    if(prior!=null&&prior>next&&next>0&&next<=3)signal('clock',next);
  }
  function signal(type,value=0,unit='',element){
    const c=current;if(!c||!c.alive()||document.hidden||!['start','gain','precision','clock'].includes(type))return;
    if(type==='gain'&&(!Number.isFinite(value)||value<=0))return;
    const now=performance.now(),priority=type==='precision'?3:type==='gain'?2:type==='clock'?1:0;
    if(element&&c.anchor.contains(element)){
      c.hit?.classList.remove('cabinet-score-ping');
      element.style.setProperty('--cabinet-fx',signatures[c.stage.dataset.fxFamily][0]);
      element.classList.remove('cabinet-score-ping');void element.offsetWidth;element.classList.add('cabinet-score-ping');c.hit=element;
    }
    if(now-c.at<(priority>c.priority?180:390))return;
    c.at=now;c.priority=priority;c.stage.dataset.fxCue=type;
    c.cue.replaceChildren(icon(c.stage.dataset.fxFamily));
    const text=document.createElement('b');
    text.textContent=type==='start'?'GO!':type==='precision'?'ジャスト！':type==='clock'?'残り '+value+'秒':unit==='連続'?'+ '+value+' 連続':'+ '+value+' '+unit;
    c.stage.dataset.fxLabel=text.textContent;c.cue.append(text);
    const box=c.stage.getBoundingClientRect();
    c.cue.hidden=false;
    const label=c.cue.getBoundingClientRect(),w=label.width+6,h=label.height+4;
    const used=[...c.anchor.querySelectorAll('button,input,select,canvas,header,h1,h2,h3,p,small,label,strong,.kicker,.game-badge,.hint,[data-hint],.season-world')].slice(0,60)
      .map(n=>n.getBoundingClientRect()).filter(r=>r.width>0&&r.height>0);
    const valid=(x,y)=>used.every(r=>r.right<=box.left+x+1||r.bottom<=box.top+y+1||r.left>=box.left+x+w-1||r.top>=box.top+y+h-1);
    const slot=[[box.width-w-10,9],[10,9],[box.width-w-10,box.height-h-24],[10,box.height-h-24]].find(([x,y])=>x>=8&&y>=8&&x+w<=box.width-8&&y+h<=box.height-18&&valid(x,y));
    if(slot){c.cue.style.left=slot[0]+'px';c.cue.style.top=slot[1]+'px';}else c.cue.hidden=true;
    c.stage.classList.remove('is-showing');void c.stage.offsetWidth;c.stage.classList.add('is-showing');
  }

  function impact(canvas,x,y,kind){
    const c=current;
    if(!c||!c.alive()||document.hidden||!c.anchor.contains(canvas)||!['landing','cut'].includes(kind)||!Number.isFinite(x)||!Number.isFinite(y))return;
    if(root.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
    const stage=c.stage,rect=canvas.getBoundingClientRect(),scope=stage.getBoundingClientRect();
    if(rect.width<1||rect.height<1)return;
    const piece=document.createElement('div');piece.className='cabinet-stage-impact cabinet-stage-'+kind;piece.dataset.impact=kind;
    piece.style.left=rect.left-scope.left+rect.width*Math.max(0,Math.min(1,x))+'px';
    piece.style.top=rect.top-scope.top+rect.height*Math.max(0,Math.min(1,y))+'px';
    for(let i=0;i<7;i++){const bit=document.createElement('i');bit.style.setProperty('--bit',i);piece.append(bit);}
    // Not nested in the cue visibility state; it can outlive a throttled score pulse.
    document.body.append(piece);
    piece.style.left=scope.left+parseFloat(piece.style.left)+'px';piece.style.top=scope.top+parseFloat(piece.style.top)+'px';
    piece.addEventListener('animationend',()=>{piece.remove();c.impacts.delete(piece);},{once:true});c.impacts.add(piece);
  }
  if(typeof module!=='undefined')module.exports={group,number,metrics,countdownClocks,families};
  else root.MobGameplayFX={begin,stop,countdown,signal,clockTick,impact};
})(typeof window==='undefined'?globalThis:window);
