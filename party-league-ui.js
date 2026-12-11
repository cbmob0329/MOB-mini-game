(()=>{
  'use strict';
  const rules=window.MobPartyLeague,core=window.MobPartyCore;
  window.MobPartyLeagueUI={create(api){
    const {screen,esc}=api;let league=null,players=[],ticket=0,count=1,selections=[],level='ALL',teamCount=20,scoring='raw';
    const SAVE_KEY='mobTagLeagueProgressV2',jobs=new Set(),animations=new Set();
    function saved(){try{const value=JSON.parse(window.localStorage.getItem(SAVE_KEY));return value?.version===2&&[20,30,40].includes(value.league?.teams?.length)&&value.players?.length===value.league.teams.length*2?value:null;}catch{return null}}
    function save(){if(!league)return;try{window.localStorage.setItem(SAVE_KEY,JSON.stringify({version:2,league,players}));}catch{}}
    function later(fn,ms){const own=ticket;if(typeof setTimeout==='undefined'){fn();return;}const id=setTimeout(()=>{jobs.delete(id);if(own===ticket&&league)fn();},ms);jobs.add(id);}
    function resume(){const data=saved();if(!data)return;ticket++;league=data.league;teamCount=league.teams.length;players=data.players;scoring=league.scoring;if(api.tournamentPool){league.schedule.tournamentPool=api.tournamentPool();const p=league.pendingRound;if(p&&!p.startedGames?.length&&!p.progress&&(!p.catalogRound||p.catalogRound===true&&p.phase==='qualifier'&&[6,7,8].includes(p.round)))league.pendingRound=null;}if(league.pendingRound&&[league.pendingRound.key,...(league.pendingRound.choices||[])].some(k=>window.MobRandomGames.RETIRED.includes(k)))league.pendingRound=null;api.configure(players,league.teams);if(league.pendingResult)results(league.pendingResult);else play(league.pendingRound||null);}
    function finishLeague(){try{window.localStorage.removeItem(SAVE_KEY);}catch{}stop();api.home();}
    const labels={qualifier:'予選',repechage:'敗者復活3ゲームマッチ',final:'決勝',cutoff:'通過決定・延長戦',championship:'優勝決定戦'};
    const gameTitle=key=>key==='minorityMob'?'モブロボドクターは気まぐれ':key==='focusBombMob'?'モブくん集中大爆弾！':key==='tripleChoice'?'ルーレット3種・担当チャレンジ':key==='pairedChoice'?'ルーレット2種・分担チャレンジ':key==='individualChoice'?'3種目から選ぶ個人チャレンジ':key==='teamChoice'?'4種目から選ぶタッグチャレンジ':api.title(key);
    const on=(id,fn)=>{const button=screen.querySelector('#'+id);let used=false;button.onclick=()=>{if(used)return;used=true;button.disabled=true;if(fn()===false){used=false;button.disabled=false;}};};
    const picture=p=>`<img src="${p.img}" alt="${esc(p.name)}">`;
    const team=id=>league.teams.find(t=>t.id===id);
    const member=id=>players.find(p=>p.id===id);
    const portraits=id=>team(id).members.map(p=>picture(member(p))).join('');
    const isMatchPoint=()=>league?.scoring==='match-point'||(!league&&scoring==='match-point');
    const phaseLabel=phase=>isMatchPoint()&&phase==='final'?'マッチポイント':labels[phase];
    function draw(title,body){api.clear();screen.innerHTML=`<section class="tag-league${isMatchPoint()?' tag-match-point':''}"><header><small>TAG BATTLE LEAGUE · ${teamCount} TEAMS</small><h1>${title}</h1></header>${body}</section>`;api.top();}
    function stop(){ticket++;jobs.forEach(id=>clearTimeout(id));jobs.clear();animations.forEach(a=>a.cancel());animations.clear();league=null;}
    function setup(){
      stop();teamCount=20;scoring='raw';count=1;selections=[];
      const offline=saved(),legacy=offline&&(offline.league.scoring==='rank'||offline.league.teams.length!==20);
      draw('タッグバトルリーグ',`
        <section class="tag-mode-board" aria-label="大会形式">
          <div class="tag-mode-board-head"><span class="tag-board-lamps" aria-hidden="true"><i></i><i></i><i></i></span><strong>20チーム・40名</strong><span class="tag-mode-board-number" aria-hidden="true">01 / 02</span></div>
          <div class="tag-mode-formats">
            <button type="button" class="tag-mode-format" data-tag-format="raw" aria-pressed="true">
              <svg class="tag-format-symbol" viewBox="0 0 60 50" aria-hidden="true" focusable="false"><path fill="#f3bd68" stroke="#151528" stroke-width="3" stroke-linejoin="round" d="M5 10h50v28H5l4-7-4-5 4-5z"/><path fill="none" stroke="#151528" stroke-width="3" stroke-linecap="round" d="M20 18h22m-22 8h14m8-6v11M12 14v21"/><path fill="#fff5d2" d="M21 15h20v2H21z"/></svg>
              <small>QUALIFIER</small><b>通常得点</b><span>予選あり・上位8＋復活2</span>
            </button>
            <button type="button" class="tag-mode-format" data-tag-format="match-point" aria-pressed="false">
              <svg class="tag-format-symbol" viewBox="0 0 60 50" aria-hidden="true" focusable="false"><path fill="#253147" stroke="#101426" stroke-width="3" d="M16 36h28v8H16z"/><path fill="#8ee3dc" stroke="#101426" stroke-width="3" d="M17 33v-8a13 13 0 0 1 26 0v8z"/><path fill="none" stroke="#d7fff7" stroke-width="3" stroke-linecap="round" d="M25 25a5 5 0 0 1 5-5m0-15v3m-17 3 4 4m30-4-4 4"/><path fill="#ffeeab" d="M22 31h16v3H22z"/></svg>
              <small>MATCH POINT</small><b>順位制</b><span>予選なし・50ptで点灯</span>
            </button>
          </div>
          <p id="leagueModeHelp" class="tag-format-help" aria-live="polite">予選10ゲーム → 敗者復活3ゲーム → 決勝。600点で点灯。点灯後の1位で優勝！</p>
        </section>
        <label>大会レベル<select id="leagueLevel">${core.tournamentLevels.map(v=>`<option ${v===level?'selected':''}>${v}</option>`).join('')}</select></label>
        <p id="leagueLevelHelp">ALL：完全抽選 ／ NORMAL：低ランク優先 ／ HARD：高低半々 ／ INFERNO：高ランク優先</p>
        <label>参加するプレイヤー数<select id="leagueCount">${Array.from({length:9},(_,i)=>`<option value="${i}" ${i===1?'selected':''}>${i}人${i===0?'（CPU観戦）':''}</option>`).join('')}</select></label>
        <div class="league-setup-actions">${offline?`<button id="leagueResume" class="primary">中断から再開${legacy?'（旧ルール）':''}</button>`:''}
          <button id="leagueSelect" class="primary">キャラクター・タッグを決める</button>
          <button id="leagueBack" class="secondary">戻る</button>
        </div>`);
      const panel=screen.querySelector('.tag-league');panel.classList.add('league-level-setup','tag-format-setup');
      const levelSelect=screen.querySelector('#leagueLevel'),formatButtons=[...screen.querySelectorAll('[data-tag-format]')];
      let normalLevel=levelSelect.value;levelSelect.onchange=()=>{normalLevel=levelSelect.value;};
      for(const button of formatButtons)button.onclick=()=>{
        scoring=button.dataset.tagFormat;
        for(const tile of formatButtons)tile.setAttribute('aria-pressed',String(tile===button));
        const newMode=isMatchPoint();
        levelSelect.disabled=newMode;levelSelect.value=newMode?'INFERNO':normalLevel;
        panel.classList.toggle('tag-match-preview',newMode);
        screen.querySelector('#leagueModeHelp').textContent=newMode?'全20チーム、0ptから競争。毎回、5候補のルーレットで種目を決定。50ptで点灯し、次のゲーム以降の1位で優勝！':'予選10ゲーム → 敗者復活3ゲーム → 決勝。600点で点灯。点灯後の1位で優勝！';
        screen.querySelector('#leagueLevelHelp').textContent=newMode?'順位制では強豪タッグが優先して参加します。':'ALL：完全抽選 ／ NORMAL：低ランク優先 ／ HARD：高低半々 ／ INFERNO：高ランク優先';
      };
      on('leagueSelect',()=>{count=Number(screen.querySelector('#leagueCount').value);level=levelSelect.value||'ALL';selectLeagueCharacter(0);});on('leagueBack',api.home);if(offline)on('leagueResume',resume);
    }
    function selectLeagueCharacter(index,editing=false){
      if(index>=count){choosePlayers();return;}
      window.MobCharacterSelect.show({screen,esc,count,index,slots:selections.map(s=>s.character),top:api.top,beep:api.beep,
        back:()=>{if(editing)choosePlayers();else if(index>0)selectLeagueCharacter(index-1);else setup();},
        confirm:c=>{selections[index]={character:c.id,team:selections[index]?.team??Math.floor(index/2)};if(selections.length<count)selectLeagueCharacter(index+1);else choosePlayers();}
      });
    }
    function choosePlayers(){
      selections=Array.from({length:count},(_,i)=>selections[i]||{character:core.roster[i].id,team:Math.floor(i/2)});
      draw('自由にタッグを組もう',`<p>同じチーム番号を選んだ2人がタッグになります。空いた枠にはCPUが入ります。各チーム2名まで。</p><div class="league-setup">${selections.map((s,i)=>`<section><h2>P${i+1}</h2><button class="league-character-change" data-char="${i}"><img src="${core.roster.find(c=>c.id===s.character).img}" alt=""><b>${esc(core.roster.find(c=>c.id===s.character).name)}</b><small>キャラクターを変更</small></button><label>所属チーム<select data-team="${i}">${Array.from({length:teamCount},(_,t)=>`<option value="${t}" ${t===s.team?'selected':''}>TEAM ${t+1}</option>`).join('')}</select></label></section>`).join('')}</div><p id="leagueSetupError" role="alert"></p><p>CPUは同じコラボを優先してタッグを組みます。組めない場合は近いランク同士。全${teamCount*2}名のキャラクターは重複しません。</p><button id="leagueStart" class="primary">このタッグで大会へ</button><button id="leagueBack" class="secondary">人数を変更</button>`);
      const setupPanel=screen.querySelector('.tag-league');setupPanel.classList.add('league-setup-screen');setupPanel.style.setProperty('--setup-top',Math.ceil(setupPanel.getBoundingClientRect?.().top||screen.getBoundingClientRect().top)+'px');
      screen.querySelectorAll('[data-char]').forEach(el=>el.onclick=()=>selectLeagueCharacter(Number(el.dataset.char),true));
      screen.querySelectorAll('[data-team]').forEach(el=>el.onchange=()=>selections[Number(el.dataset.team)].team=Number(el.value));
      on('leagueBack',setup);on('leagueStart',()=>{
        if(new Set(selections.map(s=>s.character)).size!==count){screen.querySelector('#leagueSetupError').textContent='プレイヤーのキャラクターは重複せず選んでください。';return false;}
        if(selections.some(s=>selections.filter(x=>x.team===s.team).length>2)){screen.querySelector('#leagueSetupError').textContent='1チームは2名までです。所属チームを変更してください。';return false;}
        begin();
      });
    }
    function begin(){
      ticket++;players=[];const teams=Array.from({length:teamCount},(_,i)=>({id:'L'+i,name:`TEAM ${i+1}`,members:[]}));
      selections.forEach((s,i)=>{const c=core.roster.find(c=>c.id===s.character),p={id:'p'+(i+1),no:i+1,name:c.name,img:c.img,cpu:false,characterRank:c.rank};players.push(p);teams[s.team].members.push(p.id);});
      const pairs=core.leagueCpuPairs(teams.map(t=>t.members.map(id=>core.roster.find(c=>c.img===players.find(p=>p.id===id).img))),Math.random,scoring==='match-point'?'INFERNO':level);let n=0;
      for(const [i,t] of teams.entries())while(t.members.length<2){const c=pairs[i][t.members.length],p={id:'leagueCpu'+n,no:n+1,name:c.name,img:c.img,cpu:true,characterRank:c.rank};players.push(p);t.members.push(p.id);n++;}
      api.configure(players,teams);league=rules.create(teams,rules.program(api.pool(),Math.random,'tag',api.tournamentPool?.()),{scoring});save();
      if(fast()){play();return;}
      if(isMatchPoint()){announce(teamCount+'チーム・順位制 開幕！','予選なし。全チーム0ptからスタートです！<br>毎回、5候補から種目をルーレットで抽選。<br>50ptで点灯。その次のゲーム以降に1位を取れば優勝です！',teams.map(t=>t.id),play,'opening');return;}
      announce(`${teamCount}組のタッグ、開幕！`,`${teamCount}チーム・${teamCount*2}名の大勝負です！<br>予選の上位${league.directSlots}チームが決勝へ直行です！<br>残る${teamCount-league.directSlots}チームから${league.revivalSlots}チームが敗者復活です！`,teams.map(t=>t.id),play,'opening');
    }
    function cards(ids,{opening=false}={}){return `<div class="league-team-grid">${ids.map(id=>{
      const peers=team(id).members.map(member), lit=league.lit.includes(id);
      const playersMarkup=opening
        ? peers.map(p=>`<span class="league-roster-member"><i>${p.cpu?'CPU':'P'+p.no}</i><span>${esc(p.name)}</span></span>`).join('')
        : peers.map(p=>`${p.cpu?'CPU':'P'+p.no} ${esc(p.name)}`).join(' / ');
      return `<div class="league-team-card ${lit?'league-lit':''}">${lit?'<span class="league-lit-label">● 点灯 · 1位で優勝</span>':''}${opening?'<div class="league-roster-portraits">'+portraits(id)+'</div>':portraits(id)}<b>${team(id).name}</b><small>${playersMarkup}</small></div>`;
    }).join('')}</div>`;}
    function announce(title,text,ids,done,kind='broadcast'){
      let page=0;const size=Math.max(1,ids.length),pages=Math.max(1,Math.ceil(ids.length/size));
      const show=()=>{const opening=kind==='opening';draw(title,`<div class="league-show-body"${opening?' role="region" tabindex="0" aria-label="出場チーム一覧"':''}>${window.MobCommentary?window.MobCommentary.markup(kind,text):`<div class="league-narrator"><p>${text}</p></div>`}${kind==='versus'?'<strong class="league-vs">VS</strong>':''}${opening?`<p class="league-roster-caption">出場チーム <b>${ids.length}組</b><span>スクロールで全チームを見る</span></p>`:''}${cards(ids.slice(page*size,(page+1)*size),{opening})}</div><button id="leagueNext" class="primary">${pages>1?`${page+1} / ${pages} · `:''}${page+1<pages?'次のチーム →':'タップして進む →'}</button>`);const panel=screen.querySelector('.tag-league');panel.classList.add('league-show','league-'+kind,'mob-broadcast');if(['round','standings'].includes(kind)){
        panel.classList.add('mob-showtime__broadcast');panel.querySelector?.('.league-show-body')?.insertAdjacentHTML('afterbegin','<img class="mob-showtime__reveal-logo" src="art/party-showtime/score-marquee.svg" alt="">');panel.querySelector?.('#leagueNext')?.classList.add('mob-showtime__key');
      }if(window.MobCommentary&&['opening','qualified','ignition','champions','award'].includes(kind))panel.insertAdjacentHTML('afterbegin',window.MobCommentary.fireworks());panel.style.setProperty('--league-top',Math.max(0,screen.getBoundingClientRect().top+(window.scrollY||0))+'px');api.beep(kind==='ignition'?1250:950,160,.025);on('leagueNext',()=>{if(++page<pages)show();else done();});};show();
    }
    function reveal(ids,title,text,done){let index=0;const step=()=>{if(index>=ids.length){done();return;}const id=ids[index++];announce(`${title}<small>進出発表 ${index} / ${ids.length}</small>`,`${text}<br><strong>QUALIFIED! ${team(id).name}</strong>${league.finalCarryover&&Object.hasOwn(league.finalCarryover,id)?`<br><b class="league-carryover">決勝スタート：${league.finalCarryover[id]}pt（予選順位ボーナス）</b>`:league.phase==='final'?'<br><b class="league-carryover">決勝スタート：0pt（敗者復活）</b>':''}`,[id],step,'qualified');};step();}
    function fast(){return !isMatchPoint()&&api.fastStage&&rules.canFastForward(league,players);}
    function runGame(key,rows,descriptor,done){
      const own=ticket;
      api.run(key,rows,{...descriptor,onGameStart:()=>{
        if(own!==ticket||!league||!rules.started(league,key,descriptor))return;
        const pending=league.pendingRound;
        if(pending)(pending.startedGames||(pending.startedGames=[])).push(key);
        save();
      }},done);
    }
    function play(prepared=null){
      if(!league)return;if(fast()){const result=api.fastStage(league,players);results(result,result.event.type!=='champion');return;}let descriptor=prepared||league.pendingRound||rules.next(league);if(league.phase==='qualifier'&&league.round===9&&descriptor?.key==='amidakujiMob')descriptor=rules.next(league);if(!descriptor)return;league.pendingRound=descriptor;league.pendingResult=null;save();
      if(descriptor.forcedBomb&&!descriptor.bombAnnounced){descriptor.bombAnnounced=true;save();announce('点灯ラッシュ・集中大爆弾！',`点灯${league.lit.length}チームです！<br>5チームごとの特別勝負、集中爆弾です！<br>点灯済みタッグの選手が個人1位なら優勝です！`,[],()=>play(descriptor),'ignition');return;}
      if(descriptor.roulette&&!descriptor.rouletteShown){roulette(descriptor,()=>play({...descriptor,rouletteShown:true}));return;}
      if(descriptor.key==='tripleChoice'){tripleRound(descriptor);return;}
      if(descriptor.choices){choiceRound(descriptor);return;}
      if(descriptor.representative){representativeRound(descriptor);return;}
      const ids=[...descriptor.active],ownTicket=ticket,points={};
      if(rules.TAG.includes(descriptor.key)){const shuffled=rules.sample(ids,ids.length);ids.splice(0,ids.length,...shuffled);}
      // Dedicated duo games run as 2-v-2 heats. Odd fields use one CPU exhibition
      // opponent; exhibition scores never enter standings.
      const batches=rules.TAG.includes(descriptor.key)?Array.from({length:Math.ceil(ids.length/2)},(_,i)=>ids.slice(i*2,i*2+2)):[ids];let heat=0;
      const startHeat=()=>{
        if(ticket!==ownTicket||!league)return;
        if(heat>=batches.length){results(rules.submit(league,points,descriptor));return;}
        const actual=batches[heat++],rows=actual.map(team);
        if(rows.length===1&&rules.TAG.includes(descriptor.key)){
          const spare=league.teams.find(t=>!ids.includes(t.id)&&t.members.every(p=>member(p).cpu));
          if(!spare)throw Error('Missing exhibition team');rows.push(spare);
        }
        const run=()=>runRound(descriptor.key,rows,descriptor,score=>{
          if(ticket!==ownTicket||!league||actual.every(id=>team(id).members.every(p=>Object.hasOwn(points,p))))return;
          for(const id of actual)for(const p of team(id).members)points[p]=score[p];
          startHeat();
        });
        if(rows.every(t=>t.members.every(p=>member(p).cpu))){run();return;}
        if(rules.TAG.includes(descriptor.key))announce(`${rows[0].name} VS ${rows[1].name}`,`${gameTitle(descriptor.key)} · 第${heat}試合<br>この2組が激突！ 相棒と力を合わせて勝利をつかめ！`,rows.map(t=>t.id),run,'versus');
        else announce(`${descriptor.stageLabel||phaseLabel(descriptor.phase)} · GAME ${descriptor.round}`,`${gameTitle(descriptor.key)}<br>さあ、次の勝負へ！`,[],run);
      };
      const launchHeat=()=>{if(rules.TAG.includes(descriptor.key)){
        announce('タッグ対戦、開幕！',`全${batches.length}試合の対戦カードが決定！<br>相棒と力を合わせて、ライバルを打ち破れ！`,[],startHeat,'matchups');
        screen.querySelector('.league-show-body').insertAdjacentHTML('beforeend',`<div class="league-matchup-board">${batches.map((pair,i)=>`<div><small>MATCH ${i+1}</small><b>${team(pair[0]).name} <em>VS</em> ${pair[1]?team(pair[1]).name:'CPU招待チーム'}</b></div>`).join('')}</div>`);
      }else startHeat();};
      const launch=()=>announce('NEXT GAME · '+descriptor.round,`<strong class="league-game-name">${esc(gameTitle(descriptor.key))}</strong><br>${phaseLabel(descriptor.phase)}の次の勝負はこちら！<br>${descriptor.phase==='final'?'点灯済みのタッグは1位で優勝。ライバルは全力で阻止しよう！':'一つの記録が順位を動かす。準備ができたら、次の舞台へ！'}`,league.lit.length?league.lit:[],launchHeat,'next-game');
      if(descriptor.multiplier===2)announce('POINTS ×2',`ここが勝負の分かれ目！<br>${gameTitle(descriptor.key)}は全員の獲得ポイントが2倍！`,[],launch,'bonus');else if(descriptor.winnerBonus)announce('生存者だけが POINTS ×2','今回のデスゲームは個人1位だけが2倍！<br>最後の1人が200点を獲得。ほかの選手は通常点です。',[],launch,'bonus');else launch();
    }
    function roulette(descriptor,done){
      const own=ticket,options=descriptor.roulette,chosen=['pairedChoice','tripleChoice','individualChoice'].includes(descriptor.key)?descriptor.choices:[descriptor.key],step=360/options.length;
      draw((descriptor.stageLabel||phaseLabel(descriptor.phase))+' GAME '+descriptor.round+' · 運命のルーレット',`<p class="roulette-commentary" id="rouletteCall" aria-live="polite">${chosen.length===3?'9候補から異なる3種目！ GAME A・B・Cの担当を選ぼう。':chosen.length===2?'5候補から異なる2種目！ タッグで1種目ずつ担当。':'全員共通の種目を決定！'}</p><div class="roulette-stage"><div class="roulette-light-ring"></div><div class="roulette-pointer">▼</div><div id="leagueWheel" class="league-wheel" style="--wheel-count:${options.length}">${options.map((_,i)=>`<span style="--angle:${i*step+step/2}deg">${i+1}</span>`).join('')}<b>MOB<br>DRAW</b></div></div><div id="roulettePicks" aria-live="polite"></div><ol class="roulette-options">${options.map((k,i)=>`<li data-roulette-option="${i}"><b>${i+1}</b>${esc(gameTitle(k))}</li>`).join('')}</ol><button id="leagueNext" class="primary">ルーレットを回す！</button>`);
      screen.querySelector('#leagueWheel').style.background='conic-gradient('+options.map((_,i)=>['#26bbb4','#5067d9','#d973ad','#eeb851','#9472d8','#4089b2','#cc7957','#5ca17e'][i%8]+' '+(i*100/options.length)+'% '+((i+1)*100/options.length)+'%').join(',')+')';const panel=screen.querySelector('.tag-league');panel.classList.add('league-show','league-roulette','league-roulette-upgrade');if(chosen.length===3)panel.classList.add('league-triple-roulette');panel.style.setProperty('--league-top',Math.max(0,screen.getBoundingClientRect().top)+'px');
      on('leagueNext',()=>{const button=screen.querySelector('#leagueNext'),wheel=screen.querySelector('#leagueWheel');let previous=0;button.textContent='抽選中…';
        const spin=n=>{if(own!==ticket||!league)return;const winner=options.indexOf(chosen[n]),rotation=1800*(n+1)-winner*step-step/2;api.beep(620+n*150,120,.025);
          const reveal=()=>{if(own!==ticket||!league||!wheel.isConnected&&typeof wheel.isConnected==='boolean')return;wheel.style.transform=`rotate(${rotation}deg)`;screen.querySelectorAll('[data-roulette-option]').forEach((el,i)=>el.classList.toggle('selected',chosen.slice(0,n+1).includes(options[i])));screen.querySelector('#roulettePicks').innerHTML=chosen.slice(0,n+1).map((key,i)=>`<b>${chosen.length===3?'GAME '+String.fromCharCode(65+i):(i+1)+'種目目'} · ${esc(gameTitle(key))}</b>`).join('');screen.querySelector('#rouletteCall').textContent='決定！ '+gameTitle(chosen[n]);api.beep(1250,200,.03);previous=rotation;
            if(n+1<chosen.length){later(()=>spin(n+1),550);return;}button.disabled=false;button.textContent=chosen.length>1?chosen.length+'種目の担当を決める →':'このゲームで勝負！ →';on('leagueNext',()=>{descriptor.rouletteShown=true;save();done();});};
          const animation=wheel.animate?.([{transform:`rotate(${previous}deg)`},{transform:`rotate(${rotation}deg)`}],{duration:window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?100:2200,easing:'cubic-bezier(.08,.6,.12,1)',fill:'forwards'});if(animation){animations.add(animation);animation.finished.then(()=>{animations.delete(animation);reveal();},()=>{});}else reveal();};spin(0);
      });
    }
    function tripleRound(descriptor){
      const own=ticket,rows=descriptor.active.map(team),progress=descriptor.progress||(descriptor.progress={assignments:{},gameScores:{},completed:[],confirmed:[]});let choosing=0,stage=0;
      const valid=()=>own===ticket&&!!league,assignments=progress.assignments,gameScores=progress.gameScores;progress.confirmed=progress.confirmed||[];
      function playNext(){
        if(!valid())return;while(progress.completed.includes(stage))stage++;
        if(stage===3){const points=rules.triplePoints(rows,descriptor.choices,assignments,gameScores,league.schedule.tournamentPool||undefined);results(rules.submit(league,points,{...descriptor,assignments,gameScores}));return;}
        const i=stage,key=descriptor.choices[i],selected=rows.map(t=>({...t,members:[assignments[t.id][i]]}));
        const run=()=>{if(!valid())return;runGame(key,selected,{...descriptor,subGame:String.fromCharCode(65+i),scoreMultiplier:i===2?3:2},scores=>{
          if(!valid()||progress.completed.includes(i))return;
          for(const t of rows){const value=scores[assignments[t.id][i]];if(!Number.isFinite(value)||value<0||value>100)throw Error('Invalid triple game result');}
          for(const t of rows){gameScores[t.id]=gameScores[t.id]||[null,null,null];gameScores[t.id][i]=scores[assignments[t.id][i]];}
          progress.completed.push(i);save();stage++;playNext();
        });};
        if(selected.every(t=>t.members.every(id=>member(id).cpu))){run();return;}
        announce('GAME '+String.fromCharCode(65+i)+' · '+gameTitle(key),`この種目の担当選手が挑戦！<br>${i===2?'300':'200'}点満点。3種目合計でチーム最大700pt。`,[],run,'next-game');
      }
      function choose(){
        if(!valid())return;
        while(choosing<rows.length){const t=rows[choosing],ids=assignments[t.id];if(progress.confirmed.includes(t.id)&&ids?.length===3&&ids.every(id=>t.members.includes(id))){choosing++;continue;}
          if(t.members.every(id=>member(id).cpu)){assignments[t.id]=descriptor.choices.map(()=>t.members[Math.floor(Math.random()*2)]);progress.confirmed.push(t.id);choosing++;save();continue;}break;
        }
        if(choosing===rows.length){announce('GAME 10 · 3種目の担当決定！','GAME A → B → Cの順に挑戦。<br>担当者が獲得したポイントをチームに合算！',[],playNext,'next-game');return;}
        const t=rows[choosing],ids=assignments[t.id]||(assignments[t.id]=[null,null,null]);
        draw('GAME 10 · 担当を選ぼう',`<p class="triple-team-name">${esc(t.name)}</p><p class="triple-help">各ゲームをどちらがプレイする？<br>同じ人が複数担当OK · A・Bは200点 / Cは300点満点</p><div class="triple-assignments">${descriptor.choices.map((key,i)=>`<section><h2><b>GAME ${String.fromCharCode(65+i)}</b><span>${esc(gameTitle(key))}</span></h2><div>${t.members.map((id,j)=>`<button type="button" data-triple-game="${i}" data-triple-player="${j}" aria-pressed="${ids[i]===id}">${picture(member(id))}<span><small>PLAYER ${String.fromCharCode(65+j)}${member(id).cpu?' · CPU':''}</small><b>${esc(member(id).name)}</b></span></button>`).join('')}</div></section>`).join('')}</div><button id="tripleConfirm" class="primary" ${ids.every(Boolean)?'':'disabled'}>この担当で決定</button>`);
        const panel=screen.querySelector('.tag-league');panel.classList.add('league-triple-selection');panel.style.setProperty('--league-top',Math.max(0,screen.getBoundingClientRect().top)+'px');
        screen.querySelectorAll('[data-triple-game]').forEach(b=>b.onclick=()=>{if(!valid())return;const i=Number(b.dataset.tripleGame);ids[i]=t.members[Number(b.dataset.triplePlayer)];screen.querySelectorAll('[data-triple-game]').forEach(el=>el.setAttribute('aria-pressed',String(ids[Number(el.dataset.tripleGame)]===t.members[Number(el.dataset.triplePlayer)])));screen.querySelector('#tripleConfirm').disabled=!ids.every(Boolean);save();});
        on('tripleConfirm',()=>{if(!ids.every(Boolean))return false;progress.confirmed.push(t.id);choosing++;save();choose();});
      }
      choose();
    }
    function representativeRound(descriptor){
      const own=ticket,rows=descriptor.active.map(team),progress=descriptor.progress||(descriptor.progress={representatives:{}}),chosen=progress.representatives;let index=0;
      const valid=()=>own===ticket&&!!league;
      function choose(){if(!valid())return;while(index<rows.length&&chosen[rows[index].id])index++;if(index===rows.length){announce('代表選手、出場！','各タッグ1名だけ挑戦。代表の得点がチーム点になります。'+(descriptor.multiplier===2?'今回は2倍・チーム最大200pt。':'チーム最大100pt。'),[],()=>{if(!valid())return;runGame(descriptor.key,rows.map(t=>({...t,members:[chosen[t.id]]})),descriptor,scores=>{if(!valid())return;const points={};rows.forEach(t=>t.members.forEach(id=>points[id]=id===chosen[t.id]?scores[id]:0));results(rules.submit(league,points,{...descriptor,representatives:{...chosen}}));});},'next-game');return;}
        const t=rows[index],pick=id=>{chosen[t.id]=id;save();index++;choose();};if(t.members.every(id=>member(id).cpu)){pick(t.members[Math.floor(Math.random()*t.members.length)]);return;}
        draw('代表を1名選ぼう',cards([t.id])+`<p>${esc(gameTitle(descriptor.key))} · 相棒と相談して代表を決定。選ばれた1名だけが挑戦します。</p><div class="league-choice-games">${t.members.map((id,i)=>`<button id="leagueRep${i}" class="primary">${picture(member(id))}${esc(member(id).name)}${member(id).cpu?'（CPU）':''}</button>`).join('')}</div>`);const panel=screen.querySelector('.tag-league');panel.classList.add('league-selection','league-representative');panel.style.setProperty('--league-top',Math.max(0,screen.getBoundingClientRect().top)+'px');t.members.forEach((id,i)=>on('leagueRep'+i,()=>pick(id)));
      }choose();
    }
    function runRound(key,rows,descriptor,done){
      if(!['minorityMob','focusBombMob'].includes(key)){runGame(key,rows,descriptor,done);return;}
      const own=ticket;
      window.MobLeagueEvents.run({key,mode:'tag',teamVote:key==='minorityMob',screen,esc,beep:api.beep,clear:api.clear,top:api.top,
        valid:()=>ticket===own&&!!league,
        entrants:rows.flatMap(t=>t.members.map(id=>({...member(id),team:t.name,teamId:t.id}))),
        done:scores=>{if(ticket===own&&league)done(scores);}});
    }
    function choiceRound(descriptor){
      const progress=descriptor.progress||(descriptor.progress={points:{},assignments:{},completed:[]});const own=ticket,points=progress.points,assignments=progress.assignments,rows=descriptor.active.map(team),tasks=descriptor.key==='teamChoice'?rows.map(t=>({team:t,members:t.members})):rows.flatMap(t=>t.members.map(p=>({team:t,members:[p]})));let choosing=0,playing=0;
      const valid=()=>ticket===own&&!!league;
      function runNext(){if(!valid())return;while(playing<tasks.length&&progress.completed.includes(tasks[playing].members.join('|')))playing++;if(playing===tasks.length){results(rules.submit(league,points,{...descriptor,selections:assignments}));return;}const task=tasks[playing++],key=assignments[task.members[0]];
        const run=()=>runGame(key,[{...task.team,members:task.members}],descriptor,scores=>{if(!valid())return;task.members.forEach(p=>points[p]=scores[p]);progress.completed.push(task.members.join('|'));save();runNext();});
        if(task.members.every(p=>member(p).cpu)){run();return;}
        announce(gameTitle(key),`${task.team.name} · ${task.members.map(p=>esc(member(p).name)).join(' ＆ ')}<br>選んだ種目で挑戦！ ${descriptor.multiplier===2?'今回の獲得ポイントは2倍！':'どの種目も100点満点。同じラウンドの成績として集計します。'}`,[task.team.id],run,'next-game');
      }
      function chooseNext(){if(!valid())return;while(choosing<tasks.length&&tasks[choosing].members.every(p=>assignments[p]))choosing++;if(choosing===tasks.length){announce('選択完了！ チャレンジ開始',`全員の出場種目が決定！<br>${descriptor.multiplier===2?'運を味方に、2倍ポイントをつかめ！':'相棒とは別の舞台で、タッグの得点を積み上げよう！'}`,[],runNext,'next-game');return;}
        const task=tasks[choosing++],used=['individualChoice','pairedChoice'].includes(descriptor.key)?task.team.members.map(p=>assignments[p]).filter(Boolean):[],options=descriptor.choices.filter(k=>!used.includes(k));
        const pick=key=>{task.members.forEach(p=>assignments[p]=key);save();chooseNext();};
        if(task.members.every(p=>member(p).cpu)){pick(options[Math.floor(Math.random()*options.length)]);return;}
        draw(`GAME ${descriptor.round} · 種目を選ぼう`,`${cards([task.team.id])}<h2>${task.members.map(p=>esc(member(p).name)).join(' ＆ ')}</h2><p>${['individualChoice','pairedChoice'].includes(descriptor.key)?'プレイヤーごとに1種目選択。同じチームの相棒が選んだ種目は選べません。':'チームの2人が同じ種目に挑戦。獲得点は2倍です。'}</p><div class="league-choice-games">${descriptor.choices.map((k,i)=>`<button id="leagueChoice${i}" class="primary" ${used.includes(k)?'disabled':''}>${esc(gameTitle(k))}${used.includes(k)?'（相棒が選択済み）':''}</button>`).join('')}</div>`);
        const panel=screen.querySelector('.tag-league');panel.classList.add('league-selection');panel.style.setProperty('--league-top',Math.max(0,screen.getBoundingClientRect().top)+'px');
        descriptor.choices.forEach((k,i)=>{if(!used.includes(k))on('leagueChoice'+i,()=>pick(k));});
      }
      announce(`GAME ${descriptor.round} · ${descriptor.multiplier===2?'POINTS ×2':'CHOICE CHALLENGE'}`,`${descriptor.key==='individualChoice'&&descriptor.choices.length===2?'ルーレット2種・分担チャレンジ':gameTitle(descriptor.key)}<br>${descriptor.choices.map(k=>esc(gameTitle(k))).join(' ／ ')}<br>${['individualChoice','pairedChoice'].includes(descriptor.key)?'今回は各プレイヤーが好きな種目を選べます。相棒との重複はできません！':'チームで選ぶ運命の勝負。2倍ポイントで順位を動かせ！'}`,[],chooseNext,descriptor.multiplier===2?'bonus':'next-game');
    }
    function celebrate(id,done){
      const own=ticket,t=team(id),portrait=portraits(id);
      const podium=window.MobPresentation?.podium?.({tone:'tag',caption:'タッグバトルリーグ',name:t.name,portraits:portrait,note:'点灯から、ついに王者へ！'})||`<div class="champion-arena"><div class="champion-podium">${portrait}<strong>1</strong></div><h2>${esc(t.name)}</h2></div>`;
      draw('タッグ優勝！',`${podium}<button id="championContinue" class="primary mob-showtime__key">優勝を祝って次へ →</button>`);
      const panel=screen.querySelector('.tag-league');panel.classList.add('league-champion-cinema');api.beep(1320,450,.04);let completed=false;
      const finish=()=>{if(completed||own!==ticket||!league)return;completed=true;done();};
      on('championContinue',finish);
      const motionOff=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||panel.ownerDocument?.documentElement?.dataset.partyMotion==='off';
      later(finish,motionOff?2500:5000);
    }
    function results({event,record},openingShown=false){
      league.pendingRound=null;league.pendingResult={event,record};save();
      if(event.type==='champion'&&league.celebratedChampion!==event.ids[0]){celebrate(event.ids[0],()=>{league.celebratedChampion=event.ids[0];save();announce('CHAMPIONS！',esc(team(event.ids[0]).name)+'！<br>最後まで戦った全タッグにも、大きな拍手です！',event.ids,()=>results({event,record},true),'champions');});return;}
      if(!openingShown&&event.type!=='champion'){
        const resume=()=>results({event,record},true);
        const ignition=()=>{if(event.type==='round'&&event.ids.length)announce('MATCH POINT · 点灯！',`${league.threshold}点突破です！ 優勝へのランプが点灯です！<br>次のゲームから1位で優勝です！`,event.ids,resume,'ignition');else resume();};
        if(event.type==='qualified'){reveal(event.ids,`予選突破・${event.ids.length}チーム発表！`,'決勝への切符を手にしたタッグの発表です！',resume);return;}
        if(event.type==='finalists'){reveal(event.wildcards,'敗者復活・2チーム決定！','最後の切符をつかんだ2組は、こっちらです！',resume);return;}
        if(event.type==='cutoff'){
          const overtime=()=>announce('ボーダー同点！ 延長戦！',`残る${event.slots}枠は、反射神経勝負で決定！<br>同点が続けば再戦。延長戦の得点だけで決着をつけます！`,event.ids,resume,'suspense');
          if(record.phase!=='cutoff'&&league.cut.kept.length)reveal(league.cut.kept,'進出確定チーム発表！','まずは通過を決めたタッグを発表！ 最後の枠はまだ決まっていません。',overtime);else overtime();return;
        }
        if(['final','championship'].includes(record.phase)&&(record.litBefore.length||record.phase==='championship')){
          announce('さあ、これで決まるのか！？','王座をつかむタッグは現れたですか！？<br>最後まで目が離せないです！',[],()=>{
            if(event.type==='champion')announce('CHAMPION!!','優勝決定！ '+team(event.ids[0]).name+'！<br>これで全試合終了です。王者に大きな拍手を！',event.ids,resume,'champions');
            else announce('勝負はまだ続きます！！',event.type==='championship'?'点灯チームが同点首位！<br>このタッグだけで優勝決定戦へ！':'今回は優勝決定ならずです・・！<br>次の勝負で王座をつかむのは誰ですか！？',event.type==='championship'?event.ids:[],ignition,'continuing');
          },'suspense');return;
        }
        if(event.type==='round'&&event.ids.length){ignition();return;}
      }
      const ids=record.active,cut=record.phase==='qualifier'?(league.directSlots||8):record.phase==='repechage'?(league.revivalSlots||2):0;
      const teamRows=total=>[...ids].sort((a,b)=>(total[b]||0)-(total[a]||0));
      const rows=(total,round)=>teamRows(total).map((id,i)=>{
        const border=cut&&!round&&i===cut-1,qualified=cut&&!round&&(record.summary?(event.wildcards||event.ids).includes(id):teamRows(record.totals).slice(0,cut).includes(id)),pts=total[id]||0;
        const tied=!record.summary&&cut&&!round&&teamRows(total)[cut]&&(total[teamRows(total)[cut-1]]||0)===(total[teamRows(total)[cut]]||0)&&pts===(total[teamRows(total)[cut-1]]||0);
        return `<article class="league-rank ${qualified?'qualified':''} ${border?'league-border':''} ${record.phase==='final'&&(record.totals[id]||0)>=league.threshold?'league-lit':''}"><b>${teamRows(total).findIndex(t=>(total[t]||0)===pts)+1}</b><div>${portraits(id)}<strong>${team(id).name}${record.phase==='final'&&(record.totals[id]||0)>=league.threshold?' 💡 点灯':''}</strong><small>${team(id).members.map(p=>round&&record.representatives?`${esc(member(p).name)}${record.representatives[id]===p?'（代表） '+(record.points[p]||0)+'pt':'（応援）'}`:`${esc(member(p).name)}${round&&record.selections?.[p]?'（'+esc(gameTitle(record.selections[p]))+'）':''} ${round?record.points[p]||0:record.personal[p]||0}${round&&record.rankDetails?.[id]?'点':'pt'}`).join(' ＋ ')}</small>${round&&record.assignments?.[id]?`<small class="triple-result-details">${record.assignments[id].map((p,i)=>`${String.fromCharCode(65+i)}: PLAYER ${String.fromCharCode(65+team(id).members.indexOf(p))} ${record.gameScores[id][i]*record.multiplier*(i===2?1.5:1)}pt`).join(' / ')}</small>`:''}${!round&&record.phase==='final'&&league.finalCarryover?.[id]?`<em>予選順位ボーナス +${league.finalCarryover[id]}pt</em>`:''}${record.summary&&qualified?`<em>✓ 決勝進出 · 持ち越し ${league.finalCarryover?.[id]||0}pt</em>`:''}${tied?'<em>ボーダー同点・延長対象</em>':''}</div><strong>${pts}${round&&record.rankDetails?.[id]?'点':'pt'}</strong>${border?`<footer>── ${cut}チーム通過ボーダー ──</footer>`:''}</article>`;
      }).join('');
      const individual=total=>ids.flatMap(id=>team(id).members).sort((a,b)=>(total[b]||0)-(total[a]||0)).map((p,i)=>`<article class="league-rank"><b>${ids.flatMap(id=>team(id).members).filter(id=>(total[id]||0)>(total[p]||0)).length+1}</b><div>${picture(member(p))}<strong>${esc(member(p).name)}</strong><small>${member(p).cpu?'CPU':'P'+member(p).no}</small></div><strong>${total[p]||0}pt</strong></article>`).join('');
      const cutoffRows=teamRows(record.totals),borderText=cut?`通過ボーダー ${cut}位 · ${team(cutoffRows[cut-1]).name} ${record.totals[cutoffRows[cut-1]]||0}pt`:record.phase==='final'?`点灯チーム ${ids.filter(id=>(record.totals[id]||0)>=league.threshold).length} / ${ids.length} · ${league.threshold}ptで点灯`:record.phase==='cutoff'?'延長戦の得点だけで通過枠を決定':'点灯済みタッグの優勝決定戦';
      const rankedRound=!record.summary&&ids.some(id=>record.rankDetails?.[id]);
      const playerBreakdown=rankedRound?ids.filter(id=>record.rankDetails[id]&&team(id).members.some(p=>!member(p).cpu)).map(id=>{
        const {rank,rankPoints,earned}=record.rankDetails[id];
        const pair=team(id).members.map(p=>({name:esc(member(p).name),bonus:rules.scoreBonus(record.points[p]||0)}));
        const title=pair.map(p=>p.name).join(' ＆ ');
        return `<section class="league-player-breakdown" aria-label="${title}の獲得ポイント内訳">
          <div class="league-breakdown-head">${portraits(id)}<div><small>PLAYER TEAM · 獲得ポイント内訳</small><h2>${title}</h2></div></div>
          <dl class="league-breakdown-ledger">
            <div><dt>2人のゲーム得点</dt><dd><strong>${record.teamPoints[id]}</strong>点</dd></div>
            <div><dt>このゲームで<strong>${rank}位</strong> · 順位ポイント</dt><dd><strong>+${rankPoints}</strong>pt</dd></div>
            <div class="league-breakdown-bonus"><dt>点数ボーナス</dt><dd>${pair.map(({name,bonus})=>`<span>${name} <b>+${bonus}pt</b></span>`).join('')}</dd></div>
          </dl>
          <div class="league-breakdown-total"><span>このゲームで合計</span><strong>${earned}<small>pt</small></strong><span>獲得！</span></div>
          ${['cutoff','championship'].includes(record.phase)?'<p class="league-breakdown-note">決着戦のため、総合ポイントには加算されません。</p>':''}
        </section>`;
      }).join(''):'';
      const pages=[['今回のチーム順位',rows(record.teamPoints,true)],['ステージチーム総合',rows(record.totals,false)]];let page=record.summary?1:0;
      const show=()=>{const [title,body]=pages[page];draw(title,`<div class="ranking-scope ${page===0?'round':'overall'}"><small>${page===0?'THIS GAME / ROUND RESULT':'STAGE TOTAL / OVERALL'}</small><strong>${page===0?'このゲームだけの順位':phaseLabel(record.phase)+'の総合順位'}</strong><span>${page===0?(rankedRound?'表は2人のゲーム得点順':'今回獲得したポイントのみ'):'このステージで獲得した累計ポイント'}</span></div><p>${record.summary?phaseLabel(record.phase)+' · CPU自動集計 / 全'+record.simulatedRounds+'戦':phaseLabel(record.phase)+' · GAME '+record.round+' / '+gameTitle(record.key)}${record.multiplier===2?' / 2倍ポイント':record.winnerBonus?' / 個人1位のみ2倍':''}</p>${page===1?`<p class="league-live">${record.phase==='final'?`${league.threshold}点で点灯。その次のゲーム以降の1位で優勝！`:cut?`上位${cut}チームが通過！ ボーダー同点は延長戦。`:''}</p><aside class="league-cutline">${borderText}</aside>`:''}${page===0?playerBreakdown:''}<div class="league-ranks mob-showtime__results-list">${body}</div><button id="leagueNext" class="primary league-continue mob-showtime__key">${record.summary?'確認して大会を進める →':(page+1)+' / 2 · タップして次へ →'}</button>`);on('leagueNext',()=>{if(++page<pages.length){if(page===1)announce('総合順位 発表！',phaseLabel(record.phase)+'で積み重ねた合計ポイントです！<br>順位の動きにも注目です！',[],show,'standings');else show();}else after(event);});};if(record.summary){show();return;}announce(record.summary?'総合順位 発表！':`GAME ${record.round} 結果発表！`,record.summary?'プレイヤー不在の全試合を集計したです！':esc(gameTitle(record.key))+'の勝負、お疲れさまです！',[],show,record.summary?'standings':'round');
    }
    function after(event){
      if(fast()){play();return;}
      if(event.type==='qualified')announce('敗者復活戦！ 残る切符は'+(league.revivalSlots||2)+'枚' ,'ここからは敗者復活3ゲームマッチです！<br>予選ポイントはゼロからです！<br>ここから逆転へレッツゴー！です！',league.active,play);
      else if(event.type==='finalists')announce('決勝リーグ！',`${event.ids.length}チームの最終決戦です！<br>予選直行組は順位ボーナス、復活組は0点からです！<br>600点で点灯、その次の1位で優勝です！<br>点灯タッグが同点首位なら優勝決定戦です！`,event.ids,play);
      else if(event.type==='cutoff')play();
      else if(event.type==='championship')announce('同点1位！ 優勝決定戦！','点灯済みの同点首位だけが残った！ ランダムゲームで単独1位が決まるまで決戦を続けます！',event.ids,play);
      else if(event.type==='champion')champion(event.ids[0]);
      else play();
    }
    function champion(id){
      const finalists=league.history.filter(r=>r.phase==='final').at(-1),finalIds=finalists?.active||[];
      const awardHistory=rules.awardRounds(league.history);
      const awardProfiles=core.awardStats(players,awardHistory.map(r=>r.representatives?{...r,rawPoints:Object.fromEntries(Object.entries(r.rawPoints||r.points).filter(([id])=>Object.values(r.representatives).includes(id)))}:r),key=>({key,title:gameTitle(key)}));
      const stats=players.map(p=>{
        const played=awardHistory.filter(r=>r.points[p.id]!==undefined&&(!r.representatives||Object.values(r.representatives).includes(p.id))),raw=played.map(r=>r.rawPoints?.[p.id]??r.points[p.id]/r.multiplier);
        const sum=filter=>played.filter(filter).reduce((n,r)=>n+r.points[p.id],0);
        return {p,played:played.length,total:sum(()=>true),best:Math.max(0,...raw),average:Math.round(raw.reduce((n,v)=>n+v,0)/Math.max(1,raw.length)),perfect:raw.filter(v=>v===100).length,consistent:raw.filter(v=>v>=70).length,wins:played.filter(r=>r.points[p.id]===Math.max(...Object.values(r.points))).length,recovery:sum(r=>r.phase==='repechage'),final:sum(r=>r.phase==='final'),tag:sum(r=>rules.TAG.includes(r.key)),death:sum(r=>r.key==='deathGameChallenge'),bonus:sum(r=>r.multiplier===2),choice:sum(r=>r.choiceRound||['individualChoice','pairedChoice'].includes(r.key)),luck:sum(r=>r.key==='teamChoice'),support:played.filter(r=>r.points[p.id]>0&&r.points[p.id]<=r.points[league.teams.find(t=>t.members.includes(p.id))?.members.find(id=>id!==p.id)]).length,comeback:Math.max(0,(raw.at(-1)||0)-(raw[0]||0))};
      }).filter(s=>s.played);
      const awards=[['MVP','大会を通して、最も多くのポイントを積み上げた選手！','total','pt'],['大健闘賞','決勝には届かなくても、その活躍は輝いていた！','total','pt',s=>!finalIds.some(t=>team(t).members.includes(s.p.id))],['ベストプレイ賞','一戦で見せた最高のパフォーマンス！','best','pt'],['パーフェクト賞','100点を最も多く記録した選手！','perfect','回'],['安定感抜群賞','70点以上を最も多く積み重ねた選手！','consistent','回'],['個人首位賞','一戦ごとの個人1位を最も多く獲得！','wins','回'],['ハイアベレージ賞','倍率を除く1試合平均点のトップ！','average','pt'],['タッグの達人賞','タッグ専用ゲームで最も得点した選手！','tag','pt'],['サバイバル賞','デスゲームで最も得点を積んだ選手！','death','pt'],['勝負強さ賞','ポイント2倍の勝負どころで大活躍！','bonus','pt'],['敗者復活の立役者','敗者復活3ゲームマッチを盛り上げた選手！','recovery','pt'],['決勝の主役賞','決勝の舞台で最も多くのポイントを獲得！','final','pt'],['選択の名手賞','自分で選んだ種目で最高の記録を残した選手！','choice','pt'],['勝利の女神賞','サイコロ・スロットの選択勝負で輝いた選手！','luck','pt'],['相棒サポート賞','相棒と共に得点を重ね、チームを支えた選手！','support','回'],['大躍進賞','初戦から最終出場戦へ、最も得点を伸ばした選手！','comeback','pt']];
      stats.forEach(s=>Object.assign(s,awardProfiles.find(a=>a.p.id===s.p.id)));
      awards.splice(3,0,['頭脳王','頭脳系種目の基礎得点合計トップ！','brain','pt'],['スポーツ王','スポーツ系種目の基礎得点合計トップ！','sport','pt'],['怪力王','力を競う種目の基礎得点合計トップ！','power','pt']);
      const awarded=new Set();const slides=awards.flatMap(([title,text,key,unit,filter=()=>true])=>{
        if(key==='best'){const winners=core.bestPlayWinners(stats);winners.forEach(s=>awarded.add(s.p.id));return winners.length?[{title,text:'100点達成者から最大2名。満点の希少性・他選手との差を優先し、満点回数・基礎平均点で厳選！',value:100,unit,winners}]:[];}
        const specialist=['brain','sport','power'].includes(key),eligible=stats.filter(filter),fresh=eligible.filter(s=>!awarded.has(s.p.id)&&s[key]>0),pool=title==='MVP'||specialist?eligible:fresh.length?fresh:eligible,best=Math.max(0,...pool.map(s=>s[key]));if(!best)return [];const winners=pool.filter(s=>s[key]===best);winners.forEach(s=>awarded.add(s.p.id));return [{title,text:title==='MVP'||specialist?text:(fresh.length?'未受賞の選手から選出。<br>':'')+text,value:best,unit,winners}];
      });
      function finalResults(){const totals=finalists?.totals||{},ids=[id,...finalIds.filter(t=>t!==id).sort((a,b)=>(totals[b]||0)-(totals[a]||0))];draw('最終結果',`<p>優勝は点灯後の勝利で決定。ほかの決勝進出チームは決勝累計点順です。</p><div class="league-ranks mob-showtime__results-list">${ids.map((t,i)=>`<article class="league-rank"><b>${i===0?'優勝':i+1}</b><div>${portraits(t)}<strong>${team(t).name}</strong></div><strong>${totals[t]||0}pt</strong></article>`).join('')}</div><button id="leagueHome" class="primary mob-showtime__key">優勝記念へ →</button>`);on('leagueHome',wallpaperChoice);}
      function wallpaperChoice(){const members=team(id).members.map(member),open=()=>window.MobCollectibles.wallpaper({screen,esc,members,teamName:team(id).name,done:()=>{finishLeague();}});if(!window.MobCollectibles){finishLeague();return;}if(members.some(p=>!p.cpu)){open();return;}draw('王者の記念コレクション',`${cards([id])}<p>優勝チームの壁紙とカードをデザインして、両方保存できます。</p><button id="leagueWall" class="primary">壁紙・カードを作る</button><button id="leagueSkip" class="secondary">スキップする</button>`);on('leagueWall',open);on('leagueSkip',()=>{finishLeague();});}
      function personalFinal(){draw('大会最終・個人総合順位',`<p>全ステージの獲得ポイントを合計。全選手の挑戦を、ここで振り返ります。</p><div class="league-ranks mob-showtime__results-list">${[...stats].sort((a,b)=>b.total-a.total).map(s=>`<article class="league-rank"><b>${stats.filter(x=>x.total>s.total).length+1}</b><div>${picture(s.p)}<strong>${esc(s.p.name)}</strong></div><strong>${s.total}pt</strong></article>`).join('')}</div><button id="leagueNext" class="primary league-continue mob-showtime__key">個人賞発表へ →</button>`);on('leagueNext',showAward);}
      let awardIndex=0,winnerPage=0;
      function showAward(){if(awardIndex>=slides.length){finalResults();return;}const a=slides[awardIndex],pageSize=a.title==='MVP'?2:4,visible=a.winners.slice(winnerPage*pageSize,winnerPage*pageSize+pageSize);announce(a.title,a.text,[],()=>{if((winnerPage+1)*pageSize<a.winners.length){winnerPage++;showAward();}else{awardIndex++;winnerPage=0;showAward();}},'award');const body=screen.querySelector('.league-show-body');const deco=window.MobPresentation?.decoration?.({spark:true})||'';
      body.insertAdjacentHTML('beforeend',`<section class="mob-showtime mob-showtime--award mob-showtime__award">${deco}<small class="mob-showtime__caption">個人賞 ${awardIndex+1} / ${slides.length}</small><div class="league-award-winners">${visible.map(s=>`<div>${picture(s.p)}<b>${esc(s.p.name)}</b><strong>${a.value}${a.unit}</strong></div>`).join('')}</div></section>`);
      const next=screen.querySelector('#leagueNext');next.classList.add('mob-showtime__key');
      next.textContent=(winnerPage+1)*pageSize<a.winners.length?'ほかの受賞者を見る →':'次の発表へ →';if(a.title==='MVP'&&window.MobCollectibles){body.querySelector('.league-award-winners').innerHTML=visible.map((s,i)=>`<canvas data-mvp="${i}" class="mvp-card" role="img"></canvas>`).join('');body.querySelectorAll('[data-mvp]').forEach(c=>{const s=visible[Number(c.dataset.mvp)];window.MobCollectibles.card(c,{...s.p,rank:'MVP',total:s.total,perfect:s.perfect,title:'TAG LEAGUE MVP'});});}}
      if(league.celebratedChampion===id)personalFinal();else celebrate(id,personalFinal);
    }
    return {setup,stop,active:()=>!!league&&!league.champion};
  }};
})();
