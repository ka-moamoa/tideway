import {probeGrid} from './gridProbe.mjs'
import {launchBrowser} from './browser.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync,readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
const out=process.argv[2]||'checks/campaign'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({offline:true,acceptDownloads:true,viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
 page.setDefaultTimeout(14000)
 const url=pathToFileURL(resolve('dist/Tideway.html')).href
 const act=k=>page.locator('[data-act="'+k+'"]:visible').first().click()
 const play=k=>page.locator('[data-year="'+k+'"]').first().click()
 const see=sel=>page.locator(sel).first().innerText()
 const ready=()=>page.waitForSelector('#loading',{state:'hidden',timeout:26000})
 const phase=k=>page.waitForSelector('#years[data-phase="'+k+'"]',{timeout:25000})
 async function shot(name){
   await page.waitForTimeout(875)
   await page.screenshot({path:out+'/'+name+'.png'})
   const over=await page.evaluate(()=>[...document.querySelectorAll('#stats,#pretimeline,.gDock,.gBrief,.gPanel,#drawer,.gTrack,.gTop')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.id||el.className))
   if(over.length)console.log(name,'overflows',over)
   assert.deepEqual(over,[])
 }
 async function run(){
   await play('run');await phase('watch');await play('skip');await phase('result')
   console.log(await see('#years table'))
 }
 await probeGrid(page)
 await page.goto(url+'#savannah');await ready()
 await shot('river')
 await act('history');assert.equal(await page.locator('.history-story').count(),7)
 await shot('history');await act('historyDebby');assert.match(await see('#drawer'),/Debby/)
 await act('close');await act('journal');assert.equal(await page.locator('.journal-item').count(),9)
 await shot('journal');await act('close')
 if(await page.locator('#fieldGuide').count()){
   await act('help');await act('guide')
   await page.frameLocator('#fieldGuide iframe').locator('a[href="#campaign"]').first().click()
   await shot('guide');await page.keyboard.press('Escape')
   await page.locator('#fieldGuide').waitFor({state:'hidden'})
   await act('guide');await page.locator('#fieldGuide button').first().click()
 }
 await act('build');await act('findBlock');await page.waitForTimeout(1240);await act('tool-ditch')
 await page.mouse.click(720,455)
 await page.waitForFunction(()=>!document.querySelector('#notice').textContent.includes('Simulating')||document.querySelector('#notice').hidden)
 await act('close');assert.match(await see('#count'),/1/)
 const stored=await see('#elapsed')
 await act('campaign');await phase('menu');await shot('menu')
 await play('start');await phase('plan');await shot('campaign')
 await run();await shot('loss')
 await play('retry');await play('buy-pump');await play('site-1');await play('buy-ditch');await play('site-0')
 await shot('pump')
 await play('run');await phase('watch');await play('pause');await shot('watch');await play('skip');await phase('result')
 await shot('result');assert.equal(await page.locator('#years .lit').count(),3)
 await play('split');assert.equal(await page.isVisible('#divider'),false)
 await play('next');await play('decline');await phase('plan')
 await page.selectOption('#yZone','2');await play('buy-road')
 const download=page.waitForEvent('download');await play('save')
 const file=await (await download).path();assert.equal(JSON.parse(readFileSync(file)).history.length,1)
 await play('exit');assert.equal(await see('#elapsed'),stored);assert.match(await see('#count'),/1/)
 await page.reload();await ready();await act('campaign');await phase('menu')
 assert.match(await see('#years'),/Continue 2035/)
 page.once('dialog',msg=>msg.accept())
 await page.locator('#yearFile').setInputFiles(file);await phase('plan')
 assert.equal(await page.inputValue('#yZone'),'2')
 for(let turn=1;turn<=5;turn++){
   if(turn===2){await play('site-0');await shot('maintenance');await play('buy-pump');await play('buy-backup')}
   if(turn===3){
     await play('site-0')
     await shot('backup-pump')
     const light=await page.evaluate(()=>window.gridCheck)
     assert.deepEqual(light.layers.vwall,[0,0,4000**2,1])
     assert.ok(light.beams>0,'Pump with serviced backup has a work light')
     await play('site-1');await play('buy-ditch');await shot('blackout')
   }
   if(turn===4){
     await play('site-2');await play('buy-float')
     await page.waitForFunction(()=>window.gridCheck.layers.vwall?.[3]===0)
   }
   if(turn===5){await play('site-0');await play('buy-pump')}
   await run();await play('next');if(turn<5)await play('decline');await phase(turn===5?'end':'plan')
 }
 await shot('end');assert.equal(await page.locator('#years tbody tr').count(),6)
 await play('exit')
 await page.setViewportSize({width:390,height:844});await shot('mobile')
 await act('campaign');await play('switch');await phase('menu');await shot('pinmenu')
 await play('path-2');await play('start');await phase('plan');await shot('pinplan')
 await play('buy-pump');await run();await shot('pinresult')
 await play('exit');await act('missions');await page.waitForSelector('#game[data-phase="menu"]')
 assert.deepEqual(errors,[]);console.log('All campaign browser checks passed')
}finally{await browser.close()}
