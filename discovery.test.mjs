// Run with node discovery.test.mjs. All unlocks below come from the solver
// with real Savannah or Pin Point geometry and the default coastal storm.
import assert from 'node:assert/strict'
import {centroid,defaultSettings,lattice,run,tools} from './src/model.js'
import {lessons,discover} from './src/discovery.js'
import savannah from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}

const titles=new Map(lessons.map(l=>[l.id,l.title])),seen=new Set()
assert.equal(titles.size,lessons.length)
assert.ok(lessons.length>=7&&lessons.length<=9)
for(const {id,title,clue} of lessons)assert.ok(id&&title&&clue)
const off={...defaultSettings,power:false}
const at=(type,x=1140,z=1760)=>({type,x,z,angle:0})

function scenario(geo){
 const g=lattice(geo),centers=geo.buildings.map(b=>centroid(b.p))
 // A plan with no equipment has identical water and road inputs with or
 // without grid power. Use a matching unbuilt run for each settings object.
 const unbuilt=new Map()
 const test=(actions,id,state=defaultSettings)=>{
   if(!unbuilt.has(state))unbuilt.set(state,run(g,state))
   const base=unbuilt.get(state)
   assert.deepEqual(discover(g,centers,base,base,[],state),[])
   assert.ok(actions.reduce((s,a)=>s+tools[a.type].cost,0)<=12)
   for(const a of actions)assert.equal(g.wet[g.cell(a.x,a.z)],0)
   const plan=run(g,state,actions)
   const inspect=()=>discover(g,centers,base,plan,actions,state)
   const result=inspect(),ids=result.map(d=>d.id)
   assert.deepEqual(inspect(),result)
   assert.equal(new Set(ids).size,ids.length)
   if(id)assert.ok(ids.includes(id),`Missing ${id} for ${JSON.stringify(actions)}: ${ids}`)
   for(const d of result){
     assert.deepEqual(Object.keys(d).sort(),['id','title','tryNext','why'])
     assert.equal(d.title,titles.get(d.id))
     assert.ok(d.why&&d.tryNext&&!/undefined|NaN/.test(d.why))
     seen.add(d.id)
   }
   return {plan,ids,result}
 }
 const road=(x,z)=>{
   const point=g.network.nearest(x,z,false)
   assert.ok(point.distance<95)
   return {type:'road',x:point.x,z:point.z,angle:point.angle}
 }
 return {test,road}
}

const city=scenario(savannah)
city.test([at('ditch')],'credit')
city.test([at('basin')],'storage')
city.test([at('wall')],'wall')
city.test([at('homes')],'entry')
const silent=city.test([at('pump')],'blackout',off)
assert.equal(silent.plan.volume.pump,0)
assert.ok(!silent.ids.includes('backup'))
const restored=city.test([at('pump'),at('backup')],'backup',off)
assert.ok(restored.plan.volume.pump>0&&!restored.ids.includes('blackout'))
const separate=city.test([at('pump'),at('backup',-551,730)],null,off)
assert.equal(separate.plan.volume.pump,0)
assert.ok(!separate.ids.includes('backup'))
const drones=city.test([at('swarm')],'drones')
assert.equal(drones.plan.frames.filter(f=>f.pumped>0).length,6)
const pump=city.test([at('pump',-551,730)],'beyond')
assert.ok(!pump.ids.includes('blackout')&&!pump.ids.includes('drones'))
const coastal=scenario(pin)
coastal.test([coastal.road(-820,280)],'road')
assert.deepEqual(seen,new Set(titles.keys()))
console.log('Verified all',seen.size,'free-build discoveries on the two study maps.')
