const {chromium}=require('playwright'); const assert=require('node:assert/strict'); const fs=require('fs'); const http=require('http'); const path=require('path');
const root=process.cwd(); const server=http.createServer((req,res)=>{
 const file=path.join(root,decodeURIComponent(new URL(req.url,'http://127.0.0.1').pathname));
 const m={'.html':'text/html','.js':'text/javascript','.css':'text/css','.json':'application/json','.png':'image/png','.jpg':'image/jpeg'};
 fs.readFile(file,(e,data)=>{if(e){res.writeHead(404).end();return;}res.writeHead(200,{'content-type':m[path.extname(file)]||'application/octet-stream'});res.end(data)})
});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE_PATH||undefined,headless:true,args:['--no-sandbox']});try{
const page=await browser.newPage({reducedMotion:'reduce'}); const errors=[];page.on('pageerror',e=>errors.push(e.message));await page.route('**/*',route=>route.request().url().startsWith('http://127.0.0.1:')?route.continue():route.abort());
const url='http://127.0.0.1:'+server.address().port+'/creator-personarum.html';
const open=async()=>{await page.goto(url);await page.waitForFunction(()=>document.documentElement.dataset.creatorCatalogState==='loaded');await page.evaluate(()=>{document.getElementById('creator-stage').hidden=true; document.getElementById('creator-workspace').hidden=false;});await page.locator('#creator-known-path-button').click();await page.waitForFunction(()=>document.querySelector('#creator-assignment-player')?.options.length>=5);};
await open();
const select=page.locator('#creator-background');const names=await select.locator('option').evaluateAll(o=>o.slice(1).map(x=>x.dataset.creatorCatalogId));
assert.equal(names.length,50);for(const bad of ['background.uthgardt_tribe_member','background.waterdhavian_noble','background.mage_of_high_sorcery'])assert.ok(!names.includes(bad));
await page.locator('#creator-assignment-player').selectOption('maite',{force:true});
await select.selectOption('Arqueólogo',{force:true});
const choose=async sel=>{const locator=page.locator(sel).first();const v=await locator.inputValue();await locator.evaluate(x=>x.click());return v;};
const language=await choose('#creator-background-languages-list input[type=checkbox]:not(:disabled)');
const tool=await choose('#creator-background-tools-list input[type=checkbox]:not(:disabled)');
const keys={languages:'selectedBackgroundLanguages',tools:'selectedBackgroundTools'};
const draft=async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('banda.creator-personarum.draft.v1.player.maite')));
const saved=await draft();console.log('saved',saved.background,saved.selectedBackgroundLanguages,saved.selectedBackgroundTools);assert.ok(Object.values(saved[keys.languages]).flat().includes(language));assert.ok(Object.values(saved[keys.tools]).flat().includes(tool));
await page.locator('#creator-assignment-player').selectOption('gonza',{force:true});
assert.equal(await page.locator('#creator-background-languages-list input:checked').count(),0);assert.equal(await page.locator('#creator-background-tools-list input:checked').count(),0);
await page.locator('#creator-assignment-player').selectOption('maite',{force:true});
assert.equal(await select.inputValue(),'Arqueólogo');assert.equal(await page.locator('#creator-background-languages-list input:checked').inputValue(),language);assert.equal(await page.locator('#creator-background-tools-list input:checked').inputValue(),tool);
await open();assert.equal(await page.locator('#creator-assignment-player').inputValue(),'maite');assert.equal(await select.inputValue(),'Arqueólogo');assert.equal(await page.locator('#creator-background-languages-list input:checked').inputValue(),language);assert.equal(await page.locator('#creator-background-tools-list input:checked').inputValue(),tool);
await select.selectOption('Noble',{force:true});assert.equal(await page.locator('#creator-background-languages-list input:checked').count(),0);assert.equal(await page.locator('#creator-background-tools-list input:checked').count(),0);
assert.deepEqual(errors,[]);console.log('PASS: 50 allowed backgrounds, 3 denied; two choices persist, player isolation, reload, replacement clears choices');
}finally{await browser.close();server.close();}})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
