import {readFileSync} from 'node:fs'
import {lattice,defaultSettings,run} from '../src/model.js'
import assert from 'node:assert/strict'
console.log('site,stepMinutes,exposedHourly,exposedEveryStep,mostLinksCut,peakIsolated,missingDryAccess,peakIsolatedWithoutBridges,residualM3')
for(const site of ['savannah','pin']){
 const data=JSON.parse(readFileSync(new URL('../'+(site==='pin'?'pin':'data')+'/city.json',import.meta.url)))
 const g=lattice(data),road=g.network
 for(const steps of [12,24,48]){
   const r=run(g,{...defaultSettings,site},[],steps)
   const missing=road.nodes.length-road.exits.length-road.total
   const stress=Math.max(...r.frames.map(f=>road.assess(f.depth,r.lift,true).isolated))
   const error=r.volume.residual
   assert.ok(Math.abs(error)<(r.volume.rain+r.volume.inlet)*2e-6)
   assert.ok(r.fineExposed>=r.exposed&&stress>=r.isolated)
   console.log([site,60/steps,r.exposed,r.fineExposed,r.closed,r.isolated,missing,stress,error.toFixed(3)].join(','))
 }
}
