import assert from 'node:assert/strict'
import debby from './data/debby.json' with {type:'json'}
import {bundledPack,parsePack,selectMembers} from './src/forecastData.js'
import {forcing} from './src/model.js'

const ids=members=>members.map(m=>m.id)
for(const site of ['savannah','pin']){
  const pack=bundledPack(site)
  assert.equal(pack.site,site)
  assert.equal(pack.sourceStepHours,6)
  assert.equal(pack.model,'WeatherNext 2 Mini')
  assert.deepEqual(ids(selectMembers(pack)),[0,1,2,3])
  for(const {id,rainMm} of pack.members){
    assert.equal(rainMm.length,24)
    for(let h=0;h<24;h++)assert.equal(rainMm[h],debby.memberRain6hMm[id][Math.floor(h/6)]/6)
    // Six-hour blocks and daily sums were rounded independently to 6 decimals.
    assert.ok(Math.abs(rainMm.reduce((a,b)=>a+b,0)-debby.memberTotalsMm[id])<2.51e-6)
    // Match the existing 2035 game storm exactly when explicitly rescaled.
    const settings={site,preset:'freq10',rain:104}
    assert.deepEqual(forcing({...settings,shape:'file',imported:{rainMm}}).mm,
      forcing({...settings,shape:'m'+id}).mm)
  }
  pack.members[0].rainMm[0]=0
  assert.ok(bundledPack(site).members[0].rainMm[0]>0)
}
assert.throws(()=>bundledPack('elsewhere'),/Choose/)

// All WeatherNext 3 examples are synthetic. A zero total is valid.
const pulse=(id,hour=0,amount=0)=>({id,rainMm:Array.from({length:24},(_,i)=>i===hour?amount:0)})
const fixture={schema:'tideway-ensemble/v1',model:'WeatherNext 3',site:'savannah',
  initUtc:'2024-02-29T21:00:00Z',sourceStepHours:1,gridDegrees:.1,samplePoint:{lat:32.1,lon:-81.1},
  sourceProduct:'weathernext_3_0_0_0p1deg',sourceBand:'total_precipitation_1hr',
  attribution:'Synthetic test values',members:[pulse(63,23,9.25),pulse(0)]}
const read=props=>parsePack({...fixture,...props},'savannah')
const parsed=read({extra:true})
assert.deepEqual(parsed,fixture)
assert.deepEqual(ids(selectMembers(parsed)),[63,0])
assert.deepEqual(forcing({preset:'import',rain:100,imported:parsed.members[0]}).mm,fixture.members[0].rainMm)
parsed.members[0].rainMm[23]=10
assert.equal(fixture.members[0].rainMm[23],9.25)
assert.equal(parsePack({...fixture,site:'pin',samplePoint:{lat:32,lon:Math.fround(-81.1)}},'pin').site,'pin')
assert.equal(read({initUtc:'2026-05-12T13:00:00Z'}).initUtc,'2026-05-12T13:00:00Z')
assert.throws(()=>parsePack(fixture,'pin'),/Pin Point/)
assert.throws(()=>parsePack(null,'savannah'),/ensemble/)
for(const props of [
  {schema:'savannah-weather/v1'},{model:'WeatherNext 2 Mini'},{site:'pin'},
  {sourceProduct:'wrong'},{sourceBand:'total_precipitation_1hr_mean'},{gridDegrees:1},{sourceStepHours:6},
  {samplePoint:null},{samplePoint:{lat:32,lon:-81.1}},{samplePoint:{lat:32.1,lon:81.1}},
  {samplePoint:{lat:'32.1',lon:-81.1}},{attribution:' '},{attribution:4},
  {initUtc:'2023-01-01T00:00:00Z'},{initUtc:'2024-02-29T02:00:00Z'},{initUtc:'2025-02-29T00:00:00Z'},
  {initUtc:'2026-02-02T24:00:00Z'},{initUtc:'2026-02-02T12:20:00Z'},{initUtc:'2026-02-02T12:00:00'},
  {members:null},{members:[pulse(1)]},{members:Array(65).fill(pulse(0))},{members:[pulse(0),pulse(0)]}
])assert.throws(()=>read(props),Error)
for(const bad of [null,pulse(-1),pulse(64),pulse(.5),pulse('1'),{id:1,rainMm:Array(23).fill(0)},
  {id:1,rainMm:Array(25).fill(0)},{id:1,rainMm:Array(24)},
  ...[-1,1000,NaN,Infinity,'4',null,false].map(mm=>pulse(1,7,mm))
])assert.throws(()=>read({members:[pulse(0),bad]}),Error)

const pack=read({members:Array.from({length:64},(_,i)=>pulse(i,i%24,i))})
const sample=selectMembers(pack)
assert.equal(new Set(ids(sample)).size,4)
assert.ok(sample.every(m=>pack.members.includes(m)))
assert.deepEqual(ids(selectMembers(pack,2)),[0,63])
assert.deepEqual(ids(selectMembers({...pack,members:pack.members.slice().reverse()})),ids(sample))
assert.deepEqual(selectMembers(pack,9),sample)
assert.deepEqual(ids(selectMembers(pack,1)),[32])
assert.throws(()=>selectMembers(pack,0),/positive/)
const equalTotals=read({members:[0,1,6,12,17,23].map((h,i)=>pulse(i,h,25))})
assert.deepEqual(ids(selectMembers(equalTotals,2)),[0,5])
assert.equal(new Set(ids(selectMembers(read({members:[0,1,2,3,4].map(i=>pulse(i))})))).size,4)
console.log('Debby totals, WeatherNext 3 ensemble validation and whole-member selection passed.')
