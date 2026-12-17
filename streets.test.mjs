import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {lattice} from './src/model.js'
import {hasShoulder,roadWidth,streetAtlas} from './src/streets.js'

// Check the GPU lookup at each edge of the city and along every road.
// Texture addresses are in RGBA texels, with a 16 m directory cell.
function records({data},x,z){
 const col=Math.min(299,Math.floor((x+2400)/16)),row=Math.min(274,Math.floor((z+2000)/16))
 const cell=4*(row*300+col),base=data[cell]*4,end=base+8*data[cell+1]
 assert.ok(end<=data.length)
 const lines=[]
 for(let i=base;i<end;i+=8)lines.push(data.subarray(i,i+8))
 return lines
}
const links=[
 {from:0,to:1,p:[[-2400,-2000],[-2400,-2000],[-2360,-2000]],k:'secondary',o:true},
 {from:1,to:2,p:[[-2360,-2000],[-2300,-2000]],k:'primary',b:true},
 {from:3,to:4,p:[[2400,2400],[2360,2360]],k:'service'}
]
const test=streetAtlas({links,nodes:Array(5)},false).image
assert.equal(records(test,-2399,-1993).length,1)
assert.equal(records(test,-2400,-2000)[0][4],-6.5)
assert.equal(records(test,2400,2400)[0][4],Math.fround(2.3))
assert.equal(records(test,-2312,-2000).length,0)
assert.equal(records(test,0,0).length,0)
for(const dir of ['data','pin']){
 const pin=dir==='pin'
 const {network}=lattice(JSON.parse(readFileSync(new URL('./'+dir+'/city.json',import.meta.url))))
 const atlas=streetAtlas(network,pin).image
 assert.ok(atlas.data.byteLength<6*1024*1024)
 let tested=0
 for(const road of network.links){
   if(road.b)continue
   const {p}=road
   for(let i=1;i<p.length;i++){
     const [x,z]=p[i-1],dx=p[i][0]-x,dz=p[i][1]-z
     if(!dx&&!dz)continue
     const steps=Math.ceil(Math.hypot(dx,dz)/10)
     for(let j=0;j<steps;j++){
       const bin=records(atlas,x+dx*(j+.5)/steps,z+dz*(j+.5)/steps)
       assert.ok(bin.some(r=>r[0]===Math.fround(x)&&r[1]===Math.fround(z)&&
         r[2]===Math.fround(dx)&&r[3]===Math.fround(dz)&&
         r[4]===Math.fround((road.o?-.5:.5)*roadWidth(road))&&(r[5]<0)===hasShoulder(road,pin)),road.n)
       tested++
     }
   }
 }
 console.log(dir,tested,'street samples covered')
}
