/* Applies illustrated spaces only to presentation screens, never the timed stage. */
(()=>{
  'use strict';
  const root=document.getElementById('screen');
  if(!root)return;
  const venues=[
    ['home','.party-title'],
    ['rewards','.champion-studio,.arena-celebration,.league-award-winners,.league-win-splash,.award-show-v129,.champion,.final-hall-v218'],
    ['game-king','.arena:not(.arena-in-game)'],
    ['tag','.tag-league'],
    ['locker','.character-picker-page'],
    ['library','.party-catalog,#guideBack'],
    ['settings','.party-options'],
    ['join','.party-counts'],
    ['score','.party-results,.ready-card .record-label,.ready-card .big-record,#resultNext,.scene-result-card-v204'],
    ['ready','.ready-wrap,#gameIntroGo,#introStart,.lobby-playlist']
  ];
  let job=0;
  function update(){
    job=0;
    const found=root.classList.contains('gameplay-fit')?null:venues.find(([,sel])=>root.querySelector(sel));
    const key=found?.[0]||'';
    if(root.dataset.venue!==key)root.dataset.venue=key;
  }
  function schedule(){if(!job)job=requestAnimationFrame(update);}
  new MutationObserver(schedule).observe(root,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});
  update();
})();
