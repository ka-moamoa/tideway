import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {launchBrowser} from './browser.mjs'

const url=new URL(process.argv[2]||pathToFileURL(resolve('dist/Tideway.html')))
const out=process.argv[3]||'checks/forecast'
mkdirSync(out,{recursive:true})

// Synthetic hourly members exercise the local file path with one dry day.
// Never download a forecast or attach credentials to the browser profile.
const fixture={schema:'tideway-ensemble/v1',site:'savannah',model:'WeatherNext 3',
  initUtc:'2025-08-04T12:00:00Z',sourceStepHours:1,gridDegrees:0.1,
  samplePoint:{lat:32.1,lon:-81.1},sourceProduct:'weathernext_3_0_0_0p1deg',
  sourceBand:'total_precipitation_1hr',attribution:'Synthetic integration test',
  members:[{id:63,rainMm:Array(24).fill(0)},
    {id:7,rainMm:Array.from({length:24},(_,h)=>h>=6&&h<12?24:2)}]}
const file=(name,data)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))})

const browser=await launchBrowser()
try{
  const page=await browser.newPage({offline:url.protocol==='file:',viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>{console.log(e);errors.push(e.message)})
  page.setDefaultTimeout(45000)
  const root=page.locator('#forecast')
  const button=id=>page.locator('[data-fc="'+id+'"]:visible').first()
  const act=id=>button(id).click()
  const phase=p=>page.locator('#forecast[data-phase="'+p+'"]').waitFor({state:'visible'})
  const ready=async()=>{
    await phase('plan')
    await page.locator('[data-fc="lock"]:enabled').waitFor({state:'visible'})
  }
  const go=async site=>{
    await page.goto('about:blank')
    url.hash=site+'/forecast'
    await page.goto(url.href,{timeout:60000})
    await page.waitForSelector('#world canvas')
    await page.waitForSelector('#loading',{state:'hidden'})
    await ready()
    await page.evaluate(()=>document.fonts.ready)
    assert.match(await root.innerText(),site==='savannah'?/East Park|Savannah/i:/Sweetfield|Pin Point/i)
  }
  const shot=async name=>{
    await page.waitForTimeout(480)
    await page.screenshot({path:out+'/'+name+'.png'})
    // Tall cards can scroll. All controls must still fit horizontally, and
    // actual clicks below must work without forcing an offscreen element.
    const over=await page.evaluate(()=>{
      const panel=document.querySelector('#forecast')
      const failures=[]
      if(document.documentElement.scrollWidth>innerWidth+2 || panel.scrollWidth>panel.clientWidth+2)
        failures.push('page or panel')
      for(const el of document.querySelectorAll('[data-fc],#fcRange,#fcPeriod')){
        const rect=el.getBoundingClientRect()
        if(rect.width>0 && (rect.left< -2 || rect.right>innerWidth+2))
          failures.push(el.dataset.fc||el.id)
      }
      return failures
    })
    assert.deepEqual(over,[],name+' horizontal overflow: '+over.join(', '))
  }
  const choose=async id=>{
    await act('plan-'+id)
    const pressed=await button('plan-'+id).getAttribute('aria-pressed')
    if(pressed!==null)assert.equal(pressed,'true',id+' must be selected')
  }
  const dispatch=async()=>{
    await act('lock');await phase('dispatch')
    for(const id of ['bus-0','bus-1'])await button(id).waitFor()
  }
  const watch=async (id,expected)=>{
    await act(id);await phase('watch')
    const storm=await root.getAttribute('data-storm')
    assert.match(storm,/^[A-D]$/)
    if(expected)assert.equal(storm,expected,'Storm changed during '+id)
    return storm
  }
  const finish=async storm=>{
    await act('result');await phase('result')
    assert.equal(await root.getAttribute('data-storm'),storm,'Result changed the storm')
  }
  const exit=async()=>{
    await act('exit');await root.waitFor({state:'hidden'})
    await page.locator('[data-act="forecast"]:visible').first().waitFor()
  }

  await go('savannah')
  await shot('savannah-plan')
  await choose('homes');await choose('park');await choose('road')
  await dispatch();await shot('savannah-dispatch')
  const storm=await watch('bus-1')
  const range=page.locator('#fcRange')
  await range.press('Home')
  await range.press('ArrowRight')
  assert.ok(Number(await range.inputValue())>0,'Scrubbing must advance the clock')
  await shot('savannah-watch')
  await act('compare')
  await page.locator('#divider').waitFor({state:'visible'})
  const grip=page.locator('#grip')
  const split=Number(await grip.getAttribute('aria-valuenow'))
  await grip.press('ArrowRight')
  assert.ok(Number(await grip.getAttribute('aria-valuenow'))>split,'Comparison slider is stuck')
  await act('peak')
  assert.match(await page.locator('#fcLive').innerText(),/closed.*open/)
  await shot('savannah-compare')
  await act('compare')
  await act('trip')
  await page.waitForFunction(()=>document.querySelector('#fcRide')?.textContent.includes('aboard'))
  await shot('savannah-ride')
  await finish(storm);await shot('savannah-result')
  await finish(await watch('replay',storm))
  await finish(await watch('other',storm))
  await act('retry');await ready()
  await choose('homes');await dispatch()
  await finish(await watch('bus-0',storm))
  await act('badges')
  assert.match(await page.locator('#fcSettings').innerText(),/4 of 4 badges/)
  await act('dismiss')
  await act('new');await ready()
  await act('weather')
  await page.selectOption('#fcPeriod','100')
  await act('apply');await ready()
  assert.match(await root.innerText(),/100-year/)
  await dispatch()
  const burst=await watch('bus-1')
  await finish(burst)
  assert.match(await root.innerText(),/couldn’t get through/)
  await shot('savannah-blocked')
  await exit()

  // Enter again through the sandbox. Failed reads must leave the file picker
  // usable and a good file must replace the storm set without a reload.
  await page.locator('[data-act="forecast"]:visible').first().click()
  await ready()
  await act('weather')
  await page.locator('#fcPeriod').waitFor({state:'visible'})
  const input=page.locator('#fcFile')
  const previous=await page.locator('#fcMessage').textContent()
  await input.setInputFiles(file('invalid.json',{...fixture,members:fixture.members.slice(0,1)}))
  await page.waitForFunction(before=>{
    const text=document.querySelector('#fcMessage')?.innerText
    return text!==before && /ensemble|pack|member/i.test(text||'')
  },previous)
  await shot('weather-error')
  await input.setInputFiles(file('synthetic.json',fixture))
  await page.locator('#fcPeriod').waitFor({state:'hidden'})
  await ready()
  assert.match(await root.innerText(),/WeatherNext 3/i)
  await shot('weather-import')
  await dispatch()
  const imported=await watch('bus-0')
  assert.match(imported,/^[AB]$/,'Only the two imported members are in play')
  await finish(imported);await exit()

  await page.setViewportSize({width:390,height:844})
  await go('pin-point')
  await shot('pin-plan')
  await page.setViewportSize({width:320,height:680})
  await shot('pin-small')
  await choose('homes')
  await page.setViewportSize({width:390,height:844})
  await dispatch();await shot('pin-dispatch')
  const pin=await watch('bus-0')
  await shot('pin-watch');await finish(pin);await shot('pin-result')
  await act('retry');await ready()
  await choose('road');await dispatch()
  await finish(await watch('bus-1',pin))
  await exit()
  assert.deepEqual(errors,[])
  console.log('Forecast Challenge deep links, both maps, replay, project changes, file import and phone controls passed.')
}finally{await browser.close()}
