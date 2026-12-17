import assert from 'node:assert/strict'
import {gridLighting} from './src/gridLight.js'

const grid=gridLighting(),state=()=>grid.uniforms.gridFault.value.toArray()
const clear=[0,0,0,0],off=[1304,108,220**2,1]
const run={},other={}
const fault={x:1304,z:108,radius:220,start:3,end:5,i:2}
const frame=hour=>({hour,blackout:hour>=3&&hour<5?fault:null})
grid.update(frame(2),run)
assert.deepEqual(state(),clear)
grid.update(frame(3),run)
assert.deepEqual(state(),off)
assert.equal(grid.tick(1),false)
grid.update(frame(4),run)
const on=frame(5)
grid.update(on,run)
assert.equal(grid.tick(.525),true)
assert.equal(state()[3],.5)
grid.update(on,run) // Repaint the same frame after a camera or lighting toggle.
assert.equal(state()[3],.5)
grid.update(frame(6),run)
assert.equal(grid.tick(.525),true)
assert.deepEqual(state(),[1304,108,220**2,0])
assert.equal(grid.tick(.1),false)
for(const [target,sim,motion] of [[on,other,true],[on,run,false],[frame(8),run,true],[frame(2),run,true],[null,null,false]]){
 grid.update(frame(4),run)
 assert.deepEqual(state(),off)
 grid.update(target,sim,motion)
 assert.deepEqual(state(),clear)
 assert.equal(grid.tick(.2),false)
}
grid.update(frame(4),run)
grid.update(on,run)
grid.tick(.1)
grid.update(frame(3),run)
assert.deepEqual(state(),off)
assert.equal(grid.tick(.5),false)
grid.update(null,null,false)
assert.deepEqual(state(),clear)
console.log('Grid lighting follows local faults, restoration, rewind, motion preferences and scene changes.')
