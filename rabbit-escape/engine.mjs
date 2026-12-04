export const BEATS=Object.freeze(Array.from({length:17},(_,i)=>1.45+i*.5));
export const LIMIT=10.0, TRAVEL=1.34;
export const halfWindow=hits=>Math.max(.054,.156-Math.max(0,hits)*.007);
export const lineWidth=hits=>2*halfWindow(hits)*252/TRAVEL;
export const life=()=>({next:0,hits:0,combo:0,best:0,cleared:[],last:null});
export const points=state=>Math.round(100*state.hits/BEATS.length);
function event(state,type,t,error){
 const index=state.next++;
 if(type==='hit'){state.hits++;state.combo++;state.best=Math.max(state.best,state.combo);state.cleared.push(index+1);}
 else state.combo=0;
 return state.last={type,index,t,error};
}
export function expire(state,t){
 const misses=[];
 while(state.next<BEATS.length&&t-BEATS[state.next]>halfWindow(state.hits)+1e-8)
   misses.push(event(state,'miss',t,t-BEATS[state.next]));
 return misses;
}
export function tap(state,t){
 if(!Number.isFinite(t)||t<0||t>LIMIT)return null;
 const index=state.next;
 const earlier=expire(state,t);
 const error=t-BEATS[state.next];
 if(state.next>=BEATS.length||Math.abs(error)>halfWindow(state.hits)+1e-8)return earlier.at(-1)??null;
 const hit=event(state,'hit',t,error);
 return {...hit,consumed:state.next-index};
}
