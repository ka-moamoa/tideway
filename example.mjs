import {run,lattice,defaultSettings,comparison} from './src/model.js'
import geo from './data/city.json' with {type:'json'}
import {writeFileSync} from 'node:fs'
const grid=lattice(geo)
const actions=[{type:'pump',x:-30.145611791982333,z:165.1477449953029,angle:0}]
const baseline=run(grid,defaultSettings),plan=run(grid,defaultSettings,actions)
function pack(r){
 return {exposed:r.exposed,maxLinksCut:r.closed,maxIsolated:r.isolated,hourly:r.frames.map(({exposed,closed,isolated,tide},hour)=>({hour,exposed,closed,isolated,stageM:tide}))}
}
const data={schema:'tideway-plan/1',settings:defaultSettings,actions,creditsRemaining:8,baseline:pack(baseline),plan:pack(plan),effects:comparison(grid,baseline,plan),note:'Workshop exercise only. No site recommendation or travel guidance.'}
writeFileSync('examples/first-plan.json',JSON.stringify(data,null,2))
