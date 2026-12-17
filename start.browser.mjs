import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {launchBrowser} from './browser.mjs'

const base=new URL(process.argv[2]||pathToFileURL(resolve('dist/Tideway.html')))
base.hash=''
const out=process.argv[3]||'checks/start'
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
async function session(name){
 const touch=name==='phone',errors=[]
 const page=await browser.newPage({offline:base.protocol==='file:',hasTouch:touch,
   viewport:touch?{width:390,height:844}:{width:1366,height:800},
   reducedMotion:touch?'reduce':'no-preference'})
 page.setDefaultTimeout(30000)
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,300))})
 const root=page.locator('#starter')
 const phase=k=>page.locator('#starter[data-step="'+k+'"]').waitFor()
 const control=k=>root.locator('[data-learn="'+k+'"]:visible').first()
 const press=k=>touch?control(k).tap():control(k).click()
 const act=k=>page.locator('[data-act="'+k+'"]:visible').first().click()
 async function visit(hash=''){
   await page.goto('about:blank') // A hash-only navigation would keep the old document.
   await page.goto(base.href+hash,{timeout:60000})
   await page.locator('#world canvas').waitFor()
   await page.locator('#loading').waitFor({state:'hidden'})
 }
 async function sandbox(){
   await root.waitFor({state:'hidden'})
   await page.locator('#build').waitFor()
   assert.deepEqual(errors,[])
 }
 async function check(step){
   await phase(step)
   const capture=['intro','pin','play','scrub','build','place','split','road','backup','dispatch','done'].includes(step)
   await page.waitForTimeout(step==='intro'&&!touch?3250:capture?1050:320)
   if(capture)await page.screenshot({path:out+'/'+name+'-'+step+'.png'})
   const clipped=await root.locator('button:visible,input:visible,h1:visible,h2:visible,p:visible').evaluateAll(items=>
     items.filter(el=>{
       const r=el.getBoundingClientRect()
       return r.left< -2||r.top< -2||r.right>innerWidth+2||r.bottom>innerHeight+2||el.scrollWidth>el.clientWidth+3
     }).map(el=>el.dataset.learn||el.id||el.textContent.slice(0,40)))
   assert.deepEqual(clipped,[],name+' '+step+' clipped controls: '+clipped.join(', '))
   assert.deepEqual(errors,[])
 }
 try{
   if(name==='resume'){
     await visit()
     await phase('intro');await press('begin');await phase('pin');await press('pin')
     await phase('play');await press('play');await phase('scrub')
     await page.reload({timeout:60000});await phase('intro');await press('resume')
     await phase('scrub')
     await press('chapters')
     assert.equal(await root.locator('dialog button:disabled').count(),3)
     await press('chapter-0');await phase('pin')
     await press('exit');await sandbox()
     await visit();await sandbox()
     console.log('Interrupted lesson resumed and opting out persisted.')
     return
   }
   if(touch){await visit('#savannah');await sandbox()}
   await visit(touch?'#savannah/start':'')
   await check('intro')
   assert.equal(await page.locator('#build').isVisible(),false)
   await press('begin')
   for(const step of ['pin','play']){await check(step);await press(step)}
   if(!touch)await phase('running')
   await check('scrub')
   const scrub=page.locator('#learnTime')
   if(touch){
     const box=await scrub.boundingBox()
     await page.touchscreen.tap(box.x+box.width*.81,box.y+box.height*.5)
   }else{
     for(let i=0;i<7;i++)await scrub.press('ArrowRight')
   }
   for(const step of ['impact','build','garden','place','compare']){await check(step);await press(step)}
   await check('split')
   for(const count of [7,4])assert.match(await root.innerText(),new RegExp('\\b'+count+'\\b'))
   const grip=page.locator('#grip')
   await grip.focus()
   const original=Number(await grip.getAttribute('aria-valuenow'))
   if(touch){
     const pos=await grip.boundingBox()
     await page.mouse.move(pos.x+pos.width/2,pos.y+pos.height/2)
     await page.mouse.down()
     await page.mouse.move(pos.x-35,pos.y+pos.height/2,{steps:6})
     await page.mouse.up()
     assert.ok(Number(await grip.getAttribute('aria-valuenow'))<original-6)
   }else{
     for(let i=0;i<5;i++)await page.keyboard.press('ArrowLeft')
     assert.equal(Number(await grip.getAttribute('aria-valuenow')),original-10)
   }
   await press('access')
   for(const step of ['road','power','backup']){await check(step);await press(step)}
   await check('dispatch');await press(touch?'late':'early')
   if(!touch)await phase('ride')
   await check('done')
   assert.match(await root.innerText(),touch?/\b20\b/:/\b12\b/)
   if(touch){
     await press('other');await check('done')
     assert.match(await root.innerText(),/12 riders/)
     await press('chapters')
     assert.equal(await root.locator('dialog button:disabled').count(),0)
     await press('close')
     await press('keep');await sandbox()
     await page.waitForFunction(()=>document.getElementById('prior').textContent==='7'&&document.getElementById('later').textContent==='4')
   }else{
     await press('sandbox');await sandbox()
   }
   await visit();await sandbox()
   if(!touch){
     await act('compare');await act('demo')
     await page.waitForFunction(()=>document.getElementById('later').textContent==='4')
     await act('compare')
     const plan=()=>page.evaluate(()=>['count','elapsed'].map(id=>document.getElementById(id).textContent))
     const before=await plan()
     assert.deepEqual(before,['1','17:00'])
     await act('help');await act('start');await phase('intro');await press('exit');await sandbox()
     assert.deepEqual(await plan(),before)
     await act('campaign')
     await page.locator('[data-year=tutorial]').click()
     await phase('intro');await press('exit');await sandbox()
     assert.deepEqual(await plan(),before)
   }
   console.log(name,'Start Here, comparison, departure and Sandbox return passed.')
 }finally{await page.close()}
}
try{
 for(const name of ['phone','desktop','resume'])await session(name)
}finally{await browser.close()}
