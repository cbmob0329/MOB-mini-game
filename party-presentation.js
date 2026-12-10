/* Short result stings and previews rendered by the current game, not saved screenshots. */
(()=>{
  let cancelReveal=()=>{};const observers=[];const dispose=()=>{observers.splice(0).forEach(o=>o.disconnect());};
  const clean=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const tones=['#ffdc81','#73e2da','#f5a4c2','#b4adff'];
  function decoration({spark=false}={}){
    const confetti=spark?'<div class="mob-showtime__spark">'+Array.from({length:16},(_,i)=>`<i style="--i:${i};--angle:${i*22.5}deg;--fly:${-(78+(i*17)%95)}px;--color:${tones[i%tones.length]}"></i>`).join('')+'</div>':'';
    return `<div class="mob-showtime__deco" aria-hidden="true"><div class="mob-showtime__scenery"></div><div class="mob-showtime__beam"></div><div class="mob-showtime__trim"></div>${confetti}</div>`;
  }
  function numeral(value,unit='pt'){
    if(!Number.isFinite(value)||value<0)return '';
    const digits=String(value);
    return `<span class="mob-showtime__score" aria-label="${clean(digits+' '+unit)}">${Array.from(digits,(d,i)=>`<b aria-hidden="true" style="--i:${i}">${clean(d)}</b>`).join('')}<small aria-hidden="true">${clean(unit)}</small></span>`;
  }
  function podium({tone='king',caption='大会優勝',name,portraits,score,note,unit='pt'}){
    const theme=['king','tag','award','score'].includes(tone)?tone:'king';
    return `<section class="mob-showtime mob-showtime--${theme} mob-showtime__end">${decoration({spark:true})}<small class="mob-showtime__caption">${clean(caption)}</small><div class="mob-showtime__portraits">${portraits}</div><h2 class="mob-showtime__sign"><strong>${clean(name)}</strong></h2>${numeral(score,unit)}${note?`<p>${clean(note)}</p>`:''}</section>`;
  }
  function key(button,quiet=false){button?.classList.add('mob-showtime__key');if(quiet)button?.classList.add('mob-showtime__key--quiet');}
  function reveal({title,subtitle='',done,tone='king'}){
    cancelReveal();const panel=document.createElement('div');panel.className=`result-announcement mob-showtime mob-showtime--${tone}`;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');
    panel.innerHTML=decoration({spark:true})+'<div class="mob-showtime__shutter" aria-hidden="true"></div><img class="mob-showtime__reveal-logo" src="art/party-showtime/score-marquee.svg" alt="">';
    const heading=document.createElement('h2');heading.id='mobShowtimeHeading';heading.textContent=title;panel.setAttribute('aria-labelledby',heading.id);panel.append(heading);
    if(subtitle){const detail=document.createElement('p');detail.textContent=subtitle;panel.append(detail);}
    const skip=document.createElement('button');skip.type='button';skip.textContent='結果を見る →';key(skip);panel.append(skip);document.body.appendChild(panel);
    const previous=document.activeElement,instant=window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches||document.documentElement.dataset.partyMotion==='off';
    skip.focus({preventScroll:true});
    let ended=false;const timer=setTimeout(finish,instant?150:1500);
    function stop(){if(ended)return false;ended=true;clearTimeout(timer);panel.remove();return true;}
    function finish(){const connected=panel.isConnected,hadFocus=panel.contains(document.activeElement);if(!stop()||!connected)return;done();if(hadFocus&&document.activeElement===document.body){const next=document.querySelector('#screen button:not([disabled])');(next||previous)?.focus?.({preventScroll:true});}}
    panel.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();finish();}if(e.key==='Tab'){e.preventDefault();skip.focus();}});
    skip.onclick=finish;cancelReveal=stop;
  }
  function preview(key,character,title,esc){
    const sources=Array.from(document.querySelectorAll('script[src],link[rel="stylesheet"]')).map(el=>el.getAttribute('src')||el.getAttribute('href')).join('|');let revision=2166136261;for(const c of sources)revision=Math.imul(revision^c.charCodeAt(0),16777619)>>>0;
    const src='index.html?previewBuild='+revision+'&previewGame='+encodeURIComponent(key)+'&previewCharacter='+encodeURIComponent(character?.id||character?.img||'');
    const poster=window.MobSceneArt?.bitmap(window.MobSceneArt.theme({key,title}),480,480)||'';return `<figure style="--preview-poster:url('${poster}')" class="game-preview" role="img" aria-label="${esc(title)}の現在のゲーム画面"><div class="game-preview-window"><div class="game-preview-poster" aria-hidden="true"><img src="${esc(character?.img||'')}" alt=""><span>GAME PREVIEW</span></div><iframe data-live-preview src="${src}" title="${esc(title)}の画面プレビュー" tabindex="-1" aria-hidden="true" sandbox="allow-scripts allow-same-origin"></iframe></div><figcaption>現在のゲーム本体・素材を使った画面プレビュー</figcaption></figure>`;
  }
  function fitInstructions(screen){
    if(!screen.classList.contains('illustrated-intro'))return;
    const panels=[...screen.querySelectorAll(':scope > .panel')],preview=screen.querySelector(':scope > .game-preview'),start=screen.querySelector('#introStart'),head=screen.querySelector('.game-head');if(!start||!preview||screen.querySelector('.intro-deck'))return;
    const deck=document.createElement('div');deck.className='intro-deck';const tabs=document.createElement('nav');tabs.className='intro-tabs';tabs.setAttribute('aria-label','ゲームの説明');tabs.setAttribute('role','tablist');const footer=document.createElement('div');footer.className='intro-footer';
    const pages=[preview,...panels],labels=['画面',...panels.map((p,i)=>i===0?'遊び方':/SCORE|点|得点/.test(p.querySelector('h3')?.textContent||'')?'採点':'プレイ設定')];let index=0;
    pages.forEach((page,i)=>{page.classList.add('intro-page');page.id='introPage'+i;page.setAttribute('role','tabpanel');page.setAttribute('aria-labelledby','introTab'+i);const button=document.createElement('button');button.id='introTab'+i;button.type='button';button.textContent=labels[i];button.setAttribute('role','tab');button.setAttribute('aria-controls',page.id);button.onclick=()=>show(i);button.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();show((index+(e.key==='ArrowRight'?1:pages.length-1))%pages.length);tabs.children[index].focus()};tabs.appendChild(button);deck.appendChild(page)});
    const context=window.MobCatalogReturn,previewKey=new URL(preview.querySelector('iframe').src,location.href).searchParams.get('previewGame');if(context?.key===previewKey){const back=document.createElement('button');back.id='introBack';back.type='button';back.textContent='←';back.setAttribute('aria-label','ゲーム選択へ戻る');back.onclick=()=>{dispose();screen.classList.remove('illustrated-intro');context.back()};footer.appendChild(back)}footer.appendChild(start);start.textContent='このゲームで遊ぶ →';screen.append(tabs,deck,footer);
    function show(n){index=n;pages.forEach((page,i)=>page.hidden=i!==n);[...tabs.children].forEach((button,i)=>{button.setAttribute('aria-selected',String(i===n));button.tabIndex=i===n?0:-1});deck.dataset.page=String(n);}
    function fit(){if(!screen.isConnected)return;const r=screen.getBoundingClientRect(),height=window.visualViewport?.height||innerHeight,style=getComputedStyle(screen),availableWidth=screen.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight),remaining=height-r.top-(head?.getBoundingClientRect().height||0)-tabs.getBoundingClientRect().height-footer.getBoundingClientRect().height-parseFloat(style.paddingBottom)-parseFloat(style.paddingTop)-28;deck.style.width=Math.max(120,Math.min(availableWidth,remaining))+'px';deck.style.height=deck.style.width;screen.style.setProperty('--intro-top',Math.max(0,r.top)+'px');}
    show(0);const observer=new ResizeObserver(fit);observers.push(observer);observer.observe(screen);if(head)observer.observe(head);fit();
  }
  function mount(screen){dispose();fitInstructions(screen);for(const frame of screen.querySelectorAll('[data-live-preview]')){const host=frame.parentElement,square=!!frame.closest('.intro-deck');const resize=()=>{if(!frame.isConnected){observer.disconnect();return;}const w=host.clientWidth,h=host.clientHeight,fw=640,fh=square?640:360,s=Math.min(w/fw,h/fh);frame.style.cssText=`width:${fw}px;height:${fh}px;left:${(w-fw*s)/2}px;top:${(h-fh*s)/2}px;transform:scale(${s})`;};const observer=new ResizeObserver(resize);observers.push(observer);observer.observe(host);resize();const ready=()=>{try{const doc=frame.contentDocument,world=doc?.querySelector('#screen');if(!world)return;const reveal=()=>{if(world.querySelector('.gameplay-fit,.season-shell,.reaction-zone,canvas')||world.classList.contains('gameplay-fit')){host.dataset.previewReady='true';const first=screen.querySelector('.intro-page.panel'),hint=world.querySelector('[data-hint],.hint');if(first&&hint?.textContent.trim()&&!first.querySelector('.intro-control')){const note=document.createElement('p');note.className='intro-control';const label=document.createElement('small');label.textContent='操作のポイント';const body=document.createElement('b');body.textContent=hint.textContent.trim();note.append(label,body);first.insertBefore(note,first.firstChild);}check.disconnect();}};const check=new MutationObserver(reveal);observers.push(check);check.observe(world,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});reveal();}catch{}};frame.addEventListener('load',ready,{once:true});if(frame.contentDocument?.readyState==='complete')ready();}}
  window.MobPresentation={decoration,numeral,podium,key,reveal,preview,mount,cancel:()=>{cancelReveal();dispose();}};
})();
