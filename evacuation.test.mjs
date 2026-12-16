import assert from 'node:assert/strict'
import {evacuation,tripPosition} from './src/evacuation.js'
import {createNetwork} from './src/network.js'
import {centroid,lattice} from './src/model.js'
import {advance,begin,districts,event,projects,responseAt,restore,saveYears,toggle,yearRun} from './src/years.js'
import {hubs} from './src/blocks.js'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}

// Downstream closures on either bounding hour matter even if the first
// road stays open. No reverse escape via an incoming one-way link.
function fixture(blockAt=-1,reverse=false){
  const network=createNetwork([
    {p:[[0,0],[3,0]],n:'Front',o:true},
    {p:reverse?[[10,0],[3,0]]:[[3,0],[10,0]],n:'Exit',o:true}
  ],()=>0,[-10,-10,10,10])
  const d=[0,1,2].map(i=>({i,name:'A',x:1,z:0,road:network.nearest(1,0,false)}))
  const frames=Array.from({length:25},(_,h)=>({blocked:[0,+(h===blockAt)]}))
  return evacuation({network},d,{turn:1,growth:[0],zone:1},{frames})
}
for(const h of [8,9]){
  const [early,late]=fixture(h).options
  assert.ok(!early.open&&late.open)
  assert.equal(early.reason,'No open route to the edge')
  assert.equal(early.served,0)
  assert.equal(early.trips.length,0)
}
assert.ok(fixture(-1,true).options.every(o=>!o.open))
const shuttle=fixture().options[0]
assert.deepEqual(tripPosition(shuttle,8),{x:1,z:0})
assert.deepEqual(tripPosition(shuttle,8.5),{x:5.5,z:0})
assert.deepEqual(tripPosition(shuttle,8.125),{x:2.125,z:0})
assert.equal(tripPosition(shuttle,9),null)
assert.equal(tripPosition(shuttle,7),null)
assert.equal(tripPosition(null,8),null)
assert.equal(tripPosition(fixture(9).options[0],8.5),null)
for(const turn of [0,2,6])assert.equal(evacuation(null,null,{turn}),null)

for(const [site,map] of Object.entries({savannah:city,pin})){
  const grid=lattice(map),d=districts(grid,map.buildings.map(b=>centroid(b.p)),site)
  const local=site==='savannah'?0:1
  for(const turn of [1,3,4,5]){
    for(const path of [0,1,2]){
      const s={...begin(site,path),turn,growth:Array(turn).fill(0)}
      const {settings}=event(s)
      const built=yearRun(grid,{settings,actions:[]})
      const call=evacuation(grid,d,s,built)
      assert.equal(call.need,call.blocks.reduce((n,b)=>n+b.need,0))
      assert.equal(call.urgent,call.blocks.reduce((n,b)=>n+b.urgent,0))
      assert.equal(call.options.length,6)
      // Both tactics must remain possible somewhere even in the
      // unbuilt version of every climate on both maps.
      for(const mode of [0,1])assert.ok(call.options.some(o=>o.mode===mode&&o.open))
      const extra=evacuation(grid,d,s,built,[local])
      for(const [j,o] of call.options.entries()){
        const b=call.blocks[o.i]
        assert.equal(o.capacity+(o.i===local?6:0),extra.options[j].capacity)
        assert.equal(o.open,extra.options[j].open)
        assert.equal(o.end,o.start+1)
        if(turn===5)assert.ok(o.end<=responseAt(s,d,0).start)
        if(!o.open){
          assert.ok(o.reason&&!o.served&&!o.urgentServed&&!o.trips.length)
          continue
        }
        const trip=o.trips[0]
        assert.ok(trip.bus&&trip.count===o.served)
        assert.equal(o.served,Math.min(o.capacity,b.need-(o.mode?b.urgent:0)))
        assert.equal(o.urgentServed,o.mode?0:b.urgent)
        const [x,z]=trip.path.at(-1)
        assert.ok(grid.network.exits.some(i=>grid.network.nodes[i].x===x&&grid.network.nodes[i].z===z))
        const pos=tripPosition(o,o.start+.7)
        assert.ok(Math.abs(pos.x-o.view.x)<=o.view.spanX/2+1e-6&&Math.abs(pos.z-o.view.z)<=o.view.spanZ/2+1e-6)
      }
      if(path!==1||turn!==1)continue
      // A 2030 road lift plus a solar stop unlocks both 2035 waves on
      // a street that had been cut before the coach could leave.
      const first=toggle(begin(site),local,'road')
      const earned=advance(first,{stats:[0,0,0,0,0,0],medals:[[false],[false],[true]],
        blocks:d.map(()=>({wet:0,cut:0,entries:0})),grant:{i:local,kind:'hub'}})
      const resumed=restore(saveYears(earned),site)
      const revised=yearRun(grid,{settings,actions:projects(d,resumed)})
      const choices=evacuation(grid,d,resumed,revised,hubs(resumed))
      assert.equal(call.options[2*local+1].open,false)
      assert.ok(choices.options[2*local+1].open)
      assert.equal(choices.options[2*local].served,18)
      assert.equal(choices.options[2*local].served-call.options[2*local].served,6)
      assert.deepEqual(call,evacuation(grid,d,s,built))
      console.log(site,d[local].name,'coach connection restored, shuttle carries 18')
    }
  }
}
console.log('Evacuation calls passed on both maps across all climates.')
