import "./score.js?v=dora-tune1";
export const FINISH=10080, BASE=396, STEP=1/120, GRAVITY=1510;
export const terrain=[
 [0,880,400,400],[880,1460,400,334],[1460,1780,334,334],[1780,2180,334,400],[2180,2440,400,400],
 [2700,3550,400,400],[3550,4070,400,433],[4070,4920,433,433],[4920,5280,433,374],[5280,5700,374,374],
 [6040,6680,388,388],[6680,7280,388,324],[7280,7810,324,324],[7810,8240,324,397],[8240,8620,397,397],[9030,11400,388,388]
].map(Object.freeze);
export const pits=Object.freeze([[2440,2700],[5700,6040],[8620,9030]].map(Object.freeze));
export const pads=Object.freeze([{x:4330,force:736},{x:8370,force:757}].map(Object.freeze));
export const floorAt=x=>{
 for(const [a,b,ya,yb] of terrain)if(x>=a&&x<=b)return ya+(yb-ya)*(x-a)/(b-a);
 return x<0?400:null;
}
export function speedAt(x){return 690+Math.min(141,141*Math.max(0,x)/FINISH)}
export const pickupPositions=Object.freeze([
 [420,361],[738,361],[1110,336],[1620,295],[1930,315],
 [2440,276],[2780,347],[3210,274],[3495,177],
 [3880,382],[4430,305],[4660,216],[4990,354],
 [5530,334],[5805,202],[6480,349],[7460,286],[8760,177],
 [205,361],[565,361],[1335,310],[2100,349],[2555,264],[3370,209],[4580,232],[6325,314],[9440,350],
 // New strings of pickups follow the original ground, slopes, pad arcs and pit jumps.
 [118,360],[295,272],[499,215],[650,278],[825,226],[953,248],[1029,237],[1199,200],
 [1430,213],[1518,180],[1720,209],[1835,215],[2014,228],[2240,268],[2345,213],
 [2624,263],[2900,266],[3050,199],[3118,210],[3290,147],[3605,273],[3713,291],
 [3979,280],[4190,278],[4260,314],[4511,278],[4740,148],[4820,247],[5120,229],
 [5310,254],[5650,197],[5950,242],[6150,245],[6600,251],[6900,251],[7070,198],
 [7200,214],[7600,200],[7710,164],[7880,216],[8070,221],[8310,357],[8480,216],
 [8600,235],[8870,198],[9200,240],[9330,262],[9590,243],[9750,270],[9930,233],
 [10078,248],[10270,236],[10410,270]
].map(([x,y])=>Object.freeze([x>9200?Math.round(9200+(x-9200)*(FINISH-9200)/(10560-9200)):x,y])));
export function createRace(){
 return {x:0,y:400,vy:0,jumps:0,buffer:0,grace:0,grounded:true,time:0,phase:'run',land:0,count:0,pads:0,lastPad:-1,wing:0,picked:new Uint8Array(pickupPositions.length)};
}
export function requestJump(s){
 if(s.phase!=='run'||(!s.grounded&&s.y>516))return false;
 if(s.jumps>=2){s.buffer=.115;return false}
 if(!s.grounded&&s.grace===0&&s.jumps===0)s.jumps=1;
 s.jumps++;s.grounded=false;s.grace=0;s.buffer=0;s.vy=s.jumps===1?-550:-521;s.wing=.19;
 return true;
}
export function foodAt(i,s){
 const [wx,y]=pickupPositions[i];
 const gap=wx-s.x, approach=Math.max(0,Math.min(1,gap/690)), inbound=Math.pow(approach,1.22)*193;
 return {x:wx+inbound,y:y+(i%3-1)*approach*72+Math.sin(s.time*8.2+i*2.2)*(5+approach*22)};
}
export function score(s){
 return globalThis.MobDoraRaceScore.calculate(s.count,s.phase==='clear');
}
export function tick(s,dt=STEP){
 if(s.phase!=='run'||!Number.isFinite(dt)||dt<=0)return [];
 dt=Math.min(STEP,dt);
 const event=[],lastX=s.x;
 s.time+=dt;s.x+=speedAt(lastX)*dt;s.wing=Math.max(0,s.wing-dt);s.land=Math.max(0,s.land-dt);
 s.grace=Math.max(0,s.grace-dt);s.buffer=Math.max(0,s.buffer-dt);
 const f=floorAt(s.x);
 if(s.grounded && f!==null){
  s.y=f;
  const idx=pads.findIndex((p,i)=>i!==s.lastPad&&lastX<p.x&&s.x>=p.x);
  if(idx!==-1){
   s.lastPad=idx;s.grounded=false;s.vy=-pads[idx].force;s.jumps=1;s.pads++;s.wing=.3;event.push('pad');
  }
 } else {
  if(s.grounded){s.grounded=false;s.grace=.09;}
  const oldY=s.y;s.vy+=GRAVITY*dt;s.y+=s.vy*dt;
  if(f!==null&&s.vy>=0&&s.y>=f&&oldY<=f+13){
   s.y=f;s.vy=0;s.jumps=0;s.grace=0;s.grounded=true;s.land=.10;event.push('land');
   if(s.buffer>0&&requestJump(s)){s.land=0;event.push('buffer-jump');}
  }
 }
 for(let i=0;i<pickupPositions.length;i++){
  if(s.picked[i]||Math.abs(s.x-pickupPositions[i][0])>90)continue;
  const p=foodAt(i,s),dx=p.x-s.x,dy=p.y-(s.y-38);
  if(Math.abs(dx)<37&&Math.abs(dy)<43){
   s.picked[i]=1;s.count++;event.push('food');
  }
 }
 if(s.y>571){s.phase='fall';event.push('fall')}
 else if(s.x>=FINISH){s.x=FINISH;s.phase='clear';event.push('clear')}
 return event;
}
