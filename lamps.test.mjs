import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {lattice} from './src/model.js'
import {createLamps,lampGround} from './src/lamps.js'
import {gridLighting,gridShader} from './src/gridLight.js'

function lamps(geo,pin=false,parks,gridUniforms){
 const scene=new T.Scene(),g=lattice(geo)
 g.pin=pin
 const {draw,map}=createLamps(scene,g,geo,parks,gridUniforms)
 const group=scene.getObjectByName('Streetlights')
 const [posts,heads]=group.children
 function intensity(x,z){
   const {data,width,height}=map.image
   return data[Math.floor((2400-z)/4400*height)*width+Math.floor((x+2400)/4800*width)]
 }
 return {group,posts,heads,draw,intensity,g,positions:heads.geometry.attributes.position}
}

const geo={dem:{x:-600,z:-300,w:61,h:31,step:20,v:new Array(61*31).fill(3)},buildings:[],water:[],
 roads:[{k:'service',p:[[-540,0],[540,0]]},{k:'residential',b:true,p:[[-540,-200],[540,-200]]}]}
assert.equal(lamps(geo).positions.count,0)
const park=lamps(geo,false,{lamps:[[2,175]],riverLights:[[250,7,-244]]})
assert.equal(park.positions.count,2)
assert.ok(park.intensity(2,175)>130&&park.intensity(250,-244)>130)
assert.equal(park.intensity(2,-175),0)
const deck=lamps(geo,false,{bridgeLights:[[14,124,31,-1.3],[14,63,45,1]]})
assert.equal(deck.positions.count,2)
assert.equal(deck.intensity(14,45),0)
assert.equal(deck.heads.geometry.attributes.lamp.getY(0),-1)
assert.equal(deck.heads.geometry.attributes.lamp.getY(1),1)

geo.roads.push({k:'residential',p:[[-130,100],[130,100]]})
geo.buildings.push({p:[[-95,90],[-40,90],[-40,110],[-95,110]]})
const road=lamps(geo)
assert.ok(road.positions.count>1)
for(let i=0;i<road.positions.count;i++){
 const x=road.positions.getX(i),z=road.positions.getZ(i)
 assert.ok(x< -95||x> -40)
 assert.ok(Math.abs(Math.abs(z-100)-4.05)<.001)
 assert.ok(road.intensity(x,z)>100)
 assert.equal(road.intensity(x,-z),0)
}
assert.deepEqual(road.positions.array,lamps(geo).positions.array)

// A reused lighting scene must retain the live circuit uniforms across
// an outage and restoration, even when its visible poles haven't moved.
const circuit=gridLighting()
const rig=lamps(geo,false,{lamps:[[30,152]]},circuit.uniforms)
const shader={...T.ShaderLib.lambert,uniforms:{}}
rig.posts.material.onBeforeCompile(shader)
assert.ok(shader.vertexShader.includes(gridShader))
assert.ok(rig.heads.material.vertexShader.includes(gridShader))
assert.ok(lampGround.includes('gridSupply('))
assert.equal(shader.uniforms.gridFault,circuit.uniforms.gridFault)
assert.equal(rig.heads.material.uniforms.gridFault,circuit.uniforms.gridFault)
rig.draw([0,100,150,20,45],true,1)
const transforms=rig.posts.instanceMatrix.version
const run={},blackout={x:0,z:100,radius:220,start:3,end:5}
circuit.update({hour:4,blackout},run)
assert.deepEqual(shader.uniforms.gridFault.value.toArray(),[0,100,220**2,1])
circuit.update({hour:5},run)
circuit.tick(2)
rig.draw([0,100,150,20,45],true,1)
assert.equal(rig.heads.material.uniforms.gridFault.value.w,0)
assert.equal(rig.posts.instanceMatrix.version,transforms)
assert.equal(rig.group.children.length,2)

for(const [dir,pose] of [['data',[68,244,163,19,54]],['pin',[40,189,183,34,54]]]){
 const map=JSON.parse(readFileSync(new URL('./'+dir+'/city.json',import.meta.url)))
 const {group,posts,heads,draw,intensity,g,positions}=lamps(map,dir==='pin')
 for(let i=0;i<positions.count;i++){
   const x=positions.getX(i),z=positions.getZ(i)
   assert.equal(g.wet[g.cell(x,z)],0)
   assert.ok(intensity(x,z)>60)
 }
 draw(pose,true,0,true)
 assert.ok(group.visible&&posts.visible&&posts.count>0&&!heads.visible)
 const nearby=posts.count
 draw(pose,false,.6,true)
 assert.ok(posts.visible&&posts.count<nearby&&heads.visible)
 assert.equal(heads.material.uniforms.level.value,.6)
 draw([0,0,2000,0,64],true,1)
 assert.ok(heads.visible&&!posts.visible)
 draw(pose,true,1,false)
 assert.equal(group.visible,false)
 console.log(dir,positions.count,'streetlights, ground alignment, detail and visibility passed.')
}
