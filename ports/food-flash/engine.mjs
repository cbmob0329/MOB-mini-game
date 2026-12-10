export const LEAD_MS=3000,PRESS_MS=3000,FIRST_COUNT_MS=3000,FLIGHT_MS=380,SECOND_DELAY_MS=310,PAIR_FLIGHT_MS=FLIGHT_MS+SECOND_DELAY_MS,ANSWER_COUNT_MS=3000;
export const FOOD=Object.freeze([
 {
  "id": "01",
  "name": "あんバターどら焼き",
  "file": "01.svg"
 },
 {
  "id": "02",
  "name": "バター飴",
  "file": "02.webp"
 },
 {
  "id": "03",
  "name": "はちみつソーダ",
  "file": "03.svg"
 },
 {
  "id": "04",
  "name": "モブピンクプリン",
  "file": "04.webp"
 },
 {
  "id": "05",
  "name": "丸ごとトマト",
  "file": "05.webp"
 },
 {
  "id": "06",
  "name": "デンデン特製スープ",
  "file": "06.webp"
 },
 {
  "id": "07",
  "name": "お寿司セット",
  "file": "07.webp"
 },
 {
  "id": "08",
  "name": "チーズオムライス",
  "file": "08.svg"
 },
 {
  "id": "09",
  "name": "鮭のバター醤油ごはん",
  "file": "09.svg"
 },
 {
  "id": "10",
  "name": "はちみつバターパンケーキ",
  "file": "10.svg"
 }
].map(Object.freeze));
export const gap=taps=>Math.min(30,Math.max(0,taps))*.001;
export function choose(prev,rng=Math.random){
 const possible=FOOD.filter(f=>f.id!==prev);
 return possible[Math.min(possible.length-1,Math.max(0,Math.floor(rng()*possible.length)))];
}
export function choosePair(previous=[],rng=Math.random){
 const available=FOOD.filter(f=>!previous.includes(f.id));
 const pool=available.length>=2?available:[...FOOD];
 const pick=()=>pool.splice(Math.min(pool.length-1,Math.max(0,Math.floor(rng()*pool.length))),1)[0];
 return [pick(),pick()];
}
export function flightProgress(elapsed,index){
 const q=(elapsed-index*SECOND_DELAY_MS)/FLIGHT_MS;
 return q>=0&&q<1?q:null;
}
export function exactPair(answers,targets){
 return answers.length===2&&new Set(answers).size===2&&targets.length===2&&targets.every(id=>answers.includes(id));
}
export function shuffle(rng=Math.random){
 const slots=[...FOOD];
 for(let i=slots.length-1;i>0;i--){const j=Math.min(i,Math.max(0,Math.floor(rng()*(i+1))));[slots[i],slots[j]]=[slots[j],slots[i]];}
 return slots;
}
export function phase(start,now){
 const elapsed=Math.max(0,now-start);
 if(elapsed<LEAD_MS)return {key:'lead',left:LEAD_MS-elapsed};
 const e=elapsed-LEAD_MS;
 if(e<PRESS_MS)return {key:'press'};
 if(e<PRESS_MS+FIRST_COUNT_MS)return {key:'prepare',left:PRESS_MS+FIRST_COUNT_MS-e};
 if(e<PRESS_MS+FIRST_COUNT_MS+PAIR_FLIGHT_MS)return {key:'fly',flight:e-PRESS_MS-FIRST_COUNT_MS};
 if(e<PRESS_MS+FIRST_COUNT_MS+PAIR_FLIGHT_MS+ANSWER_COUNT_MS)return {key:'think',left:PRESS_MS+FIRST_COUNT_MS+PAIR_FLIGHT_MS+ANSWER_COUNT_MS-e};
 return {key:'pick'};
}
export const canPress=(start,now)=>Number.isFinite(start)&&now-start>=LEAD_MS&&now-start<LEAD_MS+PRESS_MS;
export const mashPoints=taps=>Math.min(20,Math.max(0,Math.floor(Number(taps)||0)));
export function score(correct,elapsed,taps=0,misses=0){
 const base=Math.min(2,Math.max(0,Math.floor(Number(correct)||0)))*25;
 const mash=mashPoints(taps);
 const bonus=base===50&&Number.isFinite(elapsed)&&elapsed>=0?(elapsed<=2000?30:elapsed<=3000?20:0):0;
 const penalty=5*Math.max(0,Math.floor(Number(misses)||0));
 return {base,mash,bonus,penalty,total:Math.max(0,base+mash+bonus-penalty)};
}

export function visibleWindowMs(open,width,dishWidth){
 if(!(width>0&&dishWidth>0&&open>0&&open<=1))return 0;
 return FLIGHT_MS*(open*width+dishWidth)/(width+2*dishWidth);
}
