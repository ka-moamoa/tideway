import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {trafficProfile} from './src/trafficVolume.js'
import {createNetwork} from './src/network.js'

const network=createNetwork([
 {n:'Bay Street',p:[[0,0],[100,0],[200,0],[300,0],[400,0],[500,0]],k:'secondary',o:true},
 {n:'Bay Street',p:[[300,15],[0,15]],k:'secondary',o:true},
 {n:'Commerce',p:[[100,0],[100,70]]},
 {n:'West Bay Street',p:[[200,0],[200,-20]]},
 {n:'Bay Street',p:[[300,0],[300,10]]},
 {n:'Side Street',p:[[400,0],[400,100]]},
 {n:'Bay Street',p:[[0,25],[100,25]],k:'secondary',o:true},
 {n:'Bay Street',p:[[0,90],[100,90]],k:'secondary',o:true}
],()=>0)
const first={name:'Bay Street',link:0,x:12,z:1,aadt:10000,history:{2014:40}}
const archive={year:2023,savannah:[first]}
const original=structuredClone(archive)
const now=trafficProfile(network,archive,'savannah')
const prior=trafficProfile(network,archive,'savannah',2014)
assert.equal(now.nearest(0).year,2023)
assert.equal(now.nearest(0).station,first)
assert.equal(now.nearest(1).aadt,10000)
assert.equal(now.nearest(5).station,first) // opposite lane
assert.ok(now.weights[0]>1&&now.weights[0]===now.weights[5])
assert.equal(prior.nearest(5).aadt,40)
assert.equal(prior.nearest(5).year,2014)
assert.equal(prior.weights[0],Math.fround(.36))
for(const id of [4,6,7,9,10,11]){
 assert.equal(now.nearest(id),null) // remote, other name, disconnected, or absent
 assert.equal(now.weights[id],1)
}
assert.equal(trafficProfile(network,archive,'savannah',2016).nearest(0).year,2023)
assert.equal(trafficProfile(network,archive,'pin').nearest(0),null)
assert.deepEqual(archive,original)
const other={...first,link:3,x:320,aadt:100000}
const combined=trafficProfile(network,{...archive,savannah:[first,other]},'savannah')
assert.equal(combined.nearest(0).aadt,10000)
assert.equal(combined.nearest(1).aadt,10000)
assert.equal(combined.nearest(2).aadt,100000)
assert.equal(combined.weights[3],Math.fround(2.3))

const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const actual=read('data/traffic.json')
for(const site of ['savannah','pin']){
 const {roads}=read((site==='savannah'?'data':'pin')+'/city.json')
 const net=createNetwork(roads,()=>0)
 const current=trafficProfile(net,actual,site)
 for(const year of [2014,2016,2017,2022,2023]){
   const layer=trafficProfile(net,actual,site,year)
   for(const station of actual[site]){
     const result=layer.nearest(station.link)
     assert.equal(result.station,station)
     assert.equal(result.aadt,station.history[year]??station.aadt)
     assert.equal(result.year,station.history[year]?year:actual.year)
   }
 }
 const matched=net.links.filter((link,i)=>{
   const record=current.nearest(i)
   if(record)assert.equal(link.n,record.station.name)
   return record
 })
 assert.ok(matched.length>actual[site].length)
 console.log(site,actual[site].length,'traffic stations,',matched.length,'visually weighted road links')
}
