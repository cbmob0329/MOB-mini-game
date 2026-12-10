/* Shared by the collection score bridge, standalone game and tests. */
((root)=>{
  'use strict';
  const TRAIN_MS=8000, LEAD_MS=3000, MITT_EXTENSION_MS=150, TELEGRAPH_MS=125, MIN_END_SPACING_MS=150;
  const VALUES=Object.freeze([2,4,6,3,5,8,2,7,4,3,9,5,2,6,4,8,3,5,10,4,3,7,2,6,5,8,4,3,9,6]);
  const integer=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const shuffle=(a,r)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
  function plan(seed){
    if(!integer(seed,0,0xffffffff))throw Error('invalid drill seed');
    let z=(seed>>>0)||1;const rnd=()=>{z^=z<<13;z^=z>>>17;z^=z<<5;return (z>>>0)/0x100000000;};
    const points=shuffle(VALUES,rnd);
    let sectors=[],prev=-1;
    const scheduled=points.map((value,id)=>{
      if(!sectors.length){sectors=shuffle([0,1,2,3,4,5,6,7,8],rnd);if(sectors[0]===prev)sectors.push(sectors.shift());}
      const sector=sectors.shift();prev=sector;
      const life=(value>=7?210:value>=5?350:500)+MITT_EXTENSION_MS;
      const from=170+id*252+Math.floor(rnd()*32);
      return {id,value,sector,from,life,dir:rnd()<.5?-1:1};
    });
    // Move only the tail that would cross the bell, maintaining an ordered cadence.
    let latest=TRAIN_MS+MIN_END_SPACING_MS;
    for(let i=scheduled.length-1;i>=0;i--){
      const t=scheduled[i];t.from=Math.min(t.from,TRAIN_MS-t.life,latest-MIN_END_SPACING_MS);latest=t.from;
    }
    const busyUntil=Array(9).fill(-Infinity);
    return scheduled.map(t=>{
      // Extended windows can meet at the shuffle seam. Keep separate tappable lanes.
      const early=t.from-TELEGRAPH_MS;
      const sector=busyUntil[t.sector]<=early?t.sector:busyUntil.findIndex(until=>until<=early);
      const until=t.from+t.life;
      busyUntil[sector]=until;
      return Object.freeze({...t,sector,until});
    });
  }
  const isHittable=(target,t)=>t>=target.from&&t<target.until&&t<TRAIN_MS;
  function positions(target,t,limits){
    const col=target.sector%3,row=Math.floor(target.sector/3);
    const q=clamp((t-target.from)/target.life,0,1);
    return {x:(24+26*col)+target.dir*(q-.5)*(limits?.x??15),
      y:(23+22*row)+Math.sin((q-.5)*Math.PI)*(limits?.y??6)};
  }
  function verify(seed,hits){
    if(!integer(seed,0,0xffffffff)||!Array.isArray(hits)||hits.length>VALUES.length||new Set(hits).size!==hits.length||!hits.every(i=>integer(i,0,VALUES.length-1)))return null;
    const targets=plan(seed);
    return Math.min(100,hits.reduce((n,i)=>n+targets[i].value,0));
  }
  function decision(points){
    if(!integer(points,0,100))throw Error('invalid fight score');
    if(points<=20)return {key:'ko-loss',title:'KO負け',winner:1,duration:6400,finish:5300};
    if(points<=49)return {key:'decision-loss',title:'判定負け',winner:1,duration:7300,finish:null};
    if(points<=69)return {key:'decision-win',title:'判定勝ち',winner:0,duration:7100,finish:null};
    if(points<=89)return {key:'ko-win',title:'KO勝ち',winner:0,duration:5800,finish:4680};
    return {key:'swift-ko',title:'瞬殺KO勝ち',winner:0,duration:3000,finish:2070};
  }
  function exchanges(d){
    const end=d.finish??d.duration-620;
    const ordinary=[670,1290,1930,2520,3150,3790,4410,5100,5750,6410]
      .filter(t=>t<end-470)
      .map((t,i)=>({t,side:i%5===0?0:i%5===1?1:i%5===2?d.winner:i%5===3?1-d.winner:d.winner,move:['jab','straight','jab','hook','upper'][i%5],impact:i%5===1?'guard':i%5===3?'dodge':'hit'}));
    if(d.finish)return [...ordinary,{t:d.finish,side:d.winner,move:'straight',impact:'down'}];
    return ordinary;
  }
  function slotDigit(final,t,index){
    const lock=950+index*320;
    return t>=lock?Number(final[index]):Math.floor(t/(37+index*11)+3*index)%10;
  }
  const api={TRAIN_MS,LEAD_MS,TELEGRAPH_MS,plan,isHittable,positions,verify,decision,exchanges,slotDigit};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  root.MobMiniBoxing=api;
})(globalThis);
