// Run offline with node extension.test.mjs. Reference values in weather/FREQUENCY.md.
import assert from 'node:assert/strict'
import {rainYears,design,forcing,lattice,run,defaultSettings as defaults,sum} from './src/model.js'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}
import debby from './data/debby.json' with {type:'json'}

function close(actual,expected,tol=1e-8){
 assert.ok(Math.abs(actual-expected)<=tol, `${actual} differs from ${expected} by more than ${tol}`)
}
const acts=(x,z,...types)=>types.map(type=>({type,x,z,angle:0}))
const file=Array.from({length:24},(_,i)=>i+1)
const profiles={center:forcing(defaults).mm,mini:debby.rainMm,file}
debby.memberRain6hMm.forEach((mm,i)=>{profiles['m'+i]=Array.from({length:24},(_,j)=>mm[Math.floor(j/6)]/6)})
// Each triple is the 90% lower limit, point estimate and upper limit in inches.
const atlas={
 savannah:{
  2:[3.54,4.13,4.87],5:[4.71,5.53,6.53],10:[5.68,6.71,7.96],
  25:[6.94,8.45,10.5],50:[7.90,9.88,12.4],100:[8.78,11.4,14.7],
  200:[9.60,13.1,17.3],500:[10.8,15.4,21.0],1000:[11.8,17.3,23.7]
 },
 pin:{
  2:[3.48,4.24,5.17],5:[4.72,5.76,7.03],10:[5.73,7.04,8.63],
  25:[7.09,8.90,11.4],50:[8.12,10.4,13.6],100:[9.10,12.1,16.1],
  200:[10.0,13.9,18.9],500:[11.4,16.4,22.9],1000:[12.5,18.4,26.0]
 }
}
assert.deepEqual(rainYears,[2,5,10,25,50,100,200,500,1000])
for(const preset of ['freq1','freq75','freq1001','freq05','freqlat']){
 assert.equal(design({preset}),undefined)
 assert.throws(()=>forcing({...defaults,preset}),/Unknown rainfall return period/)
}
for(const [site,storms] of Object.entries(atlas))for(const [years,levels] of Object.entries(storms)){
 const s={...defaults,site,preset:'freq'+years}
 const [low,inches,high]=levels
 assert.deepEqual(design(s),{low,inches,high,aep:1/Number(years)})
 close(sum(forcing(s).mm),25.4*levels[1])
 for(const [j,bound] of ['low','inches','high'].entries())for(const [shape,profile] of Object.entries(profiles)){
  const {mm,sea}=forcing({...s,bound,shape,imported:{rainMm:file}})
  const total=25.4*levels[j]
  assert.equal(mm.length,24)
  close(sum(mm),total)
  mm.forEach((v,h)=>close(v,total*profile[h]/sum(profile)))
  close(sea(13),forcing(defaults).sea(13))
 }
 close(sum(forcing({...s,rain:120}).mm),levels[1]*25.4*1.2)
}
assert.throws(()=>forcing({...defaults,preset:'freq5',shape:'file',imported:{rainMm:Array(24).fill(0)}}),/nonzero/)

function check(g,r,mm){
 const v=r.volume,inputs=v.rain+v.inlet
 const outputs=v.initialLoss+v.drain+v.pump+v.outlet+v.retained+v.standing
 close(v.rain,g.wet.reduce((n,i)=>n+Number(!i),0)*g.S**2*mm/1000,.003)
 close(v.initialLoss,v.rain*.12)
 close(v.standing,sum(r.frames[24].depth)*g.S**2)
 close(v.drain,sum(r.frames.map(f=>f.drained)),.003)
 close(v.pump,sum(r.frames.map(f=>f.pumped)),.003)
 close(v.residual,inputs-outputs,.000001)
 close(inputs,outputs,Math.max(1,inputs)*2e-6) // Float32 states, relative tolerance 2 ppm
 assert.equal(r.frames.length,25)
 r.frames.forEach((f,h)=>{
  assert.equal(f.hour,h)
  assert.ok(f.flow instanceof Uint8Array)
  assert.equal(f.flow.length,2*g.N)
 })
 assert.ok(r.frames[0].flow.every(v=>v===128))
 assert.ok(r.finePeak.every((v,i)=>v>=r.peak[i]))
 assert.equal(r.fineExposed,g.homes.filter(i=>r.duration[i]>0).length)
 assert.ok(r.fineExposed>=r.exposed)
 assert.ok(r.onset.every((t,i)=>t>=0&&t<=24&&((t>0)===(r.duration[i]>0))))
 const bridgeTrial=g.network.assess(r.frames[0].depth,r.lift,true)
 assert.equal(bridgeTrial.closed,g.network.links.filter(l=>l.b).length)
}

// Four 20 m cells, one mock footprint. Recession before the next hourly reading
// must still register four five-minute exposure steps and a signed flow reversal.
const g=lattice({dem:{w:2,h:2,x:0,z:0,step:20,v:[0,0,0,0]},roads:[],water:[],buildings:[{p:[[19,0],[20,0],[20,1]]}]})
g.wet.set([2,0,2,0])
const pulse=run(g,{...defaults,rain:0,boundary:Array.from({length:241},(_,i)=>i<=2?2:-1)})
check(g,pulse,0)
assert.deepEqual([pulse.exposed,pulse.fineExposed],[0,1])
close(pulse.duration[1],4/12,1e-6)
assert.ok(pulse.frames[1].flow[2]>128&&pulse.frames[2].flow[2]<128)
assert.equal(pulse.frames[1].flow[3],128)
assert.ok(pulse.volume.inlet>0&&pulse.volume.outlet>0)

g.wet.fill(0)
const s={...defaults,preset:'import',imported:{rainMm:Array(24).fill(20)},boundary:Array(241).fill(-1)}
const storage=run(g,s,acts(10,10,'barrel','plaza'))
check(g,storage,480)
// 18 mm permanent capture plus 140 mm detention minus eight hours at 6 mm/h.
close(storage.volume.retained,1600*(.018+.14-.048),.001)
const off={...s,power:false},dryPower=run(g,off)
for(const type of ['pump','swarm','vault','backup']){
 const failed=run(g,off,acts(10,10,type))
 assert.deepEqual(failed.peak,dryPower.peak)
 assert.equal(failed.volume.pump+failed.volume.retained,0)
}
const heavy={...off,imported:{rainMm:Array(24).fill(100)}}
for(const [power,fraction] of [[false,.70],[true,1]]){
 const r=run(g,{...heavy,power},acts(10,10,'pump','backup'))
 check(g,r,2400)
 close(r.volume.pump,1600*.042*24*fraction,.001)
}

for(const [site,geo,x,z] of [['savannah',city,-551,730],['pin',pin,-430,355]]){
 const grid=lattice(geo),settings={...defaults,site,preset:'freq50',shape:'mini'}
 const r=run(grid,settings,acts(x,z,'barrel','plaza','pump'))
 check(grid,r,atlas[site][50][1]*25.4)
 for(const key of ['inlet','outlet','drain','pump','retained','standing'])assert.ok(r.volume[key]>0,key)
 const extreme=run(grid,{...settings,preset:'freq1000',bound:'high',shape:'center'})
 check(grid,extreme,atlas[site][1000][2]*25.4)
 assert.ok(extreme.finePeak.every(v=>Number.isFinite(v)&&v>=0))
 console.log(site,'50-year rain, water-balance residual (ppm)',(1e6*r.volume.residual/(r.volume.rain+r.volume.inlet)).toFixed(3))
}
console.log('Design profiles, subhourly exposure, flux, storage and backup tests passed.')
