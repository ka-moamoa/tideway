import {readFileSync,writeFileSync} from 'node:fs'
const geo=JSON.parse(readFileSync('../data/city.json'))
let code=readFileSync('./model.js','utf8')
code=code.replace('function run(grid,s,actions=[])','function run(grid,s,actions=[],steps=12,factor=1)').replace('const frames=[],steps=12,dt=','const subPeak=layer();let rainIn=0,coastIn=0,coastOut=0,removed=0; const frames=[],dt=')
.replace('Math.min(0.22*head,wet[a]?0.13:water[a]*0.245)','Math.min(0.22*head*factor,wet[a]?0.13*factor:water[a]*0.245)')
.replace('delta[a]-=flow;', 'if(wet[a])coastIn+=flow; if(wet[b])coastOut+=flow; delta[a]-=flow;')
.replace('let v=water[i]+rain*0.88','rainIn+=rain; let v=water[i]+rain*0.88')
.replace('water[i]=Math.max(0,v-available[i])','removed+=Math.min(v,available[i]); water[i]=Math.max(0,v-available[i])')
.replace('if(n%steps===0)snapshot(n/steps)','for(let i=0;i<N;i++)subPeak[i]=Math.max(subPeak[i],water[i]);if(n%steps===0)snapshot(n/steps)')
.replace('return {frames,peak,peaktime,deck,lift,exposed,closed:',`let storage=sum(holds),ending=sum(water);const ledger=Object.fromEntries(Object.entries({rainIn,coastIn,coastOut,removed,storage,ending,residual:rainIn*.88+coastIn-coastOut-removed-storage-ending}).map(([k,v])=>[k,+(v*grid.S**2).toFixed(3)]));return {frames,peak,peaktime,subPeak,ledger,deck,lift,exposed,closed:`)
writeFileSync('instrumented.mjs',code)
const {lattice,run,defaultSettings}=await import('./instrumented.mjs')
const grid=lattice(geo)
console.log('mask',grid.N,grid.wet.filter(x=>x===0).length,grid.wet.filter(x=>x===1).length,grid.wet.filter(x=>x===2).length)
for(let [steps,factor,s,acts] of [[12,1],[24,1],[24,.5],[48,.25],[12,1,{rain:0}],[12,1,{surge:0}],[12,1,{rain:0,surge:0}],[12,1,{},[{x:-551,z:730,type:'pump',angle:0}]]]){
 let r=run(grid,{...defaultSettings,...s},acts,steps,factor)
 let count=grid.homes.filter(i=>r.subPeak[i]>=.15).length
 console.log(steps,factor,s,acts,r.exposed,count,r.closed,r.isolated,'maxMiss',+Math.max(...r.peak.map((v,i)=>r.subPeak[i]-v)).toFixed(3),r.ledger)
}
