// Fresh session, no saved plans. Also runs against a published /play/ URL.
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {launchBrowser} from './browser.mjs'
const dir=process.argv[2]||'checks/rounds'
mkdirSync(dir,{recursive:true})
const address=process.argv[3]||pathToFileURL(resolve('dist/Tideway.html')).href
const browser=await launchBrowser()
try{
 const page=await browser.newPage({viewport:{width:1366,height:768},offline:address.startsWith('file:')})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.setDefaultTimeout(20000)
 const click=key=>page.locator('[data-year="'+key+'"]').click()
 const act=key=>page.locator('[data-act="'+key+'"]:visible').first().click()
 const phase=x=>page.locator('#years[data-phase="'+x+'"]').waitFor()
 const text=sel=>page.locator(sel).first().innerText()
 const result=async()=>{
   await phase('result')
   const points=await page.locator('#years .stars .lit').count()
   const stats=await page.locator('#years table tbody tr').allInnerTexts()
   const detail=await page.locator('#years .yExtra').allInnerTexts()
   console.log('score',points,...stats,...detail)
   return points
 }
 const shot=async name=>{
   await page.waitForTimeout(790)
   await page.screenshot({path:dir+'/'+name+'.png'})
   const bad=await page.evaluate(()=>[...document.querySelectorAll('#yearPanel,.yGoals,.gScore,.yBody,.yDispatch,.gTop,.gBrief,.yLiveTabs,#drawer,.gSites,.gTrack,.yRevisit')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+2).map(el=>el.className||el.id))
   assert.deepEqual(bad,[])
 }
 const advance=async()=>{await click('next');await click('decline');await phase('plan')}
 const run=async()=>{await click('run');await phase('watch');await click('skip');return result()}
 const ready=()=>page.waitForSelector('#loading',{state:'hidden',timeout:45000})
 const computed=()=>page.waitForFunction(()=>!document.querySelector('#notice').textContent.includes('Simulating')||document.querySelector('#notice').hidden)
 await page.goto(new URL('#savannah',address).href,{timeout:45000});await ready()
 await act('build');await act('findRoad');await act('tool-road')
 await shot('road')
 await page.mouse.click(683,384);await computed()
 await shot('raised')
 console.log('Sandbox',await text('.planGoals'))
 await act('undo');await computed();await act('close')
 await act('campaign');await click('start');await phase('plan')
 await shot('plan');await click('buy-ditch')
 assert.equal(await run(),1)
 await shot('one')
 await click('retry');await click('buy-road')
 await page.selectOption('#yZone','1')
 assert.match(await text('.yArea'),/East Park/)
 await shot('growth')
 await click('quick');assert.equal(await result(),3)
 await shot('full')
 await click('retry');await click('reset');await click('quick');await result()
 await click('back');await phase('plan')
 assert.match(await text('.gCost'),/1 of 5/)
 await click('quick');assert.equal(await result(),3)
 await advance();await shot('carry')
 assert.equal(await run(),2)
 await shot('two');await advance()
 await click('run');await page.waitForSelector('.yDispatch')
 await shot('dispatch');await click('send-0')
 await page.waitForSelector('#yCrew');await click('pause')
 await page.waitForSelector('#yMobilePump');await shot('responding');await click('skip');await result();await shot('delta')
 assert.match(await text('.yExtra'),/East Park/)
 await click('dispatch');await click('send-1');await page.waitForSelector('#yCrew')
 await click('skip');await result();assert.match(await text('.yExtra'),/Yamacraw/)
 await advance()
 await click('site-0');await click('buy-pump');await run()
 assert.match(await text('.yHint'),/power|microgrid/i)
 await shot('outage');await click('retry');await click('buy-backup');await click('quick')
 await result();await advance()
 await page.setViewportSize({width:390,height:844});await shot('mobile2050')
 await run();await advance();await click('run');await click('nobus');await page.waitForSelector('.yDispatch');await shot('mobile2055')
 await click('send-2');await page.waitForSelector('#yCrew');await click('watch-1');await shot('live')
 await click('skip');await result();await shot('mobileReport')
 await click('next');await phase('end');await shot('finish')
 await page.selectOption('#yRewind','2');await click('rewind');await phase('plan')
 assert.match(await text('.gLocation'),/2040/)
 await click('site-2');await click('buy-ditch');await click('exit');await act('campaign')
 assert.match(await text('#years'),/Review 2060/)
 await click('resume');await phase('end');await page.selectOption('#yRewind','5')
 await click('rewind');await phase('plan');await run()
 page.once('dialog',dialog=>dialog.accept())
 await click('next');await phase('end')
 await click('exit')
 await act('build');await act('findBlock');await act('tool-ditch');await shot('smallBuild')
 assert.deepEqual(errors,[])
 console.log('Two retries, previous plan, inherited projects, pump dispatch, reassignment, power, rewind and mobile controls passed.')
}finally{await browser.close()}
