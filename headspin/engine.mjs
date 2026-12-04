export const TARGET=.016;
export const MIN_MARKER=0;
export const MAX_MARKER=100000;
export const HALF_MARKER=50000;
export const CENTER_SPEED_FACTOR=.34;
export const WIN_MARKER=Math.round(TARGET*MAX_MARKER);
export const GAUGES=[
 {name:'回転の入り',period:1130,phase:0},
 {name:'軸キープ',period:920,phase:.18},
 {name:'ラストスパート',period:760,phase:.03}
];
export const markerTick=value=>Math.round(Math.min(1,Math.max(0,Number.isFinite(value)?value:0))*MAX_MARKER);
export const markerPercent=tick=>(tick/1000).toFixed(3)+'%';
export const insideCenter=tick=>Math.abs(tick-HALF_MARKER)<=WIN_MARKER;
export function point(elapsed,index){
 const {period,phase}=GAUGES[index];
 const t=((Math.max(0,elapsed)/period+phase)%1+1)%1;
 const d=1-Math.abs(t*2-1)-.5;
 const x=Math.abs(d), slow=.052, end=slow*CENTER_SPEED_FACTOR;
 return .5+Math.sign(d)*(x<=slow?x*CENTER_SPEED_FACTOR:end+(x-slow)*(.5-end)/(.5-slow));
}
export function measureTick(tick){
 const distance=Math.abs(tick-HALF_MARKER)/MAX_MARKER;
 if(insideCenter(tick))return {kind:'perfect',quality:1};
 const quality=Math.max(0,(.5-distance)/(.5-TARGET));
 return {kind:distance<=.22?'good':'miss',quality};
}
export const measure=value=>measureTick(markerTick(value));
export function scoreTicks(ticks){
 if(ticks.length!==3)throw new RangeError('3 stops required');
 const stops=ticks.map(measureTick);
 const perfect=stops.every(s=>s.kind==='perfect');
 const denominator=HALF_MARKER-WIN_MARKER;
 const qualities=ticks.reduce((sum,x)=>sum+Math.min(denominator,HALF_MARKER-Math.abs(x-HALF_MARKER)),0);
 const spins=perfect?100:Math.min(99,Math.max(1,Math.round(100*qualities/(3*denominator))));
 return {spins,score:spins,perfect,stops};
}
export const score=positions=>scoreTicks(positions.map(markerTick));
export function completedTurns(t,duration,spins){
 const p=Math.min(1,Math.max(0,t/duration));
 return p===1?spins:Math.min(spins,Math.floor(spins*(1-(1-p)**1.24)));
}
export const ART=Object.freeze({
 tile:400, columns:4, topRockFrames:16, spinFrames:16, topRockTick:95
});
// At least 40 turns before adding two short tricks; normal open rotation leads and closes.
export function spinAtlas(turn,spins){
 if(spins<40)return 0;
 const progress=turn/spins;
 if(progress>=.31&&progress<.44)return 1; // compressed knees, arms kept open
 if(progress>=.65&&progress<.79)return 2; // arms tuck inward, leg shape restored
 return 0;
}
export function actualAtlas(width,height,requested){
 const columns=width>=ART.tile?Math.min(ART.columns,Math.floor(width/ART.tile)):ART.columns;
 const rows=height>=ART.tile?Math.floor(height/ART.tile):Math.ceil(requested/columns);
 return {columns,rows,count:Math.min(requested,columns*rows)};
}
export function atlasPosition(frame,{columns,rows}){
 return ((frame%columns)*(columns>1?100/(columns-1):0))+'% '+(Math.floor(frame/columns)*(rows>1?100/(rows-1):0))+'%';
}
