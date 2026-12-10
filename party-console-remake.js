/* MOB Portable: observational presentation. Game timing, score and persistence stay in the existing engines. */
(()=>{
 'use strict';
 const root=document.getElementById('screen');if(!root)return;
 const sels={ending:'.champion,.champion-arena,.festival-champion,.arena-celebration,.tournament-champion-v158,.mcs-champion-v214,.king-podium,.mobcup-final-v201',reward:'.league-award-winners,.party-awards,.award-show-v129',result:'.party-results,.ready-card:has(.record-label),.scene-result-card-v204,.ready-card:has(#kingScoreNext),.mcs-match-end-v214,.mcs-game-result-v214,.triple-result-details'};
 const icons={partySolo:'M15 5a5 5 0 1 0 0 10a5 5 0 1 0 0-10M6 25q1-8 9-8t9 8z',partyMulti:'M10 7a4 4 0 1 0 0 8a4 4 0 1 0 0-8m10 0a4 4 0 1 0 0 8a4 4 0 1 0 0-8M3 25q1-8 7-8t7 8zM17 19q8-6 10 6h-7',partyArena:'M5 18v7h20v-7zM10 18v-7h10v7M13 11V5h4v6',partyLeague:'M4 8h6l9 14h7M4 22h6l9-14h7',partyCrew:'M4 5h9v9H4zM17 5h9v9h-9zM4 17h9v9H4zM17 17h9v9h-9z',partyKingLeague:'M4 7h5v18H4zM12 11h5v14h-5zM20 16h6v9h-6z',partyKing:'M15 5l3 7l8 1l-6 5l2 8l-7-4l-7 4l2-8l-6-5l8-1z',partyTournament:'M4 6h5v4h5v5h5m-15 9h5v-4h5v-5m5 0h7',partyWhiteChallenge:'M15 4l11 6v8l-11 8l-11-8v-8zM15 9v9m0 3v1',partyWorldSeries:'M15 4a11 11 0 1 0 0 22a11 11 0 1 0 0-22m-2 0q-8 11 0 22m4-22q8 11 0 22M4 15h22'};
 const words={ending:'END OF SESSION',reward:'AWARD SHOW',result:'SCORE TICKET'};
 let previous,art,queued=false;
 function home(n){
   if(n.dataset.consoleHome)return;n.dataset.consoleHome='true';
   const lcd=document.createElement('div');lcd.className='console-lcd';
   const lamps=document.createElement('div');lamps.className='console-indicators';lamps.innerHTML='<span><i></i> POWER ON</span><b>MOB PORTABLE</b><span>V11</span>';
   lcd.append(lamps);for(const node of [...n.children])if(node.matches('h1,.party-tagline,.party-cast'))lcd.append(node);n.prepend(lcd);
   art??=window.MobSceneArt?.bitmap('puzzle',760,290)||'';if(art)lcd.style.setProperty('--console-art','url("'+art+'")');
   for(const button of n.querySelectorAll('.party-menu-button')){
     const cap=button.querySelector('.party-menu-icon');if(!cap||cap.querySelector('img'))continue;
     cap.innerHTML='<svg viewBox="0 0 30 30" aria-hidden="true" focusable="false"><path d="'+(icons[button.id]||icons.partySolo)+'" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
   }
 }
 function ticket(node,kind){
   if(node.dataset.consoleStyled||node.closest(".mob-showtime"))return;node.dataset.consoleStyled=kind;
   const band=document.createElement('span');band.className='console-ticket-band';band.setAttribute('aria-hidden','true');band.innerHTML='<i></i> '+words[kind]+' <i></i>';node.prepend(band);
   if(kind==='reward')[...node.querySelectorAll(':scope > section,:scope > article,:scope > div,:scope > canvas')].forEach((p,i)=>{p.classList.add('console-award-arrival');p.style.setProperty('--award-delay',Math.min(i,7)*75+'ms');});
 }
 function redraw(){
   const route=root.firstElementChild;if(!route)return;
   const playing=root.classList.contains('gameplay-fit')||new URLSearchParams(location.search).has('previewGame');
   if(playing)return;
   const title=root.querySelector('.party-title');if(title)home(title);
   for(const [kind,sel] of Object.entries(sels))root.querySelectorAll(sel).forEach(n=>ticket(n,kind));
   if(previous!==route){previous=route;route.classList.add('console-route-arrival');}
 }
 function renderSoon(){if(queued)return;queued=true;requestAnimationFrame(()=>{queued=false;redraw();});}
 const watching=Object.values(sels).join(',');
 new MutationObserver(records=>{if(records.some(r=>r.target===root||[...r.addedNodes].some(n=>n.nodeType===1&&n.matches?.(watching))))renderSoon();}).observe(root,{subtree:true,childList:true});renderSoon();
})();
