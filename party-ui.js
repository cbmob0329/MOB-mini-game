/* Party front end. Match rules and game execution remain in game.js. */
(()=>{
  'use strict';
  const settings={sound:true,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches};
  try{const saved=JSON.parse(localStorage.getItem('mob-party-settings'));for(const key of Object.keys(settings))if(typeof saved?.[key]==='boolean')settings[key]=saved[key];}catch(_){}
  function applySettings(){document.documentElement.dataset.partyMotion=settings.motion?'on':'off';}
  applySettings();
  const {groups,roster,genre,allocateTeams}=window.MobPartyCore;
  function matchesCatalogQuery(game,query){
    const byNumber=query.match(/^((?:game|no\.?|g|#)\s*)?(\d+)$/);
    if(byNumber&&(byNumber[1]||Number(byNumber[2])<=100))return game.catalogNo===Number(byNumber[2]);
    return `${game.catalogNo} ${game.title} ${game.sub}`.normalize("NFKC").toLowerCase().includes(query);
  }
  window.MobPartyUI={settings,create(api){
    const {screen,esc}=api;
    const originals=api.players.map(p=>({...p}));
    let count=1,selected=[],level='ALL',disposeCovers=()=>{};
    const image=(c,cls='')=>`<img class="${cls}" src="${c.img}" alt="${esc(c.name)}" draggable="false">`;
    const on=(id,fn)=>screen.querySelector(`#${id}`).addEventListener('click',fn);
    function draw(html){disposeCovers();screen.innerHTML=`<div class="party-page">${html}</div>`;api.gameTop();}
    function heading(step,title,description){return `<header class="party-heading"><span class="party-eyebrow">${step}</span><h1>${title}</h1><p>${description}</p></header>`;}
    function back(fn,label='戻る'){on('partyBack',fn);}
    const backButton='<button id="partyBack" class="party-back" type="button">← 戻る</button>';
    function home(){window.MobCatalogReturn=null;
      api.players.forEach((p,i)=>(delete p.characterRank,Object.assign(p,originals[i])));
      selected=[];
      draw(`<section class="party-title">
        <div class="party-orbit" aria-hidden="true"></div>
        <span class="party-eyebrow">EVERYONE IS THE MAIN CHARACTER</span>
        <h1><span>MOB</span>PARTY GAME<span class="party-title-star" aria-hidden="true">✦</span></h1>
        <p class="party-tagline">今日は、どんなゲームで遊ぶ？</p>
        <div class="party-cast">${image(roster[0],'party-red')}${image(roster[1],'party-blue')}<span class="party-stage-label">LET’S PARTY!</span></div>
        <div class="party-menu cartridge-menu">
          <section class="mode-group"><h2><span>01</span> すぐ遊ぶ</h2><div class="mode-cards">
            <button id="partySolo" class="party-menu-button solo" type="button"><span class="party-menu-icon" aria-hidden="true"><img src="art/party-mode/solo.svg" alt=""></span><span class="mode-label"><small>01 · SOLO PLAY</small><b>ソロプレイ</b><em>ひとりで記録に挑戦</em></span><span class="mode-arrow" aria-hidden="true">›</span></button>
            <button id="partyMulti" class="party-menu-button multi" type="button"><span class="party-menu-icon" aria-hidden="true"><img src="art/party-mode/multi.svg" alt=""></span><span class="mode-label"><small>02 · MULTI PLAY</small><b>マルチプレイ</b><em>2〜4人・CPUなし</em></span><span class="mode-arrow" aria-hidden="true">›</span></button>
          </div></section>
          <section class="mode-group"><h2><span>02</span> 大会で遊ぶ</h2><div class="mode-cards">
            <button id="partyArena" class="party-menu-button league" type="button"><span class="party-menu-icon" aria-hidden="true"><img src="art/party-mode/game-king.svg" alt=""></span><span class="mode-label"><small>03 · GAME KING</small><b>モブくんはゲーム王</b><em>20人のマッチポイント戦</em></span><span class="mode-arrow" aria-hidden="true">›</span></button>
            <button id="partyLeague" class="party-menu-button league" type="button"><span class="party-menu-icon" aria-hidden="true"><img src="art/party-mode/tag-patty.webp" alt=""></span><span class="mode-label"><small>04 · TAG LEAGUE</small><b>タッグバトルリーグ</b><em>20チーム・2つのルール</em></span><span class="mode-arrow" aria-hidden="true">›</span></button>
          </div></section>
          <button id="partySettings" class="party-settings-link" type="button">⚙ 設定</button>
        </div>
        <footer class="party-footer"><span><b>${api.activeIndices().length}</b> MINI GAMES</span><span>1台で交代プレイ</span><button id="partyGuide">遊び方を見る ↗</button></footer>
      </section>`);
      on('partySolo',()=>{count=1;selectCharacter();});
      on('partyMulti',chooseCount);
      on('partyArena',api.arena);
      on('partyLeague',api.league);
      on('partySettings',showSettings);
      on('partyGuide',api.guide);
    }
    function chooseCount(){
      draw(`${backButton}${heading('01 / PLAYERS','何人で遊ぶ？','CPUなし。1台の端末で交代しながら、人同士で対戦します。')}<div class="party-counts">${[2,3,4].map(n=>`<button data-count="${n}"><span>${n}</span><b>人でプレイ</b></button>`).join('')}</div><p class="party-note">次は、ひとりずつキャラクターを選ぼう。</p>`);
      back(api.home);screen.querySelectorAll('[data-count]').forEach(b=>b.onclick=()=>{count=Number(b.dataset.count);selected=[];selectCharacter();});
    }
    function selectCharacter(){
      window.MobCharacterSelect.show({screen,esc,count,index:selected.length,slots:selected,top:api.gameTop,beep:api.beep,
        back:()=>{if(selected.length){selected.pop();selectCharacter();}else if(count>1)chooseCount();else api.home();},
        confirm:c=>{selected.push(c.id);const p=api.players.find(p=>p.id==='p'+selected.length);p.img=c.img;p.name=c.name;p.characterRank=c.rank;if(selected.length<count)selectCharacter();else openQuickCatalog(count===1);}
      });
    }
    function openQuickCatalog(soloConfirmed){
      api.configure(count,false);library(1);
      if(!soloConfirmed||!settings.motion||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const countPlate=screen.querySelector('.catalog-count');
      if(!countPlate)return;
      const effect=document.createElement('span');
      effect.className='mob-catalog-confirm';
      effect.setAttribute('aria-hidden','true');
      // Draw outside the number face; the original count, artwork and targets are untouched.
      effect.innerHTML='<svg viewBox="0 0 96 72" preserveAspectRatio="none" focusable="false"><g class="mob-fx-top" stroke="#221724" stroke-width="1.6" stroke-linejoin="round"><path fill="#ffe698" d="M-2 13 3 3l6 2L16-6l4 6 12-2-7 6-11 2-5 7-3-3Z"/><path fill="#ff9a63" d="m67 0 13-6 3 5 10 1-4 4-11-1Z"/><path fill="#ffdc8f" d="m95 11 9-7-3 10-5 1z"/></g><g class="mob-fx-bottom" stroke="#221724" stroke-width="1.6" stroke-linejoin="round"><path fill="#ff9a63" d="m-4 62 4 7 11 2-7 3-7-3Z"/><path fill="#ffe698" d="m57 73 13-4 8-9 4 4 8-9-1 7 10-2-8 10-12 2-9 5z"/></g></svg>';
      countPlate.append(effect);
      window.setTimeout(()=>effect.remove(),720);
    }
    function returnToCharacters(){selected.pop();selectCharacter();}
    function library(target,cup=false,restore=null){
      window.MobCatalogReturn=null;
      const indices=!cup&&count===1?api.freeIndices():api.eligibleIndices(),queue=[],randomDraws=[];let selectedGenre=restore?.genre||'すべて',composing=false;
      const genres=['すべて',...new Set(indices.map(i=>genre(api.games[i])))];
      draw(`<header class="catalog-heading">${backButton}<div class="catalog-title"><span>THE MOB COLLECTION</span><h1>${cup?'大会をつくろう':'次は、どれで遊ぶ？'}</h1><p>${cup?('遊ぶ順に'+(target?target+'ゲーム':'1〜50ゲーム')+'を選択。重複もOK。'):'気になるゲームをタップして、遊び方へ。'}</p></div><div class="catalog-count"><b>${indices.length}</b><small>GAMES</small></div></header><div class="catalog-tools"><div class="party-search"><label class="catalog-sr" for="partySearch">ゲーム名・番号・キーワードで検索</label><span aria-hidden="true" class="catalog-search-icon">⌕</span><input id="partySearch" type="search" placeholder="ゲーム名・番号で探す" autocomplete="off"><button id="partySearchClear" aria-label="検索をクリア" hidden>×</button></div><div class="party-genres" role="group" aria-label="ゲームジャンル">${genres.map(name=>`<button data-genre="${name}" aria-pressed="${name===selectedGenre}">${name}<small>${name==='すべて'?indices.length:indices.filter(i=>genre(api.games[i])===name).length}</small></button>`).join('')}</div></div><div class="catalog-results"><b>${cup?'PLAYLIST BUILDER':'PICK YOUR NEXT GAME'}</b><span id="partyFound" role="status"></span></div>${cup?'<section class="party-queue"><div id="partyQueue" aria-live="polite"></div><div class="party-queue-actions"><button id="partyRandomFill">おまかせ</button><button id="partyUndo">ひとつ戻す</button></div><button id="partyLaunch" class="party-primary" disabled>ゲームを選択してください</button></section>':''}<div id="partyGames" class="party-games"></div>`);
      screen.querySelector('.party-page').classList.add('party-catalog');back(returnToCharacters);
      const list=screen.querySelector('#partyGames'),search=screen.querySelector('#partySearch');search.value=restore?.query||'';
      function updateQueue(){if(!cup)return;screen.querySelector('#partyQueue').textContent=queue.length?queue.map((i,n)=>`${n+1}. ${randomDraws[n]?'ルーレットで決定':api.games[i].title}`).join(' / '):'カードをタップしてプログラムに追加';const launch=screen.querySelector('#partyLaunch');launch.disabled=target?queue.length!==target:queue.length===0;launch.textContent=`${queue.length}${target?` / ${target}`:''}ゲーム · このプログラムで進む →`;screen.querySelector('#partyUndo').disabled=!queue.length;list.querySelectorAll('[data-game]').forEach(b=>{const picked=queue.filter(i=>i===Number(b.dataset.game)).length;b.disabled=queue.length>=(target||50);b.setAttribute('aria-pressed',String(picked>0));b.querySelector('.catalog-picked').textContent=picked?'✓ '+picked+'回選択':'';b.querySelector('.catalog-picked').hidden=!picked;});}
      function filter(){disposeCovers();const q=search.value.trim().normalize('NFKC').toLowerCase(),found=indices.filter(i=>{const g=api.games[i];return (selectedGenre==='すべて'||genre(g)===selectedGenre)&&matchesCatalogQuery(g,q);});screen.querySelector('#partySearchClear').hidden=!search.value;screen.querySelector('#partyFound').textContent=`${found.length} / ${indices.length} 件`;list.innerHTML=found.length?found.map(i=>{const g=api.games[i],actor=roster.find(c=>c.id===selected[0])||roster[i%roster.length];return `<button data-game="${i}" class="catalog-game" aria-pressed="false" aria-label="ゲーム${g.catalogNo}：${esc(g.title)}"><span class="catalog-cover" data-cover="${i}" aria-hidden="true"><span class="catalog-number">${g.catalogNo}</span><img src="${actor.img}" alt="" loading="lazy" draggable="false"><span class="catalog-cover-label">${esc(genre(g))}</span><span class="catalog-picked" hidden></span></span><span class="catalog-copy"><b>${esc(g.title)}</b><span class="catalog-description">${esc(g.sub)}</span><em>${cup?'＋ プログラムに追加':'遊び方を見る'} <i aria-hidden="true">↗</i></em></span></button>`;}).join(''):'<div class="party-empty"><b>ぴったりのゲームが見つかりませんでした</b><p>別の名前・番号やカテゴリで探してみよう。</p></div>';list.querySelectorAll('[data-game]').forEach(b=>b.onclick=()=>{const i=Number(b.dataset.game);if(cup){if(queue.length<(target||50)){queue.push(i);randomDraws.push(null);updateQueue();api.beep(660,35,.01);}}else{const context={query:search.value,genre:selectedGenre,scroll:window.scrollY};window.MobCatalogReturn={key:api.games[i].key,back:()=>{api.configure(count,false);library(target,false,context)}};disposeCovers();if(count===1)api.free(i);else api.launch([i]);}});updateQueue();disposeCovers=window.MobSceneArt?.covers(list,api.games,genre)||(()=>{});}
      search.addEventListener('compositionstart',()=>composing=true);search.addEventListener('compositionend',()=>{composing=false;filter()});search.addEventListener('input',()=>{if(!composing)filter()});on('partySearchClear',()=>{search.value='';filter();search.focus()});
      screen.querySelectorAll('[data-genre]').forEach(b=>b.onclick=()=>{selectedGenre=b.dataset.genre;screen.querySelectorAll('[data-genre]').forEach(t=>t.setAttribute('aria-pressed',String(t===b)));filter();});filter();
      if(restore)requestAnimationFrame(()=>window.scrollTo(0,restore.scroll||0));
      if(cup){on('partyUndo',()=>{queue.pop();randomDraws.pop();updateQueue()});on('partyRandomFill',()=>{while(queue.length<(target||10)){const d=window.MobRandomGames.draw(),i=api.games.findIndex(g=>g.key===d.selected[0]);queue.push(i);randomDraws.push(d)}updateQueue()});on('partyLaunch',()=>api.launch([...queue],[...randomDraws]));}
    }
    function showSettings(){
      draw(`${backButton}${heading('SETTINGS','遊びやすさを、自分好みに。','設定はこの端末に保存されます。')}<section class="party-options">${[['sound','効果音','決定音やゲーム中の電子音'],['motion','画面のアニメーション','登場演出やスポットライトの動き']].map(([key,label,desc])=>`<div><span><b>${label}</b><small>${desc}</small></span><button data-setting="${key}" role="switch" aria-label="${label}" aria-checked="${settings[key]}">${settings[key]?'ON':'OFF'}</button></div>`).join('')}</section><p class="party-note" id="partySaveStatus" role="status">音量は端末の音量ボタンでも調整できます。</p>`);
      back(api.home);screen.querySelectorAll('[data-setting]').forEach(b=>b.onclick=()=>{const key=b.dataset.setting;settings[key]=!settings[key];b.setAttribute('aria-checked',String(settings[key]));b.textContent=settings[key]?'ON':'OFF';applySettings();try{localStorage.setItem('mob-party-settings',JSON.stringify(settings));}catch(_){screen.querySelector('#partySaveStatus').textContent='このブラウザでは設定を保存できません。現在の画面には適用されます。';}if(key==='sound'&&settings.sound)api.beep();});
    }
    function otherGames(){
      // Keep the selected portraits and player count while resetting match scores.
      if(!selected.length)return false;
      api.configure(count,false);library(1);return true;
    }
    return {home,otherGames};
  }};
})();
