import {launchBrowser} from './browser.mjs'
import {resolve} from 'node:path'
import {mkdirSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import assert from 'node:assert/strict'

// Exercise the actual compiled game, either offline or from a Pages URL.
const base=process.argv[2]||pathToFileURL(resolve('dist/Tideway.html')).href
const output=process.argv[3]||'checks/streets'
mkdirSync(output,{recursive:true})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({offline:base.startsWith('file:'),viewport:{width:1320,height:825}})
 const errors=[]
 page.setDefaultTimeout(16000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,500))})
 // Monitor the car and walker instance attributes. No debug API in the release.
 await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype
   const {linkProgram,useProgram,drawArraysInstanced}=gl
   const traffic=new WeakSet(),people=new WeakSet()
   let drawingCars=false,drawingPeople=false
   window.trafficSamples=[]
   window.walkSamples=[]
   gl.linkProgram=function(program){
     linkProgram.call(this,program)
     if(this.getAttribLocation(program,'finish')>=0)traffic.add(program)
     if(this.getAttribLocation(program,'gait')>=0)people.add(program)
   }
   gl.useProgram=function(program){
     drawingCars=traffic.has(program)
     drawingPeople=people.has(program)
     return useProgram.call(this,program)
   }
   gl.drawArraysInstanced=function(mode,start,count,instances){
     if(drawingCars)trafficSamples.push(instances)
     if(drawingPeople)walkSamples.push(instances)
     return drawArraysInstanced.call(this,mode,start,count,instances)
   }
 })
 const act=name=>page.locator('[data-act="'+name+'"]:visible').first().click()
 const snap=name=>page.screenshot({path:output+'/'+name+'.png'})
 async function checkCars(enabled,limit=96,walking=enabled){
   assert.deepEqual(errors,[])
   const [samples,walks]=await page.evaluate(async()=>{
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     await frame();await frame()
     trafficSamples.length=walkSamples.length=0
     for(let i=0;i<10;i++)await frame()
     return [trafficSamples,walkSamples]
   })
   assert.equal(samples.length>0,enabled,'traffic draws '+JSON.stringify(samples))
   assert.ok(samples.every(n=>n>0&&n<=limit))
   assert.equal(walks.length>0,walking,'walker draws '+JSON.stringify(walks))
   assert.ok(walks.every(n=>n>0&&n<=(limit===96?84:36)))
 }
 async function checkStation(year,volume){
   await page.mouse.click(813,412)
   await page.waitForSelector('#readout:visible')
   const info=await page.innerText('#readout')
   assert.ok(info.includes('GDOT · '+year)&&info.includes(volume+' vehicles/day')&&info.includes('051-0678'),info)
   await snap('station-'+year)
   await act('dismiss')
 }
 for(const place of ['savannah','pin-point']){
   await page.goto('about:blank')
   await page.goto(base+'#'+place+'/streets')
   await page.waitForSelector('#loading',{state:'hidden'})
   await page.waitForTimeout(1900)
   assert.equal(await page.inputValue('#scrub'),'0')
   await checkCars(true)
   await snap(place)
   if(place==='savannah')await checkStation(2023,'10,500')
   await act('graphics')
   const toggle=page.locator('#trafficToggle')
   const people=page.locator('#walkToggle')
   await toggle.uncheck()
   await checkCars(false,96,true)
   await toggle.check()
   await people.uncheck()
   await checkCars(true,96,false)
   await people.check()
   await page.selectOption('#trafficYear','2014')
   await page.selectOption('#quality','lite')
   await checkCars(true,36)
   await snap(place+'-settings')
   await page.emulateMedia({reducedMotion:'reduce'})
   await checkCars(false)
   assert.ok(await toggle.isDisabled()&&await people.isDisabled())
   await page.emulateMedia({reducedMotion:'no-preference'})
   await checkCars(true,36)
   await act('close')
   if(place==='savannah')await checkStation(2014,'8,580')
   for(let i=0;i<10;i++)await page.keyboard.press('-')
   await checkCars(false)
   for(let i=0;i<10;i++)await page.keyboard.press('+')
   await checkCars(true,36)
   if(place==='savannah'){
     await act('community')
     await act('drill')
     await act('dispatch')
     await page.waitForSelector('#journey:visible')
     await page.waitForTimeout(900)
     for(let i=0;i<5;i++)await page.keyboard.press('+')
     await checkCars(false)
     await act('endDrill')
     await act('close')
     await act('resetTime')
     // The drill can return to a wider view than the pedestrian cutoff.
     for(let i=0;i<5;i++)await page.keyboard.press('+')
     await checkCars(true,36)
   }
   await page.click('[data-view="2"]')
   await checkCars(false)
   assert.deepEqual(errors,[])
   console.log(place,'passed street rendering, pedestrians, traffic history, graphics, reduced motion and zoom checks')
 }
 for(const id of ['savannah/colonial','savannah/lafayette','savannah/forsyth','pin-point/park']){
   await page.goto('about:blank')
   if(id==='pin-point/park')await page.setViewportSize({width:412,height:880})
   await page.goto(base+'#'+id)
   await page.waitForSelector('#loading',{state:'hidden'})
   await page.waitForTimeout(2000)
   assert.equal(await page.inputValue('#scrub'),'0')
   await checkCars(true)
   await snap(id.split('/')[1])
   if(id==='savannah/colonial'){
     await page.keyboard.press('/')
     await page.fill('#query','Forsyth fountain')
     await page.press('#query','Enter')
     await page.waitForTimeout(1450)
     assert.match(await page.innerText('#location'),/Forsyth Park Fountain/)
     await checkCars(true)
     await snap('found-fountain')
   }
   console.log(id,'passed park close-up')
 }
}finally{await browser.close()}
