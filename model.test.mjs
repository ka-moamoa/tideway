import assert from 'node:assert/strict'
import {run,lattice,defaultSettings,comparison,tools,forcing,sum} from './src/model.js'
import geo from './data/city.json' with {type:'json'}
import debby from './data/debby.json' with {type:'json'}
import pulaski from './data/pulaski.json' with {type:'json'}
const g=lattice(geo),s={...defaultSettings}
assert.equal(g.homes.length,8628)
assert.equal(g.network.links.length,5360)
assert.ok(Math.abs(sum(forcing(s).mm)-206)<1e-4)
const base=run(g,s)
assert.equal(base.frames.length,25)
assert.equal(base.frames[0].exposed,0)
assert.equal(base.exposed,1317)
assert.ok(base.frames.every(f=>f.isolated===f.lost.length&&f.depth.every(v=>v>=0&&Number.isFinite(v))))
const at={x:-30.14561179,z:165.147745,angle:0}
for(const type of Object.keys(tools)){
 const p=run(g,s,[{...at,type}])
 const effects=comparison(g,base,p)
 assert.equal(p.exposed,base.exposed+effects.newly-effects.spared)
 assert.ok(p.frames.every(f=>f.isolated===f.lost.length))
 if(type==='pump'){
  assert.deepEqual(effects,{spared:6,newly:0,worse:0})
  assert.equal(p.closed,1655)
  assert.equal(p.isolated,1285)
 }
 if(['homes','road'].includes(type))assert.deepEqual(p.peak,base.peak)
 if(type==='road')assert.ok(p.closed<=base.closed)
 if(type==='homes')assert.ok(p.exposed<=base.exposed)
 console.log(type,p.exposed,p.closed,p.isolated,effects)
}
const disabled=run(g,{...s,power:false},[{...at,type:'pump'}])
assert.deepEqual(disabled.peak,base.peak)
const test={...s,preset:'debby',imported:debby,boundary:pulaski.observedM}
assert.equal(forcing(test).sea(14.3),1.562)
assert.equal(pulaski.initUtc,debby.initUtc)
const d=run(g,test)
assert.deepEqual([d.exposed,d.closed,d.isolated],[38,83,46])
assert.ok(d.frames.every((x,h)=>x.tide===pulaski.observedM[h*10]))
console.log('Simulation checks passed')
