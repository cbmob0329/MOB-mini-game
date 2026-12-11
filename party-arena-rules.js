(function(root){
  'use strict';
  const RANK_POINTS=[12,8,6,5,4,3,2,1];
  const KING_RANK_POINTS=Object.freeze([10,7,5,3,1]);
  const KING_MODE=Object.freeze({id:'solo20',label:'20人・個人戦',size:1,teams:20});
  const MATCH_POINT=50;
  const kingBonus=v=>v>=100?10:v>=95?7:v>=90?5:v>=80?3:v>=69?1:0;
  const randomGames=typeof module!=='undefined'&&module.exports?require('./party-random-games.js'):root.MobRandomGames;
  const ALLOWED=randomGames.ALLOWED;
  const MODES=[{id:'solo40',label:'ソロ40名',size:1,teams:40},{id:'solo80',label:'ソロ80名',size:1,teams:80},{id:'tag20',label:'タッグ20チーム',size:2,teams:20},{id:'tag40',label:'タッグ40チーム',size:2,teams:40},{id:'crew20',label:'Crew20チーム',size:4,teams:20}];
  const modeSpec=mode=>mode===KING_MODE.id?KING_MODE:MODES.find(m=>m.id===mode);
  const bonus=v=>v>=100?10:v>=90?7:v>=80?5:v>=70?4:v>=60?3:v>=50?2:v>=40?1:0;
  const copy=o=>JSON.parse(JSON.stringify(o));
  function sample(items,n,random=Math.random){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.min(i,Math.floor(random()*(i+1)));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,n)}
  function count(mode,round){const size=modeSpec(mode)?.size;if(!size)throw Error('Unknown mode');return size===4?[4,2,1][(round-1)%3]:size===2?(round%3===0?1:2):1}
  function create(mode,teams,players,tournamentPool){const spec=modeSpec(mode);if(!spec||teams.length!==spec.teams||teams.some(t=>t.members.length!==spec.size)||new Set(teams.flatMap(t=>t.members)).size!==spec.teams*spec.size)throw Error('Invalid entrants');return {version:1,mode,teams:copy(teams),players:copy(players),round:0,totals:Object.fromEntries(teams.map(t=>[t.id,0])),lit:[],pending:null,last:null,champion:null,overtime:null,phase:'draw',...(tournamentPool?{tournamentPool:[...tournamentPool],playedGames:{}}:{})};}
  function prepare(s,random=Math.random){if(s.champion)return null;if(s.pending)return s.pending;const bomb=!!s.overtime&&(s.mode===KING_MODE.id||!s.overtimeBombPlayed);
   const special={choices:['focusBombMob'],selected:['focusBombMob']};
   let draw=bomb?special:s.tournamentPool?randomGames.tournamentDraw(s.tournamentPool,s.playedGames?.main,1,random):randomGames.draw(1,random);
   if(!draw.choices.length){s.overtime=(s.lit.length?s.lit:s.teams.map(t=>t.id));draw=special;}
   const choices=draw.choices,key=draw.selected[0];s.pending={id:s.round+1,choices,key,litBefore:[...s.lit],active:[...(s.overtime||s.teams.map(t=>t.id))],count:count(s.mode,s.round+1),representatives:{},points:{},completed:[],overtime:!!s.overtime};return s.pending;}
  function started(s,p){if(s.pending!==p)return false;p.started=true;return s.tournamentPool?randomGames.recordPlayed(s,'main',p.key):false;}
  function submit(s,id,points){const king=s.mode===KING_MODE.id,p=s.pending;if(!p||p.id!==id||s.champion)throw Error('Round already submitted');const rows=p.active.map(teamId=>{const team=s.teams.find(t=>t.id===teamId),ids=p.representatives[teamId];if(!ids||ids.length!==p.count||new Set(ids).size!==ids.length||ids.some(id=>!team.members.includes(id)))throw Error('Invalid representatives');const members=ids.map(id=>{const raw=points[id];if(!Number.isFinite(raw)||raw<0||raw>100)throw Error('Invalid base score');return{id,raw,bonus:(king?kingBonus:bonus)(raw)}});return{id:teamId,members,base:members.reduce((n,m)=>n+m.raw,0)}}).sort((a,b)=>b.base-a.base);
    rows.forEach(row=>{row.rank=1+rows.filter(r=>r.base>row.base).length;row.rankPoints=(king&&p.overtime)?0:(king?KING_RANK_POINTS:RANK_POINTS)[row.rank-1]||0;row.bonus=(king&&p.overtime)?0:row.members.reduce((n,m)=>n+m.bonus,0);row.earned=p.overtime?0:row.rankPoints+row.bonus;if(!p.overtime)s.totals[row.id]+=row.earned;row.total=s.totals[row.id];row.wasLit=p.litBefore.includes(row.id)});
    const first=rows.filter(r=>r.rank===1),contenders=first.filter(r=>p.overtime||r.wasLit).map(r=>r.id);
    // A tied first with an unlit entrant is not an outright win. A final
    // involves only two or more previously lit entrants tied for first.
    const soleWinner=contenders.length===1&&(!king||first.length===1);
    s.lit=s.teams.filter(t=>s.totals[t.id]>=MATCH_POINT).map(t=>t.id);const newlyLit=s.lit.filter(id=>!p.litBefore.includes(id));
    if(soleWinner){s.champion=contenders[0];s.overtime=null;s.phase='champion'}else if(contenders.length>1){s.overtime=contenders;s.phase='result'}else{s.overtime=null;s.phase='result'}
    started(s,p);
    if(p.key==='focusBombMob'&&p.overtime)s.overtimeBombPlayed=true;s.round=p.id;s.last={id:p.id,key:p.key,rows,newlyLit,overtime:p.overtime,champion:s.champion,tiedContenders:s.overtime};s.pending=null;return s.last;
  }
  function restore(raw,tournamentPool){const s=copy(raw);if(s.version!==1)throw Error('Unknown save');create(s.mode,s.teams,s.players);if(!Number.isInteger(s.round)||s.round<0||s.teams.some(t=>!Number.isFinite(s.totals[t.id])||s.totals[t.id]<0))throw Error('Invalid save');const ids=new Set(s.teams.map(t=>t.id)),members=s.teams.flatMap(t=>t.members);if(s.players.length!==members.length||new Set(s.players.map(p=>p.id)).size!==members.length||members.some(id=>!s.players.some(p=>p.id===id)))throw Error('Invalid players');if((s.pending?.key==='popularGame'||randomGames.RETIRED.includes(s.pending?.key)||s.pending?.choices?.some(k=>randomGames.RETIRED.includes(k)))){s.pending=null;s.phase='draw';}if(tournamentPool){s.tournamentPool=[...tournamentPool];if(!s.playedGames&&s.last?.key)randomGames.recordPlayed(s,'main',s.last.key);
    if(s.pending&&!s.pending.started&&!s.pending.completed.length&&s.pending.key!=='focusBombMob'&&s.pending.choices.some(k=>!tournamentPool.includes(k)||s.playedGames?.main?.includes(k))){s.pending=null;s.phase='draw';}}
    if(s.pending){const p=s.pending;if(p.id!==s.round+1||p.count!==count(s.mode,p.id)||(p.overtime&&p.key==='focusBombMob'?p.choices.length!==1:s.tournamentPool?p.choices.length<1||p.choices.length>5:p.choices.length!==5)||new Set(p.choices).size!==p.choices.length||p.choices.some(k=>!s.tournamentPool?.includes(k)&&!ALLOWED.some(g=>g.key===k)&&!['archeryArcadeMob','firehoseArcadeMob','dontHitMob','popularGame',...(p.overtime&&(s.mode===KING_MODE.id||!s.overtimeBombPlayed)?['focusBombMob']:[])].includes(k))||!p.choices.includes(p.key)||p.active.some(id=>!ids.has(id)))throw Error('Invalid pending round');}return s;}
  const api={RANK_POINTS,KING_RANK_POINTS,KING_MODE,MATCH_POINT,modeSpec,kingBonus,ALLOWED,MODES,bonus,sample,count,create,prepare,started,submit,restore};if(typeof module!=='undefined')module.exports=api;if(root)root.MobArenaRules=api;
})(typeof window==='undefined'?null:window);
