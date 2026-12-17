import {launchBrowser} from './browser.mjs'
import {resolve} from 'node:path'
const browser=await launchBrowser()
try{
 const page=await browser.newPage({viewport:{width:1512,height:944},deviceScaleFactor:1,offline:true})
 const act=k=>page.locator('[data-act="'+k+'"]').first().click()
 const sample=async(name)=>{
  await page.waitForTimeout(540)
  const stats=await page.evaluate(()=>new Promise(resolve=>{
   let ts=[]
   function cb(t){
    ts.push(t)
    if(t-ts[0]<2500)return requestAnimationFrame(cb)
    const frames=ts.slice(1).map((v,i)=>v-ts[i]).sort((a,b)=>a-b)
    const canvas=document.querySelector('canvas')
    resolve({fps:+(1000*frames.length/(t-ts[0])).toFixed(1),p95:+frames[Math.floor(.95*frames.length)].toFixed(1),pixels:canvas.width})
   }
   requestAnimationFrame(cb)
  }))
  console.log(name,stats)
 }
 const start=async url=>{await page.goto('file://'+resolve(url)+'#savannah');await page.waitForSelector('#loading',{state:'hidden'});await page.waitForTimeout(1500)}
 const quality=async choice=>{await act('graphics');await page.selectOption('#quality',choice);await act('close')}
 if(process.argv[2]){await start(process.argv[2]);await sample('prior river')}
 await start('dist/Tideway.html')
 console.log(await page.evaluate(()=>{let gl=document.querySelector('canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}))
 await quality('high');await sample('detailed river')
 await quality('lite');await sample('lite river')
 await act('compare');await act('demo');await page.waitForFunction(()=>document.querySelector('#prior').textContent==='16');await page.waitForTimeout(1700)
 for(let mode of ['lite','high']){
   await quality(mode)
   await sample(mode+' split Chatham')
   await act('compare');await sample(mode+' single Chatham')
   if(mode==='lite'){await act('compare');await page.waitForTimeout(1350)}
 }
}finally{await browser.close()}
