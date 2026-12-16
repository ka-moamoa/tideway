import assert from 'node:assert/strict'
import {chance,oddsPanel} from './src/odds.js'

// Keep these tests runnable using just Node in a fresh offline checkout.
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-13,`${a} != ${b}`)
near(chance(100,1),.2602996266117196)
near(chance(100,2),.4545156806175628)
near(chance(100,4),.7061423567692942)
assert.equal(chance(2,4),1)
assert.equal(chance(2,4,0),0)
assert.equal(chance(20,0),0)
assert.equal(chance(100,2,1),.02)
assert.throws(()=>chance(0,1))
assert.throws(()=>chance(100,-1))
assert.throws(()=>chance(100,2,1.5))

function readPanel(years,factor,seed){
  const panel=oddsPanel(years,factor,seed)
  const controls=[...panel.matchAll(/data-act="([^"]+)"/g)].map(m=>m[1])
  assert.deepEqual(controls,['odds-1','odds-2','odds-4','odds-roll'])
  assert.equal(panel.match(/aria-pressed="true"/g).length,1)
  assert.ok(panel.includes(`data-act="odds-${factor}" aria-pressed="true"`))
  const strips=[...panel.matchAll(/class="odds-strip"[^>]*>(.*?)<\/div>/g)]
  assert.equal(strips.length,2)
  return strips.map(([,body])=>{
    const hits=[...body.matchAll(/<i( class="hit")?><\/i>/g)].map(m=>!!m[1])
    assert.equal(hits.length,30)
    return hits
  })
}
for(const years of [2,5,10,25,50,100,200,500,1000]){
  for(const factor of [1,2,4])for(const span of [1,10,30,50]){
    near(chance(years,factor,span),1-Math.max(0,1-factor/years)**span)
  }
  for(const seed of [0,1,2,11,465,.5]){
    const [base,same]=readPanel(years,1,seed)
    const [base2,double]=readPanel(years,2,seed)
    const [base4,four]=readPanel(years,4,seed)
    assert.deepEqual(same,base)
    assert.deepEqual(base2,base)
    assert.deepEqual(base4,base)
    for(let i=0;i<30;i++)assert.ok(base[i]<=double[i]&&double[i]<=four[i])
    if(years===2)assert.ok(four.every(Boolean))
  }
}
assert.match(oddsPanel(2,4),/capped at 100%/)
assert.match(oddsPanel(5,4),/&gt;99.9%/)
assert.match(oddsPanel(100),/<strong>26%<\/strong>.*<strong>45.5%<\/strong>/s)
assert.equal(oddsPanel('100'),oddsPanel(100,2,1))
assert.notDeepEqual(readPanel(5,2,1),readPanel(5,2,2))
assert.notDeepEqual(readPanel(5,2,.313),readPanel(5,2,.312))
console.log('Annual rates, 30-year probabilities, matching rolls, control states and caps passed.')
