import {launchBrowser} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const out=process.argv[2]||'checks/neighbors'
const url=process.argv[3]||pathToFileURL(resolve('dist/Tideway.html')).href
mkdirSync(out,{recursive:true})
const b=await launchBrowser()
try{
 const page=await b.newPage({viewport:{width:1366,height:768},offline:url.startsWith('file:')})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.setDefaultTimeout(18000)
 const yr=id=>page.locator('[data-year="'+id+'"]').first()
 const act=id=>yr(id).click()
 const phase=p=>page.waitForSelector('#years[data-phase="'+p+'"]')
 const after=async(name,delay=820)=>{
   await page.waitForTimeout(delay)
   await page.screenshot({path:out+'/'+name+'.png'})
   const over=await page.evaluate(()=>[...document.querySelectorAll('.nBus,.nBook,.nPages,.nPeople,.nHead,.nCast,.nLegacy,.gBrief,.gPanel,.nRides,.yBody')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+3).map(el=>el.className))
   console.log(name,...over)
   assert.deepEqual(over,[])
 }
 const size=(width=1366,height=768)=>page.setViewportSize({width,height})
 const begin=async hash=>{
   await page.goto(url+hash,{timeout:55000})
   await page.waitForSelector('#years[data-phase=menu]',{timeout:46000})
 }
 const step=async()=>{await act('skip');await phase('result');await act('next');await phase('grant')}
 const fund=async kind=>{await act('fund-'+kind);await act('accept');await phase('plan')}
 await begin('#savannah/campaign')
 await after('residents');await act('start');await phase('plan');await after('first')
 await act('buy-garden');await act('buy-road');await act('run');await step()
 await act('fund-park');await after('park')
 await act('works');await after('repair')
 await act('clear');await act('fund-hub');await after('stop')
 await act('return');await phase('result');await act('next');await phase('grant')
 await fund('park')
 await act('site-0');assert.match(await yr('buy-garden').innerText(),/90 mm/)
 await after('garden');await act('run');await phase('watch');await after('dispatch');assert.match(await yr('ride-1').innerText(),/Route restored/)
 await act('ride-0');await page.waitForSelector('#nBusPin:visible');await act('pause')
 await after('onboard',180);await act('skip');await phase('result');await after('rider');console.log(await page.locator('.nStorage').innerText())
 await act('rebus');await act('ride-1');await act('skip');await phase('result')
 assert.match(await page.locator('.nReceipt').innerText(),/20 picked up/)
 await act('next');await phase('grant');await act('neighbor-0');await act('fund-market');await after('market')
 await act('accept');await phase('plan')
 await act('site-0');assert.match(await yr('buy-garden').innerText(),/115 mm/)
 await act('story');await after('album')
 await act('year-0');await after('then');await act('year-2');await act('return');await phase('plan')
 await page.reload();await page.waitForSelector('#loading',{state:'hidden',timeout:55000})
 await page.locator('[data-act="campaign"]:visible').first().click();await act('resume');await phase('plan')
 await act('run');await page.waitForSelector('.yDispatch');await act('send-0');await page.waitForSelector('#yCrew')
 await step();await act('neighbor-0');await fund('hub')
 await size(390,844);await act('site-0');await after('phone')
 await act('run');await page.waitForSelector('.nBus');await after('night')
 assert.match(await yr('ride-0').innerText(),/16 riders/)
 await act('ride-0');await step();await act('neighbor-1');await act('fund-canopy')
 await after('newTrees');await act('accept');await phase('plan');await act('run');await act('nobus')
 await step();await act('neighbor-1');await fund('park')
 await act('run');await act('ride-2');await page.waitForSelector('#nBusPin:visible');await after('go',200)
 await act('skip');await page.waitForSelector('.yDispatch');await act('send-2');await page.waitForSelector('#yCrew')
 await act('skip');await phase('result');await after('last')
 await act('next');await phase('end');await after('finish')
 await act('story-0');await act('visit-park');await after('futurePhone');await size();await act('visit-park');await after('future')
 await act('lapse');await after('original')
 await page.waitForSelector('[data-year="year-1"][aria-pressed=true]',{timeout:14000})
 await act('lapse');await after('parkThen')
 await act('return');await page.selectOption('#yRewind','0');await act('rewind');await phase('plan')
 await act('story');assert.equal(await page.locator('.nYears [data-year^="year-"]').count(),1)
 await act('return');await act('exit');await size(390,844)
 await page.goto('about:blank');await begin('#pin-point/campaign');await after('castPhone')
 await act('start');await phase('plan');await after('pin')
 await act('buy-garden');await act('run');await step()
 await act('fund-park');await after('sweetfield');await act('accept');await phase('plan');await act('run');await after('pinBus')
 assert.deepEqual(errors,[])
 console.log('All six storms, grant previews, visits, pickups, aging, reload, rewind and both city maps passed.')
} finally{await b.close()}
