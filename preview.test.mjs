// Public previews run entirely in a fresh browser context, including saves.
import {launchBrowser} from './browser.mjs'
import {mkdirSync} from 'node:fs'
import assert from 'node:assert/strict'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const out=process.argv[2]||'checks/preview'
const url=process.argv[3]||pathToFileURL(resolve('dist/Tideway.html')).href
mkdirSync(out,{recursive:true})
const browser=await launchBrowser()
try{
 const page=await browser.newPage({viewport:{width:1440,height:900},offline:url.startsWith('file:')})
 const errors=[]
 page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
 page.setDefaultTimeout(40000)
 const view=async id=>{
   await page.waitForTimeout(890)
   await page.screenshot({path:out+'/'+id+'.png'})
   console.log(id,await page.locator('.nBook h2').innerText())
 }
 const key=k=>page.locator('[data-year="'+k+'"]').first()
 const click=k=>key(k).click()
 const at=t=>page.waitForSelector('[data-year="year-'+t+'"][aria-pressed=true]')
 const storage=()=>page.evaluate(()=>localStorage.getItem('tideway-years-1-savannah'))
 await page.goto(url+'#savannah/2060',{timeout:60000})
 await at(0);await view('start')
 await at(1);await view('park')
 await at(2);await view('market')
 await at(3);await view('hub')
 await at(6);await view('end')
 assert.equal(await storage(),null)
 await click('return');await click('start')
 await click('buy-garden');await click('home')
 const saved=await storage()
 assert.ok(saved&&saved.includes('garden'))
 await click('preview');await click('year-6');await click('neighbor-1');await view('second')
 await page.keyboard.press('Escape')
 assert.equal(await storage(),saved)
 await click('resume')
 assert.equal(await key('buy-garden').getAttribute('aria-pressed'),'true')
 await page.goto('about:blank')
 await page.emulateMedia({reducedMotion:'reduce'})
 await page.setViewportSize({width:390,height:844})
 await page.goto(url+'#pin-point/2060',{timeout:60000})
 await at(6);await view('pin')
 assert.match(await page.locator('.nBook h2').innerText(),/Sweetfield/)
 await click('visit-market');await view('pinMarket')
 await click('year-0');await click('year-6');await click('neighbor-2');await view('museum')
 await click('return');assert.equal(await storage(),saved)
 assert.deepEqual(errors,[])
 console.log('Both preview links, album playback, reduced motion and saved progress passed.')
}finally{await browser.close()}
