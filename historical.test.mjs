import {launchBrowser} from './browser.mjs'
import {resolve} from 'node:path'
import {mkdirSync,readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

const base=new URL(process.argv[2]||pathToFileURL(resolve('dist/Tideway.html')))
const out=process.argv[3]||'checks/historical'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
const errors=[]
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},offline:base.protocol==='file:',timezoneId:'Asia/Tokyo'})
 page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
 page.setDefaultTimeout(24000)
 const root=page.locator('#chronicle')
 const phase=p=>page.waitForSelector('#chronicle[data-phase="'+p+'"]:visible')
 const button=id=>page.locator('[data-past="'+id+'"]:visible').first()
 const act=id=>button(id).click()
 const see=()=>root.innerText()
 // Helene’s radio call arrives at hour one, less than half a second into
 // playback. A busy test browser can already be showing the decision.
 const reachCall=async()=>{
   await act('run')
   await page.waitForSelector('#chronicle:is([data-phase=watch],[data-phase=dispatch],[data-phase=bus])')
   await root.evaluate(el=>{
     if(el.dataset.phase==='watch')el.querySelector('[data-past=skip]').click()
   })
 }
 const shot=async(name,t=880)=>{
   await page.waitForTimeout(t)
   await page.screenshot({path:out+'/'+name+'.png'})
   assert.deepEqual(errors,[])
 }
 const layout=async()=>{
   const over=await root.evaluate(el=>Array.from(el.querySelectorAll('.hcSide,.hcTop,.hcFlow,.hcMatrix,.hcTimeline,.hcElapsed,.hcMenu,.hcReview,.hcEnd,.hcFoot')).filter(n=>n.scrollWidth-n.clientWidth>3||n.getBoundingClientRect().bottom>innerHeight+2).map(n=>n.className))
   assert.deepEqual(over,[])
 }
 const input=(sel,x)=>page.locator(sel).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input',{bubbles:true}))},String(x))
 const download=async()=>{
   const promise=page.waitForEvent('download')
   await act('save')
   return JSON.parse(readFileSync(await (await promise).path(),'utf8'))
 }
 for(const map of ['savannah','pin-point']){
   const pin=map==='pin-point'
   const go=async h=>{await page.goto('about:blank');await page.goto(base+'#'+map+h)}
   await go('/history')
   await phase('menu');await shot(map+'-menu',160)
   await act('start-pair');await phase('plan');await shot(map+'-plan')
   assert.match(await see(),/Debby/)
   if(pin)await page.setViewportSize({width:390,height:844})
   await layout()
   await act('run');await phase('watch');await act('skip');await phase('dispatch')
   await shot(map+'-tree');await layout()
   await act('locate-0');await shot(map+'-power')
   await act('crew-none');await phase('bus');await layout()
   assert.ok(await button('ride-3').isDisabled())
   assert.match(await button('ride-1').innerText(),/12 riders/)
   await shot(map+'-bus',300)
   await act('reroute');await act('crew-trees');await phase('bus')
   assert.equal(await button('ride-3').isDisabled(),false)
   await act('ride-3');await phase('watch')
   await act('skip');await phase('result')
   await act('retry');await phase('plan');await act('focus-1');await act('buy-garden');await act('buy-trim')
   await shot(map+'-garden');await layout()
   await act('run');await phase('watch');await act('skip');await phase('dispatch')
   assert.equal(await button('crew-trees').count(),0)
   await act('crew-power');await phase('bus')
   assert.match(await button('ride-1').innerText(),/20 riders/)
   await act('ride-1');await phase('watch')
   await act('pause');await input('#hcScrub',7.5);await layout()
   await shot(map+'-ride',280)
   if(pin)await act('skip')
   else{
     await act('pause')
     await page.waitForFunction(()=>document.querySelector('#chronicle').dataset.phase==='result')
   }
   await phase('result')
   await layout();await shot(map+'-report')
   await act('recover');await phase('recover');await layout();await shot(map+'-repairs')
   assert.equal(await page.locator('#hcCalendar').getAttribute('max'),'1222')
   await act('aid-1');await act('roll');await page.waitForTimeout(260)
   assert.ok(+(await page.locator('#hcCalendar').inputValue())>0)
   await act('last');await shot(map+'-ready')
   assert.match(await see(),/Rain park opens/)
   await act('commit');await phase('plan');await shot(map+'-helene')
   assert.match(await see(),/Helene/)
   const data=await download()
   assert.deepEqual(data.history[0].remaining,pin?[26,0,0]:[62,0,0])
   console.log(map,'Debby passed, recovery at Helene',data.history[0].remaining)
   if(pin)await page.setViewportSize({width:1440,height:900})
   await act('home');await phase('menu')
   await act('start-pair');await phase('plan')
   assert.match(await see(),/Helene/)
   await reachCall()
   await phase('dispatch')
   await act('lights')
   assert.equal(await button('lights').getAttribute('aria-pressed'),'true')
   await shot(map+'-helene-fault')
   await act('crew-power');await phase('bus')
   assert.equal(await button('lights').getAttribute('aria-pressed'),'true')
   await shot(map+'-helene-restored')
   assert.match(await see(),pin?/\+2 riders/:/\+5 riders/)
   await act('ride-5');await phase('watch');await act('skip');await phase('result')
   await act('fault')
   assert.match(await page.locator('#hcStamp').innerText(),/09:00/)
   await act('restore')
   assert.match(await page.locator('#hcStamp').innerText(),/11:00/)
   await act('lights')
   assert.equal(await button('lights').getAttribute('aria-pressed'),'false')
   await act('recover');await act('aid-0');await act('commit');await phase('end')
   await shot(map+'-end')
   assert.match(await see(),/\d+ ride requests went unmet/)
   assert.match(await see(),/rain parks? opened/i)
   await act('home');await act('future');await page.waitForSelector('#years[data-phase=menu]')
   await page.click('[data-year=historical]');await phase('menu')
   await act('start-all');await phase('plan')
   assert.match(await see(),/June thunderstorms/)
   if(process.argv.includes('--full')){
     for(let round=0;round<12;round++){
       await phase('plan')
       const heading=await page.locator('#hcPlan h2').innerText()
       if(round<3){
         await act('focus-'+round)
         await act('buy-garden')
       }
       await reachCall()
       await page.waitForSelector('#chronicle:is([data-phase=dispatch],[data-phase=bus])')
       if(await button('crew-none').count())await act('crew-none')
       await phase('bus');await act('ride-0')
       await phase('watch');await act('skip');await phase('result')
       await act('recover');await phase('recover')
       await act('aid-0');await act('last');await act('commit')
       console.log(map,round+1,heading,'complete')
     }
     await phase('end')
     const archived=await download()
     assert.equal(archived.history.length,12)
     await shot(map+'-twelve')
     await act('home')
     page.once('dialog',dialog=>dialog.accept())
     await page.locator('#hcFile').setInputFiles({name:'history.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(archived))})
     await phase('end')
   }
   await act('exit');await page.waitForSelector('#chronicle[hidden]',{state:'attached'})
   assert.equal(await page.locator('body.inGame').count(),0)
   console.log(map,'Helene and both campaigns passed')
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
