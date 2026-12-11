;(function(root){
 'use strict';
 const total=80, per=1.8, maximum=90, goal=10;
 const calculate=(count,cleared)=>Math.min(maximum,Math.round(per*count))+(cleared?goal:0);
 root.MobDoraRaceScore=Object.freeze({total,per,maximum,goal,calculate});
})(globalThis);
