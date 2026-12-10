const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'),{start,output,ready}=require('./visual-refresh-harness.cjs');
(async()=>{const {server,url}=await start(),browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',args:['--no-sandbox']});
try{for(const [width,height] of [[360,640],[390,600]]){
  const page=await browser.newPage({viewport:{width,height},isMobile:true,hasTouch:true,reducedMotion:'no-preference'}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));await page.route(/^https?:\/\/(?!127\.0\.0\.1)/,r=>r.abort());
  await page.goto(url);await page.clock.install();
  const L=s=>page.locator(s);
  const fit=async s=>{const box=await L(s).first().boundingBox();assert.ok(box&&box.height>=43.9&&box.x>=-1&&box.y>=-1&&box.x+box.width<=width+1&&box.y+box.height<=height+1,`${s} does not fit ${width}x${height}: ${JSON.stringify(box)}`);};
  const snap=async name=>page.screenshot({path:path.join(output,`${name}-${width}.png`),animations:'disabled'});
  await page.evaluate(()=>testHost.select('reaction'));
  await ready(page);
  await page.clock.runFor(2300);
  await L('.reaction-graffiti-btn-v186').dispatchEvent('pointerdown');
  await page.clock.runFor(850);
  await L('.result-announcement button').waitFor({timeout:5000});await fit('.result-announcement button');
  await snap('solo-reveal');await L('.result-announcement button').click();
  const score=await L('.mob-showtime__score').getAttribute('aria-label');assert.match(score,/^\d+ \/100 pt$/);
  assert.ok(await L('.mob-showtime__portraits img').first().evaluate(img=>img.complete&&img.naturalWidth>0));
  for(const id of ['soloReplay','soloOther','soloWallpaper','soloHome']) await fit('#'+id);
  await snap('solo-result');await L('#soloWallpaper').click();await L('#studioSaveWallpaper').waitFor();
  const back=L('#studioBack,#studioClose,#studioDone');if(await back.count())await back.first().click();
  else {const controls=await L('#screen button').allTextContents();throw Error(JSON.stringify(controls));}
  assert.equal(await L('.mob-showtime__score').getAttribute('aria-label'),score);
  await L('#soloHome').click();

  // Game King fixture: normal setup creates the 20 entrants, then the live rules score a champion round.
  await L('#partyArena').click();await L('#arenaHumans').selectOption('0');await L('#arenaEnter').click();await L('#arenaBegin').click();
  const king=await page.evaluate(()=>{const k='mob-game-king-arena-v2',s=JSON.parse(localStorage.getItem(k));s.phase='draw';s.lit=[s.teams[0].id];s.totals[s.teams[0].id]=50;const q=MobArenaRules.prepare(s,()=>.17);q.active.forEach(id=>q.representatives[id]=s.teams.find(t=>t.id===id).members.slice(0,q.count));
    MobArenaRules.submit(s,q.id,Object.fromEntries(q.active.flatMap((id,i)=>q.representatives[id].map(pid=>[pid,i===0?100:0]))));localStorage.setItem(k,JSON.stringify(s));testHost.home();
    return {name:s.teams.find(t=>t.id===s.champion).name,value:s.totals[s.champion]};});
  await L('#partyArena').click();await L('#arenaResume').click();
  assert.equal(await L('.mob-showtime__sign strong').textContent(),king.name);
  assert.equal(await L('.mob-showtime__score').getAttribute('aria-label'),king.value+' pt');
  for(const id of ['arenaWallpaper','arenaChampionResult','arenaFinish']) await fit('#'+id);
  await snap('king-ending');await L('#arenaChampionResult').click();assert.equal(await L('.arena-scorecard').count(),20);
  await page.evaluate(()=>testHost.home());

  for(const mode of ['match-point','raw']){
    // Normal resume entry; save produced by the unmodified scoring reducer from an already-lit final.
    const tag=await page.evaluate(mode=>{
      const roster=MobPartyCore.roster.slice(0,40),players=roster.map((p,i)=>({...p,characterId:p.id,id:'tagDemo'+i,no:i+1,cpu:true}));
      const teams=Array.from({length:20},(_,i)=>({id:'tag'+i,name:'テストタッグ '+(i+1),members:[players[2*i].id,players[2*i+1].id]}));
      const allowed=MobRandomGames.ALLOWED.slice(0,18).map(x=>x.key),L=MobPartyLeague;
      const league=L.create(teams,L.program(allowed),{scoring:mode});
      league.phase='final';league.round=0;league.active=(mode==='raw'?teams.slice(0,10):teams).map(t=>t.id);
      league.lit=[teams[0].id];league.scores[teams[0].id]=mode==='raw'?600:50;
      const q=L.next(league,()=>.18);
      const points=Object.fromEntries(q.active.flatMap((id,i)=>teams.find(t=>t.id===id).members.map(pid=>[pid,i===0?100:49])));
      const result=L.submit(league,points,q);if(result.event.type!=='champion')throw Error(JSON.stringify(result.event));
      league.pendingResult=result;localStorage.setItem('mobTagLeagueProgressV2',JSON.stringify({version:2,league,players}));return teams[0].name;
    },mode);
    await L('#partyLeague').click();await L('#leagueResume').click();
    assert.equal(await L('.mob-showtime__sign strong').textContent(),tag);
    await fit('#championContinue');await snap('tag-ending-'+mode);await L('#championContinue').click();await L('#leagueNext').click();
    if(await L('.result-announcement button').count())await L('.result-announcement button').click();
    for(let i=0;i<6;i++){await L('#leagueNext').click();if(await L('.mob-showtime__award').count())break;}
    assert.ok(await L('.mob-showtime__award').count(),mode+' award absent');await fit('#leagueNext');
    await snap('tag-award-'+mode);
    let awardSteps=0;
    while(await L('.mob-showtime__award').count()){assert.ok(awardSteps++<60);await L('#leagueNext').click();}
    await L('#leagueHome').waitFor(); await L('#leagueHome').click();
    await L('#leagueSkip').click();await L('#partySolo').waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('mobTagLeagueProgressV2')),null);
  }
  assert.deepEqual(errors,[]);await page.close();console.log('PASS',width,height,'solo score/wallpaper, Game King judgement/podium, both Tag ceremonies/all rendered awards/finish');
}console.log(output);}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);process.exitCode=1});
