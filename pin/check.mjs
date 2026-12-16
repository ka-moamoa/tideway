import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lattice,run,defaultSettings} from '../src/model.js'
import {searchIndex} from '../src/search.js'
import data from './city.json' with {type:'json'}
import addresses from './addresses.json' with {type:'json'}
import places from './places.json' with {type:'json'}
const g=lattice(data),network=g.network
assert.deepEqual(data.origin,[-81.0902,31.956])
assert.deepEqual(data.bounds,[-2400,-2000,2400,2400])
assert.equal(g.N,241*221)
assert.ok(g.ground.every(Number.isFinite))
assert.ok(data.buildings.length>1500&&data.roads.length>180)
assert.ok(new Set(addresses.map(a=>a[0])).size===addresses.length)
const index=searchIndex(places,addresses,data.roads)
for(const [n,x,z] of addresses){
 assert.ok(Math.abs(x)<=2400&&z>=-2000&&z<=2400)
 assert.ok(index.find(n).some(a=>a.name===n))
}
for(const [name,kind,x,z] of places){
 assert.ok(index.find(name).some(a=>a.name===name),name)
 assert.ok(Math.abs(x)<=2400&&z>=-2000&&z<=2400)
}
assert.ok(index.find('Pinpoint').some(a=>a.name==='Pin Point'))
assert.ok(index.find('9924 Pin Point Avenue').some(a=>a.kind==='Address'))
assert.equal(g.wet[g.cell(60,860)],2)
assert.equal(g.wet[g.cell(8,440)],0)
assert.equal(g.wet[g.cell(-195,205)],0)
assert.equal(data.bridges.length,2)
assert.equal(network.links.filter(l=>l.b).length,2)
assert.ok(network.exits.length>10&&network.total>100)
const edges=new Set(network.exits)
const from=network.links.find(l=>l.n==='Pin Point Avenue').from
const reachable=new Set([from])
for(const a of reachable)for(const l of network.links){
 if(l.from===a)reachable.add(l.to)
 if(!l.o&&l.to===a)reachable.add(l.from)
}
assert.ok([...reachable].some(a=>edges.has(a)&&network.nodes[a].z<=-1999.9))
const result=run(g,defaultSettings)
assert.equal(result.frames.length,25)
assert.ok(result.frames.every(f=>f.depth.every(d=>Number.isFinite(d)&&d>=0)))
for(const tile of ['00','01','02','10','11','12']){
 const raw=readFileSync(new URL(tile+'.jpg',import.meta.url))
 assert.ok(raw.length>50000&&raw[0]===255&&raw[1]===216)
}
console.log({buildings:data.buildings.length,roads:data.roads.length,links:network.links.length,
 exits:edges.size,dry:network.total,water:g.wet.filter(v=>v===2).length,
 wetCenters:g.homes.filter(i=>g.wet[i]).length,addresses:addresses.length,
 exposed:result.exposed,isolated:result.isolated})
