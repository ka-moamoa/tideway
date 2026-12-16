import {launchBrowser} from './browser.mjs'
import {strict as assert} from 'node:assert'
import {mkdirSync} from 'node:fs'
const base=process.argv[2]||'http://127.0.0.1:8000/',out=process.argv[3]||'checks/website'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url())})
 page.setDefaultTimeout(30000)
 const shot=async name=>{await page.waitForTimeout(420);await page.screenshot({path:out+'/'+name+'.png'})}
 await page.goto(base);await page.evaluate(()=>document.fonts.ready)
 await shot('landing')
 assert.equal(await page.locator('.archiveLinks a[href*="/storms"]').count(),2)
 for(let width of [1440,1100,800,390,320]){
   await page.setViewportSize({width,height:width<450?844:820})
   const over=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)
   assert.ok(over<=1,'Overflow of '+over+' at '+width)
   if(width===390)await shot('phone')
 }
 await page.setViewportSize({width:1440,height:900})
 const slider=page.locator('.split input')
 await slider.focus();await slider.press('ArrowRight')
 assert.equal(await slider.inputValue(),'50')
 await shot('compare')
 await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}))
 for(const i of [0,1]){
   const a=page.locator('[data-film]').nth(i)
   console.log('Film',i,await a.getAttribute('href'))
   if(!await page.evaluate(()=>!!document.querySelector('video').canPlayType('video/mp4; codecs="avc1.4d401f"'))){
     console.log('This test engine does not advertise H.264. Validate the MP4 files with ffprobe.')
     continue
   }
   await a.click()
   await page.waitForFunction(()=>document.querySelector('video').currentTime>.15)
   const duration=await page.locator('video').evaluate(v=>v.duration)
   assert.ok(Math.abs(duration-[30,108][i])<.25)
   await page.locator('video').evaluate(v=>{v.textTracks[0].mode='showing'})
   await page.waitForFunction(n=>document.querySelector('video').textTracks[0]?.cues?.length===n,[9,29][i])
   const seekable=await page.locator('video').evaluate((v,time)=>{
     // Basic file servers may lack byte-range support. Check the opening cue there.
     if(!v.seekable.length || v.seekable.end(0)<time) return false
     v.pause()
     v.currentTime=time
     return true
   },[20,44][i])
   await page.waitForFunction(n=>{
     const v=document.querySelector('video'),track=v.textTracks[0]
     return !v.seeking && v.readyState>=2 && track?.cues?.length===n && track.activeCues.length===1
   },[9,29][i])
   console.log('Playback and captions passed at',duration,'seconds. Seek checked:',seekable)
   await shot('movie'+i);await page.keyboard.press('Escape')
 }
 await page.locator('a[href="./guide/"]').first().click()
 await page.waitForURL('**/guide/',{waitUntil:'domcontentloaded'})
 await page.locator('section#places').waitFor({state:'attached'})
 const dead=await page.evaluate(()=>[...document.links].filter(a=>a.getAttribute('href').startsWith('#')&&!document.getElementById(a.hash.slice(1))).map(a=>a.href))
 assert.deepEqual(dead,[])
 assert.equal(await page.locator('#storms table tbody tr').count(),12)
 await page.locator('a[href="#history"]').first().click()
 await page.locator('a[href="../rounds/"]').click()
 await page.locator('a[href="../guide/#missions"]').first().click()
 await page.locator('section#missions').waitFor({state:'attached'})
 await page.locator('a.action').first().click()
 const ready=async()=>{await page.waitForSelector('#world canvas');await page.waitForSelector('#loading',{state:'hidden'})}
 await ready();await shot('play')
 await page.goto(base);await page.locator('a.secondary').first().click()
 await ready();await page.waitForSelector('#years[data-phase="menu"]');await shot('start')
 await page.locator('[data-year="start"]').click();await page.waitForSelector('#years[data-phase="plan"]')
 await page.locator('[data-year="exit"]').click()
 await page.goto(base);await page.locator('[data-scene="3"]').click()
 await ready();await page.waitForSelector('#forecast[data-phase="plan"] [data-fc=lock]:enabled')
 await page.locator('[data-fc=exit]').click()
 await page.goto(base);await page.locator('[data-scene="1"]').click()
 await ready();await page.waitForSelector('#game[data-phase="plan"]')
 await page.goto(base);await page.locator('[data-scene="0"]').click()
 await ready();assert.match(await page.title(),/Pin Point/)
 await page.goto(base)
 await page.locator('a[href="./play/#savannah/history/pair"]').click()
 await ready()
 await page.waitForSelector('#chronicle[data-phase=plan] #hcPlan')
 await page.click('[data-past=help]')
 await page.frameLocator('#fieldGuide iframe').locator('section#historical').waitFor({state:'visible'})
 await page.goto(base)
 await page.locator('a[href="./play/#pin-point/storms/matthew"]').click()
 await ready()
 await page.waitForSelector('#stormLibrary[open] [data-storm=matthew][aria-pressed=true]')
 await page.click('#stormLibrary .hcPortal')
 await page.waitForSelector('#chronicle[data-phase=menu]')
 assert.deepEqual(errors,[])
 console.log('Site links, responsive width, controls, guide and game modes including storm library passed')
}finally{await browser.close()}
