const {chromium}=require('playwright'),{createServer}=require('node:http'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),os=require('node:os');
const root=path.resolve(__dirname,'..'),dir=process.env.MOB_QA_DIR||fs.mkdtempSync(path.join(os.tmpdir(),'mob-controls-'));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.json':'application/json'};
const server=createServer((req,res)=>{
  const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  const p=fs.existsSync(file)&&fs.statSync(file).isDirectory()?path.join(file,'index.html'):file;
  fs.readFile(p,(e,data)=>{if(e){res.writeHead(404).end();return;}res.setHeader('content-type',mime[path.extname(p)]||'application/octet-stream');res.end(data);});
});
function inside(rect,w,h,name,button=false){
  assert.ok(rect&&rect.x>=-1&&rect.y>=0&&rect.x+rect.width<=w+1&&rect.y+rect.height<=h+1, name+': '+JSON.stringify(rect));
  if(button)assert.ok(rect.width>=43.8&&rect.height>=43.8,name+' tap size: '+JSON.stringify(rect));
}
async function choose(p,url,name){
  await p.goto(url,{waitUntil:'domcontentloaded'});await p.locator('#partySolo').click();await p.locator('#partyConfirm').click();
  await p.locator('#partySearch').fill(name);await p.locator('button.catalog-game').first().click();
  await p.locator('#introStart').click();const ready=p.locator('#readyBtn');
  await ready.click();
}
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port+'/index.html';
const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
try{
 for(const [w,h] of [[360,640],[390,600]]){
  const p=await b.newPage({viewport:{width:w,height:h},isMobile:true,hasTouch:true}),errors=[];
  p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));await p.route('https://**',r=>r.abort());
  await choose(p,url,'モブくんの水泳');
  for(const [id,key] of [['swimLeft203','left'],['swimRight203','right'],['swimDive203','dive']]){
   const control=p.locator('#'+id);await control.waitFor();inside(await control.boundingBox(),w,h,id,true);
   assert.equal(await control.getAttribute('data-mob-key'),key);
   assert.ok((await control.innerText()).trim(),id+' keeps a visible label');
  }
  const swimLeft=p.locator('#swimLeft203');
  await swimLeft.tap();await p.locator('#swimRight203').tap();
  await p.keyboard.press('Tab');await swimLeft.focus();
  assert.equal(await swimLeft.evaluate(el=>el.matches(':focus-visible')&&getComputedStyle(el).outlineStyle==='solid'),true);
  assert.equal(await p.locator('#swimCombo203').innerText(),'2');await p.screenshot({path:path.join(dir,'swimming-'+w+'.png')});
  for(const name of ['チャージジャンプ','時計塔の五連歯車','ごちそうを半分こ']){
   await choose(p,url,name);const world=p.locator('.five-v9-world canvas');await world.waitFor();
   const r=await world.boundingBox();inside(r,w,h,name);assert.ok(Math.abs(r.width/r.height-.8)<.011);
   const pause=p.locator('.five-v9-shell [data-pause]');inside(await pause.boundingBox(),w,h,name+' pause',true);
   await pause.tap();assert.equal(await p.locator('.five-v9-shell').getAttribute('data-phase'),'paused');
   await pause.tap();assert.equal(await p.locator('.five-v9-shell').getAttribute('data-phase'),'play');
   if(name==='ごちそうを半分こ'){
    await p.mouse.move(r.x+r.width*.1,r.y+r.height*.5);await p.mouse.down();await p.mouse.move(r.x+r.width*.9,r.y+r.height*.5,{steps:8});await p.mouse.up();
   } else await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2);
   await p.screenshot({path:path.join(dir,'native-'+name+'-'+w+'.png')});
  }
  for(const [name,id] of [['デンデンのヘッドスピン','#action'],['ワンハンドラビット・ビート','#go']]){
   await choose(p,url,name);
   const parent=p.locator('iframe.console-port-frame'),frame=p.frameLocator('iframe.console-port-frame');
   const input=frame.locator(id);await input.waitFor();
   inside(await parent.boundingBox(),w,h,name+' frame');
   inside(await input.boundingBox(),w,h,name+' button',true);
   assert.equal(await input.evaluate(el=>getComputedStyle(el,'::before').maskImage.includes('spin.svg')),true);
   assert.equal(await input.evaluate(el=>el.ownerDocument.documentElement.classList.contains('embedded')),true);
   await input.tap(); await p.screenshot({path:path.join(dir,'ported-'+name+'-'+w+'.png')});
  }
  assert.deepEqual(errors,[]);console.log('PASS mobile width',w,h);await p.close();
 }
 console.log('QA captures:',dir);
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
