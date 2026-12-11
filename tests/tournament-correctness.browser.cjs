const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {start}=require('./visual-refresh-harness.cjs');
const dest=process.env.MOB_QA_DIR||'/tmp/mob-tournament-20261211';
const chromiumPath=process.env.MOB_BROWSER_EXECUTABLE||'/tmp/chromium';
fs.mkdirSync(dest,{recursive:true});
const luminance=c=>c.map(x=>x/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4).reduce((n,x,i)=>n+x*[.2126,.7152,.0722][i],0);
function contrast(a,b){const x=luminance(a),y=luminance(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
(async()=>{
 const {server,url}=await start(true);
 const browser=await chromium.launch({executablePath:chromiumPath,headless:true,args:['--no-sandbox']});
 try{
  for(const [width,height] of [[360,640],[390,600]]){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.stack));await p.route('https://**',r=>r.abort());await p.goto(url);
   const titles=[];
   for(const key of ['dendenDorayakiRace','dendenMiniBoxing','tableclothPull','mobFoodFlash']){
    await p.evaluate(key=>{testHost.home();testHost.select(key)},key);
    const name=p.locator('#screen>.game-head h2');await name.waitFor();
    const data=await name.evaluate(e=>{
     const css=getComputedStyle(e),plate=getComputedStyle(e.closest('.game-head'));
     return [css.color,plate.backgroundColor,e.getBoundingClientRect().toJSON(),e.textContent,plate.backgroundImage];
    });
    const color=s=>Array.from(s.matchAll(/\d+(?:\.\d+)?/g),s=>Number(s[0]));
    const [fg,bg,rect,title,img]=data, ratio=contrast(color(fg).slice(0,3),color(bg).slice(0,3));
    assert.ok((color(bg)[3]??1)===1&&ratio>=4.5,[key,title,fg,bg,img,ratio].join(' '));
    assert.ok(rect.x>=0&&rect.right<=width+1&&rect.bottom<height,JSON.stringify(rect));
    titles.push([key,Number(ratio.toFixed(2))]);
    if(key==='dendenDorayakiRace'||key==='mobFoodFlash')await p.locator('#screen>.game-head').screenshot({path:path.join(dest,`title-${key}-${width}.png`)});
   }
   await p.evaluate(()=>{
    const players=MobPartyCore.roster.slice(0,20).map((c,i)=>({name:c.name,img:c.img,id:'p'+i,no:i+1,cpu:i!==0}));
    const teams=players.map(p=>({id:p.id,name:p.name,members:[p.id]}));
    const S=MobArenaRules.create('solo20',teams,players,MobRandomGames.tournamentPool(testHost.games,MobPartyCore.genre));
    const d=MobArenaRules.prepare(S,()=>.9999);
    for(const id of d.active)d.representatives[id]=[id];
    MobArenaRules.submit(S,d.id,Object.fromEntries(players.map((p,i)=>[p.id,i===0?96:i===1?100:20])));
    localStorage.setItem('mob-game-king-arena-v2',JSON.stringify(S));testHost.home();
   });
   await p.locator('#partyArena').tap();await p.locator('#arenaResume').tap();
   const receipt=p.locator('.arena-player-breakdown');await receipt.waitFor();assert.equal(await receipt.count(),1);
   assert.deepEqual(await receipt.locator('dd').allTextContents(),['96点','+7pt','+7pt','14pt']);
   assert.equal(await p.locator('.arena-scorecard').count(),20);
   await p.screenshot({path:path.join(dest,`game-king-receipt-${width}.png`)});
   const fit=async selector=>{const r=await p.locator(selector).boundingBox();assert.ok(r&&r.y>=0&&r.y+r.height<=height+1,selector+JSON.stringify(r));};
   await fit('#arenaNextRound');await fit('.arena-score-list');
   await p.locator('.arena-score-list').evaluate(n=>n.scrollTop=n.scrollHeight);
   await fit('.arena-scorecard:last-child');
   await p.locator('#arenaTotalTab').tap();
   await p.locator('#arenaTotalTab[aria-pressed="true"]').waitFor({timeout:12000});assert.equal(await receipt.count(),0);
   assert.equal(await p.locator('.arena-scorecard').count(),20);
   await p.evaluate(()=>{
    const players=MobPartyCore.roster.slice(0,20).map((c,i)=>({name:c.name,img:c.img,id:'p'+i,no:i+1,cpu:i!==0}));
    const teams=players.map(p=>({id:p.id,name:p.name,members:[p.id]}));
    const candidates=['dendenMiniBoxing','dendenDorayakiRace','tableclothPull','mobFoodFlash','balanceBlock'];
    const levels=testHost.league.tournamentPool();
    const S=MobArenaRules.create('solo20',teams,players,levels);
    const d=MobArenaRules.prepare(S,()=>.5);
    d.choices=candidates.filter(k=>levels.includes(k));d.key='dendenMiniBoxing';
    localStorage.setItem('mob-game-king-arena-v2',JSON.stringify(S));testHost.home();
   });
   const live=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('mob-game-king-arena-v2')));
   await p.locator('#partyArena').tap();await p.locator('#arenaResume').tap();
   await p.locator('#arenaSpin').tap();
   await p.locator('#arenaSpin').filter({hasText:'このゲームに進む'}).waitFor();
   const spin=await live();assert.equal(spin.pending.revealed,true);assert.deepEqual(spin.playedGames,{});
   await p.locator('#arenaSpin').tap();await p.locator('#introStart').waitFor();
   assert.deepEqual((await live()).playedGames,{});
   await p.locator('#introStart').tap();
   await p.locator('#readyBtn').waitFor();assert.deepEqual((await live()).playedGames,{});
   await p.locator('#readyBtn').tap();
   await p.waitForFunction(()=>JSON.parse(localStorage.getItem('mob-game-king-arena-v2')).playedGames.main?.length===1);
   assert.deepEqual((await live()).playedGames,{main:['dendenMiniBoxing']});
   assert.deepEqual(errors,[]);
   console.log(width,height,titles,'actual browser game king receipt/20 contenders/overall/roulette vs actual play passes');
   await p.close();
  }
 }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
