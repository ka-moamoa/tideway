import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {launchBrowser} from './browser.mjs'

const url=process.argv[2]||pathToFileURL(resolve('dist/Tideway.html')).href
const out=process.argv[3]||'checks/daylight'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({viewport:{width:1320,height:825},offline:url.startsWith('file:'),timezoneId:'Asia/Tokyo'})
 const errors=[]
 page.setDefaultTimeout(24000)
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,720))})
 // Observe actual renders of lamp sprites, moving beams and street life
 // without exporting debug state in the game.
 await page.addInitScript(()=>{
   const gl=WebGL2RenderingContext.prototype
   const programs=new WeakMap()
   let key
   const {linkProgram,useProgram}=gl
   gl.linkProgram=function(p){
     linkProgram.call(this,p)
     const tag=['lamp','glow','finish','gait'].find(k=>this.getAttribLocation(p,k)>=0)
     programs.set(p,tag)
   }
   gl.useProgram=function(p){key=programs.get(p);useProgram.call(this,p)}
   window.layers={}
   for(const method of ['drawArrays','drawElements','drawArraysInstanced']){
     const draw=gl[method]
     gl[method]=function(...args){
       if(key)layers[key]=Math.max(layers[key]||0,method==='drawArraysInstanced'?args[3]:args[1])
       if(key==='lamp'&&method==='drawArrays')layers.lamp=args[2]
       return draw.apply(this,args)
     }
   }
 })
 const capture=name=>page.screenshot({path:out+'/'+name+'.png'})
 const volume=()=>page.evaluate(()=>['elapsed','rain','tide','buildings','closed','isolated','count'].map(id=>document.getElementById(id).textContent))
 async function samples(){
   const result=await page.evaluate(async()=>{
     const frame=()=>new Promise(requestAnimationFrame)
     await frame();await frame()
     window.layers={}
     for(let i=0;i<15;i++)await frame()
     return {...layers}
   })
   assert.deepEqual(errors,[])
   return result
 }
 async function go(hash){
   await page.goto('about:blank')
   await page.goto(url+'#'+hash)
   await page.waitForSelector('#loading',{state:'hidden'})
   await page.waitForTimeout(1950)
 }
 const close=()=>page.locator('[data-act=close]:visible').first().click()
 const hour=h=>page.locator('#scrub').evaluate((el,h)=>{el.value=h;el.dispatchEvent(new Event('input'))},h)
 await go('savannah/night')
 const original=await volume()
 assert.equal(original[0],'00:00')
 assert.equal(await page.innerText('#sceneClock span'),'21:00')
 const evening=await samples()
 assert.ok(evening.glow&&evening.lamp&&evening.finish)
 await capture('evening')
 await page.click('#sceneClock')
 const preview=value=>page.selectOption('#sceneTime',String(value))
 await preview(8)
 const rush=await samples()
 assert.ok(!rush.glow&&!rush.lamp&&rush.finish&&rush.gait)
 await capture('controls')
 await preview(3)
 const quiet=await samples()
 assert.ok(quiet.lamp&&(quiet.finish||0)<rush.finish&&(quiet.gait||0)<rush.gait)
 assert.deepEqual(await volume(),original)
 await close()
 await hour(4.5)
 assert.equal(await page.innerText('#sceneClock span'),'03:00')
 await page.click('#sceneClock')
 await preview(-1)
 await close()
 assert.equal(await page.innerText('#sceneClock span'),'01:30')
 await hour(9.5)
 assert.equal(await page.innerText('#sceneClock span'),'06:30')
 assert.equal(await page.getAttribute('#sceneClock','data-icon'),'sunrise')
 await page.press('#scrub','ArrowRight')
 assert.equal(await page.inputValue('#scrub'),'10.5')
 assert.ok(!(await samples()).lamp)
 await hour(0)
 assert.ok((await samples()).lamp)
 for(const i of [1,2]){
   await page.click('[data-view="'+i+'"]')
   assert.ok(!(await samples()).lamp)
   assert.ok(await page.isHidden('#sceneClock'))
 }
 await page.click('[data-view="0"]')
 await hour(0)
 assert.ok((await samples()).lamp)
 await page.emulateMedia({reducedMotion:'reduce'})
 const still=await samples()
 assert.ok(still.lamp&&!still.glow&&!still.finish&&!still.gait)
 await page.emulateMedia({reducedMotion:'no-preference'})
 console.log('Visual clock and held preview passed. Peak visible instances', {rush,quiet})
 await go('savannah/river-night')
 assert.ok((await samples()).lamp)
 await capture('river')
 await page.setViewportSize({width:390,height:844})
 await go('pin-point/night')
 assert.ok((await samples()).lamp)
 await capture('pin-point')
 await page.click('#sceneClock')
 await preview(12.5)
 await close()
 assert.ok(!(await samples()).lamp)
 await capture('pin-day')
 for(const width of [320,390,768,1080]){
   await page.setViewportSize({width,height:810})
   await page.waitForTimeout(120)
   const clipped=await page.evaluate(()=>['timer','sceneClock','elapsed','chart','play'].filter(id=>{
     const b=document.getElementById(id).getBoundingClientRect()
     return b.left<0||b.right>innerWidth||b.bottom>innerHeight||b.width===0
   }))
   assert.deepEqual(clipped,[],'clipping at '+width+'px')
 }
 assert.deepEqual(errors,[])
 console.log('Savannah riverfront, Pin Point night lighting and mobile clock passed.')
}finally{await browser.close()}
