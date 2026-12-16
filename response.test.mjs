import assert from 'node:assert/strict'
import {centroid,defaultSettings,lattice,run,sum} from './src/model.js'
import {begin,districts,event,responseAt,yearRun} from './src/years.js'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}

// Enough water to reach capacity. Only the center and its four direct
// neighbors are in range, so the expected volume includes the radial taper.
const flat=lattice({dem:{x:-70,z:-70,w:3,h:3,step:70,v:Array(9).fill(10)},water:[],roads:[],buildings:[]})
const blackout={...defaultSettings,power:false,imported:{rainMm:Array(24).fill(100)}}
const dispatch={x:0,z:0,start:10}
const hourly=.032*70**2*(1+4*2*(1-70/95))
const idle=run(flat,blackout)
assert.deepEqual(run(flat,{...blackout,response:dispatch}),idle)
for(const invalid of [{x:NaN},{z:Infinity},{start:-1},{start:10.5},{start:'10'},{start:24}]){
  assert.deepEqual(run(flat,blackout,[],12,{...dispatch,...invalid}),idle)
}
for(const steps of [12,24]){
  const test=run(flat,blackout,[],steps,dispatch)
  for(const f of test.frames){
    const expected=f.hour>10&&f.hour<=16?hourly:0
    assert.ok(Math.abs(f.pumped-expected)<.0001)
  }
  assert.ok(Math.abs(test.volume.pump-6*hourly)<.001)
}

for(const [site,map] of Object.entries({savannah:city,pin})){
  const grid=lattice(map),areas=districts(grid,map.buildings.map(b=>centroid(b.p)),site)
  for(const turn of [0,1,3,4])assert.equal(responseAt({...begin(site),turn},areas,0),null)
  for(const turn of [2,5]){
    const state={...begin(site),turn}, {settings}=event(state)
    const {name,area}=areas[0],response=responseAt(state,areas,0),{start}=response
    const base=yearRun(grid,{settings,actions:[]}),sent=yearRun(grid,{settings,actions:[],response})
    assert.deepEqual(sent.frames.slice(0,start+1),base.frames.slice(0,start+1))
    assert.deepEqual(sent.frames.filter(f=>f.pumped>0).map(f=>f.hour),Array.from({length:6},(_,i)=>start+i+1))
    const v=sent.volume
    assert.ok(Math.abs(v.pump-sum(sent.frames.map(f=>f.pumped)))<1e-6)
    assert.ok(Math.abs(v.residual)<1e-5*(v.rain+v.inlet))
    const a=area.measure(base),b=area.measure(sent)
    assert.ok(b.exposed<a.exposed||b.cut<a.cut)
    console.log(name,settings.preset,start,Math.round(v.pump),'m³ pumped,',a.exposed-b.exposed,'exposures avoided,',a.cut-b.cut,'road hours saved')
  }
}
