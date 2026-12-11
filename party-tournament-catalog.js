/* Production adapter, installed by game.js inside its private room scope. */
(()=>{
 'use strict';
 window.MobTournamentHost={install(leagueHost,{GAMES,getState,getRoundDone,pById,beginGameRun:begin}){
 let launch=null;
 const run=leagueHost.run;
 leagueHost.tournamentPool=()=>window.MobRandomGames.tournamentPool(GAMES,window.MobPartyCore.genre);
 leagueHost.run=function(key,teams,descriptor,done){
  launch=null;
  const start=descriptor.onGameStart;
  if(typeof start!=='function')return run.call(this,key,teams,descriptor,done);
  const session=getState(),index=GAMES.findIndex(g=>g.key===key);
  const cpuOnly=teams.every(t=>t.members.every(id=>pById(id)?.cpu));
  if(!cpuOnly)launch={session,index,start,done};
  const outcome=run.call(this,key,teams,descriptor,done);
  // The existing CPU-only adapter schedules simulation immediately, without an intro.
  if(cpuOnly)start();
  return outcome;
 };
 return function(gameIndex=-1){
  const id=begin(gameIndex);
  if(launch&&launch.session===getState()&&launch.done===getRoundDone()&&launch.index===gameIndex){
   const start=launch.start;launch=null;start();
  }
  return id;
 };
 }};
})();
