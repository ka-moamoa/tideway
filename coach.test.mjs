import assert from 'node:assert/strict'
import {coach} from './src/coach.js'
import {centroid,defaultSettings,lattice,run} from './src/model.js'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}

const point=(type,x=0,z=0)=>({type,x,z,angle:0})
const grid=lattice({
 dem:{w:31,h:31,x:-300,z:-300,step:20,v:Array(961).fill(3)},
 water:[],roads:[{p:[[-100,0],[100,0]]}],
 buildings:[[0,0],[0,0],[20,0],[200,200]].map(v=>({p:[v]}))
})
const centers=[[0,0],[0,0],[20,0],[200,200]]
function sample(depth,cut=0){
 const peak=new Float32Array(grid.N),deck=peak.slice()
 for(const i of grid.homes)peak[i]=depth
 const frames=Array.from({length:25},(_,h)=>({blocked:[+(h>0&&h<=cut)]}))
 return {peak,deck,frames}
}
const base=sample(.31,4),dry=sample(0),below=sample(.149),shallow=sample(.19)
const msg=(type,plan=base,actions=[],state={})=>coach(grid,centers,base,plan,[...actions,point(type)],state).feedback
assert.equal(coach(grid,centers,dry,dry,[]).spot,null)
assert.equal(coach(grid,centers,base,below,[]).spot,null)
assert.match(coach(grid,centers,base,base,[]).feedback,/3 exposed buildings/)
assert.deepEqual(coach(grid,centers,base,base,[]).spot,{x:0,z:0})
grid.wet[grid.cell(0,0)]=1
const onLand=coach(grid,centers,base,base,[]).spot
assert.equal(grid.wet[grid.cell(onLand.x,onLand.z)],0)
grid.wet.fill(0)
assert.match(msg('garden',shallow),/fell at 3 buildings/)
assert.match(msg('pump',dry),/spares 3 of 3/)
assert.match(msg('pump',base,[],{power:false}),/no power/)
assert.match(msg('backup'),/No pump/)
assert.match(msg('backup',base,[point('pump',260,260)]),/No pump/)
assert.match(msg('backup',base,[point('pump')]),/Backup connected/)
assert.match(msg('pump',base,[point('backup')],{power:false}),/70%/)
for(const type of ['swarm','vault'])assert.match(msg(type,base,[point('backup')],{power:false}),/needs grid power/)
assert.match(msg('road',sample(.31,1)),/4 to 1/)
assert.match(msg('road'),/still closes/)
assert.match(coach(grid,centers,dry,base,[point('wall')]).feedback,/newly exposes 3/)
assert.match(coach(grid,centers,dry,dry,[point('ditch')]).feedback,/No buildings within/)
const raised=sample(.31)
raised.deck[grid.cell(0,0)]=.915
assert.match(msg('homes',raised),/spares 2 of 3.*Streets/)
assert.deepEqual(coach(grid,centers,base,raised,[]).spot,{x:20,z:0})
const taken=coach(grid,centers,base,base,[point('ditch')]).spot
assert.ok(Math.hypot(taken.x,taken.z)>=35)

// Smoke-test actual map extents, water masks, model outputs and repeated calls.
for(const geo of [city,pin]){
 const g=lattice(geo),c=geo.buildings.map(b=>centroid(b.p))
 const b=run(g,defaultSettings),a=coach(g,c,b,b,[])
 assert.deepEqual(coach(g,c,b,b,[]),a)
 const {x,z}=a.spot
 assert.equal(g.wet[g.cell(x,z)],0)
 assert.ok(Math.abs(x)<=2390&&z>=-1990&&z<=2390)
 const count=c.filter(([cx,cz],i)=>Math.hypot(cx-x,cz-z)<=80&&b.peak[g.homes[i]]>=.15).length
 assert.ok(count>2)
 assert.ok(a.feedback.includes(count+' exposed buildings'))
 const actions=[point('pump',x,z)],p=run(g,defaultSettings,actions)
 const after=coach(g,c,b,p,actions,defaultSettings)
 assert.ok(after.spot&&Math.hypot(after.spot.x-x,after.spot.z-z)>=35)
 assert.match(after.feedback,/spares/)
 console.log(geo===city?'Savannah':'Pin Point',a,after)
}
