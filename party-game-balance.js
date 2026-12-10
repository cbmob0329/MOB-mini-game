(function(root){'use strict';const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
function clothCap(speed,dx,dy){return Math.round(clamp(100-45*clamp((1200-speed)/700)-20*clamp(Math.abs(dx)/Math.max(dy,125)/.25)-15*clamp((210-dy)/110),0,100));}
function wallTotal(clears,precisionSum){if(clears<=0)return 0;const n=Math.min(6,clears),quality=clamp((precisionSum-23*n)/(2*n));return Math.round(n/6*(95+5*quality));}
function cutPoints(error){return Math.round(clamp(100-Math.abs(error)*8,0,100));}
// Keep the stored 0..9999 timing record compatible with existing results.
function bombPoints(record){return Math.round(100*Math.pow(clamp(record/10000),1.2));}
function spherePoints(kos,othersOut,seconds,timeout=false){return Math.min(95,timeout?65+kos*15:15+kos*20+othersOut*15+Math.floor(seconds/2));}
function mergeAward(level){return [0,0,5,9,15,24,35][level]||0;}
// Small merges still pay, but only the MOB evolution can award a perfect result.
function mergeScore(score,level){return level===6?100:Math.max(score,Math.min(96,score+mergeAward(level)));}
const MERGE_START=Object.freeze([1,1,1,1,2,2,2,3,3,3,3,4]);
function mergeSpawnLevel(random=Math.random){const roll=random();return roll<.62?1:roll<.92?2:3;}
const CARD_RARITIES=Object.freeze(['R','SR','SSR','UR','MOB']);
const CARD_POINTS=Object.freeze({R:5,SR:8,SSR:10,UR:15,MOB:30});
function cardEvent(random=Math.random){const roll=random();return roll<.07?'extra':roll<.073?'mob':roll<.085?'premium':null;}
function cardPack(random=Math.random){
 const event=cardEvent(random);
 const cards=Array.from({length:event==='extra'?7:6},()=>{
  if(event==='mob')return 'MOB';
  const roll=random();
  if(event==='premium')return roll<.5?'MOB':'UR';
  return CARD_RARITIES[roll<.38?0:roll<.62?1:roll<.82?2:roll<.96?3:4];
 });
 return {event,cards,total:Math.min(100,cards.reduce((sum,rarity)=>sum+CARD_POINTS[rarity],0))};
}
function curlStep(stones,dt,width,height){
 for(const a of stones){a.x+=a.vx*dt;a.y+=a.vy*dt;const speed=Math.hypot(a.vx,a.vy),decay=Math.max(0,speed-100*dt)/Math.max(1,speed);a.vx*=decay;a.vy*=decay;for(const axis of ['x','y']){const bound=axis==='x'?width:height;if(a[axis]<16||a[axis]>bound-16){a[axis]=Math.max(16,Math.min(bound-16,a[axis]));a['v'+axis]*=-.6;}}}
 for(let i=0;i<stones.length;i++)for(let j=i+1;j<stones.length;j++){const a=stones[i],b=stones[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);if(d>=32)continue;const nx=d?dx/d:1,ny=d?dy/d:0,push=(32-d)/2;a.x-=nx*push;a.y-=ny*push;b.x+=nx*push;b.y+=ny*push;const v=(a.vx-b.vx)*nx+(a.vy-b.vy)*ny;if(v>0){const impulse=v*.9;a.vx-=impulse*nx;a.vy-=impulse*ny;b.vx+=impulse*nx;b.vy+=impulse*ny;}}
 }
const api={mergeAward,mergeScore,MERGE_START,mergeSpawnLevel,CARD_POINTS,cardEvent,cardPack,curlStep,clothCap,wallTotal,cutPoints,bombPoints,spherePoints};if(typeof module!=='undefined'&&module.exports)module.exports=api;if(root)root.MobGameBalance=api;})(typeof window!=='undefined'?window:null);
