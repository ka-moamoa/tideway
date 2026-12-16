import {run, lattice, defaultSettings, forcing, sum} from './src/model.js'
import geo from './data/city.json' with {type:'json'}
import debby from './data/debby.json' with {type:'json'}
import pulaski from './data/pulaski.json' with {type:'json'}
import assert from 'node:assert/strict'
assert.equal(pulaski.observedM.length,241)
assert.equal(debby.members,4)
assert.equal(pulaski.initUtc,debby.initUtc)
const grid=lattice(geo)
console.log(geo.dem.w,geo.dem.h,grid.homes.length,grid.network.total,grid.network.links.length)
for(let i=-1;i<5;i++){
 const d={...defaultSettings,preset:'debby',imported:i<0||i===4?debby:{...debby,rainMm:debby.memberRain6hMm[i].flatMap(v=>Array(6).fill(v/6))},rain:i===4?142:100,boundary:pulaski.observedM}
 const {mm,sea}=forcing(d)
 assert.equal(sea(14.3),1.562)
 const r=run(grid,d,[])
 const summary=[i,sum(mm).toFixed(3),(sum(mm)/25.4).toFixed(2),r.exposed,r.closed,r.isolated,r.frames.findIndex(f=>f.closed===r.closed),r.frames.findIndex(f=>f.isolated===r.isolated)]
 assert.ok(r.frames.every((x,h)=>x.tide===pulaski.observedM[h*10]))
 console.log(JSON.stringify(summary))
}
