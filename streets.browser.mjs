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
 // Monitor the car material's instance attribute. No debug API in the release.
 await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype
   const {linkProgram,useProgram,drawArraysInstanced}=gl
   const traffic=new WeakSet()
   let drawingCars=false
   window.trafficSamples=[]
   gl.linkProgram=function(program){
     linkProgram.call(this,program)
     if(this.getAttribLocation(program,'finish')>=0)traffic.add(program)
   }
   gl.useProgram=function(program){
     drawingCars=traffic.has(program)
     return useProgram.call(this,program)
   }
   gl.drawArraysInstanced=function(mode,start,count,instances){
     if(drawingCars)trafficSamples.push(instances)
     return drawArraysInstanced.call(this,mode,start,count,instances)
   }
 })
 const act=name=>page.locator('[data-act="'+name+'"]:visible').first().click()
 const snap=name=>page.screenshot({path:output+'/'+name+'.png'})
 async function checkCars(enabled,limit=96){
   assert.deepEqual(errors,[])
   const samples=await page.evaluate(async()=>{
     const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve))
     await frame();await frame()
     trafficSamples.length=0
     for(let i=0;i<10;i++)await frame()
     return trafficSamples
   })
   assert.equal(samples.length>0,enabled,'traffic draws '+JSON.stringify(samples))
   assert.ok(samples.every(n=>n>0&&n<=limit))
 }
 for(const place of ['savannah','pin-point']){
   await page.goto('about:blank')
   await page.goto(base+'#'+place+'/streets')
   await page.waitForSelector('#loading',{state:'hidden'})
   await page.waitForTimeout(1900)
   assert.equal(await page.inputValue('#scrub'),'0')
   await checkCars(true)
   await snap(place)
   await act('graphics')
   const toggle=page.locator('#trafficToggle')
   await toggle.uncheck()
   await checkCars(false)
   await toggle.check()
   await page.selectOption('#quality','lite')
   await checkCars(true,36)
   await snap(place+'-settings')
   await page.emulateMedia({reducedMotion:'reduce'})
   await checkCars(false)
   assert.ok(await toggle.isDisabled())
   await page.emulateMedia({reducedMotion:'no-preference'})
   await checkCars(true,36)
   await act('close')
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
     await checkCars(true,36)
   }
   await page.click('[data-view="2"]')
   await checkCars(false)
   assert.deepEqual(errors,[])
   console.log(place,'passed street rendering, traffic, graphics, reduced motion and zoom checks')
 }
}finally{await browser.close()}
