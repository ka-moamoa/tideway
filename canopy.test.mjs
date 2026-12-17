import assert from 'node:assert/strict'
import * as T from 'three'
import {grove} from './src/canopy.js'
import {lattice} from './src/model.js'
import {neighborhoodLayer} from './src/neighborhoods.js'

const kinds=['oak','pine','palm','cypress','shade','flower']
const trees=kinds.map((kind,i)=>({x:40*i+5,z:6,kind,size:6}))
const data={
 buildings:[],roads:[],water:[],parks:[],
 dem:{w:12,h:2,x:0,z:0,step:20,v:Array.from({length:24},(_,i)=>i===13?12:3)}
}
const g=lattice(data)
const make=()=>grove(g,[],data,{detail:{value:1}},{inside:()=>true,trees})
const a=make(),b=make()
assert.equal(a.children.length,kinds.length)
for(const [i,m] of a.children.entries()){
 const copy=b.children[i]
 assert.ok(m.isInstancedMesh&&m.castShadow&&m.receiveShadow)
 assert.equal(m.count,1)
 assert.deepEqual(m.instanceMatrix.array,copy.instanceMatrix.array)
 assert.deepEqual(m.instanceColor.array,copy.instanceColor.array)
 const {position,normal}=m.geometry.attributes
 assert.ok(position.count/3<=300)
 assert.ok(normal.array.every(Number.isFinite))
 m.geometry.computeBoundingBox()
 assert.ok(m.geometry.boundingBox.min.y<0)
 // Root shares the terrain triangle. The diagonal's fourth corner is on a hill.
 assert.equal(m.instanceMatrix.array[13],3)
}
// A road incident temporarily hides the entire trunk and crown together.
const layer=neighborhoodLayer(new T.Scene(),g,a,()=>{})
layer.roadView([{x:5,z:6,angle:0,link:1}])
assert.ok(a.children[0].instanceMatrix.array[13]<-1000)
assert.equal(a.children[1].instanceMatrix.array[13],3)
layer.roadView([])
assert.equal(a.children[0].instanceMatrix.array[13],3)
console.log('Canopy species, deterministic placement, terrain anchoring and road clearance passed.')
