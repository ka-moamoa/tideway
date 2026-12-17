import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {probeGrid} from './gridProbe.mjs'
import {launchBrowser} from './browser.mjs'

const url=process.argv[2]||pathToFileURL(resolve('dist/Tideway.html')).href
const out=process.argv[3]||'checks/power'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({offline:url.startsWith('file:'),viewport:{width:1320,height:825},timezoneId:'Asia/Tokyo'})
 const errors=[]
 page.setDefaultTimeout(24000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,720))})
 await probeGrid(page)
 const act=id=>page.locator('#chronicle [data-past="'+id+'"]:visible').first().click()
 const scrub=h=>page.locator('#pwScrub').evaluate((el,h)=>{
   el.value=h;el.dispatchEvent(new Event('input',{bubbles:true}))
 },h)
 const saves=()=>page.evaluate(()=>Object.entries(localStorage).filter(([k])=>k.startsWith('tideway-past-')).sort())
 async function rendered(){
   const state=await page.evaluate(async()=>{
     const frame=()=>new Promise(requestAnimationFrame)
     await frame();await frame()
     gridCheck.beams=0
     for(let i=0;i<4;i++)await frame()
     return gridCheck
   })
   assert.deepEqual(errors,[])
   return state
 }
 for(const map of ['savannah','pin-point']){
   const pin=map==='pin-point'
   const center=pin?[8,410]:[1304,108]
   await page.goto('about:blank')
   if(pin)await page.setViewportSize({width:390,height:844})
   await page.goto(url+'#'+map+'/history/power')
   await page.waitForSelector('#pwTime')
   const original=await saves()
   const shot=async name=>{
     await page.waitForTimeout(720)
     await page.screenshot({path:out+'/'+map+'-'+name+'.png'})
   }
   async function check(status,seats,time){
     const state=await rendered()
     assert.equal(await page.getAttribute('#pwStatus','data-state'),status)
     assert.equal(await page.innerText('#pwTime'),time+' EDT')
     assert.match(await page.innerText('#pwDetail'),new RegExp(seats+' coach seats'))
     const out=status==='off'||status==='backup'
     for(const tag of ['rise','vwall','lamp']){
       const fault=state.layers[tag]
       assert.ok(fault,tag+' missing from grid materials '+JSON.stringify(state.layers))
       if(out)assert.deepEqual(fault,[...center,220**2,1],tag)
       else assert.equal(fault[3],0,tag)
     }
     return state
   }
   await act('policy-standby');await act('stamp-2')
   await check('on',12,'08:00')
   await shot('before')
   await act('stamp-3')
   assert.equal((await check('off',12,'09:00')).beams,0)
   await shot('out')
   await act('policy-backup')
   await check('backup',20,'09:00')
   await act('pickup');await shot('pickup')
   assert.ok((await check('backup',20,'09:00')).beams>0,'backup lamp pass missing')
   await act('night')
   assert.equal(await page.getAttribute('[data-past=night]','aria-pressed'),'false')
   await check('backup',20,'09:00')
   await act('night');await act('pickup')
   await act('policy-crew')
   await scrub(4.9)
   assert.equal((await check('off',20,'10:54')).beams,0)
   await page.evaluate(()=>gridCheck.restoring.length=0)
   await act('stamp-5')
   await page.waitForFunction(()=>gridCheck.layers.vwall?.[3]===0)
   const {restoring}=await check('restored',20,'11:00')
   assert.ok(restoring.length>=2&&restoring[0]>restoring.at(-1),'no gradual grid restoration')
   await shot('restored')
   await act('policy-standby');await check('off',12,'11:00')
   await scrub(2);await check('on',12,'08:00')
   const clipping=await page.evaluate(()=>['pwStory','pwClock'].filter(id=>{
     const el=document.getElementById(id),box=el.getBoundingClientRect()
     return box.left<0||box.right>innerWidth+1||box.bottom>innerHeight+1||el.scrollWidth>el.clientWidth+2
   }))
   assert.deepEqual(clipping,[])
   await act('stamp-3');await check('off',12,'09:00')
   await act('exit')
   await page.waitForSelector('#chronicle',{state:'hidden'})
   const end=await rendered()
   for(const tag of ['vwall','rise'])assert.equal(end.layers[tag][3],0)
   assert.deepEqual(await saves(),original)
   console.log(map,'Helene, local time, 12/20 coach seats, backup, layered grid outage, restoration, rewind and exit passed.')
 }
}finally{await browser.close()}
