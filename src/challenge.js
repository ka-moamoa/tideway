// One fictional 2035 day. Reuse the campaign's storage, growth and bus rules
// without loading a campaign save or recording the exercise as city history.
import {forcing,measures,sum} from './model.js'
import {begin,event,projects} from './years.js'
import {evacuation} from './evacuation.js'
import {selectMembers} from './forecastData.js'

export const plans=['park','road','homes']
export const initialPeriod=site=>site==='pin'?25:10
export function startingCity(site){
 return {...begin(site),turn:1,growth:[0],assets:[{type:'garden',i:0,stamp:0}],
   history:[{grant:{i:0,kind:'park'}}]}
}
export function work(d,s,choice){
 if(!plans.includes(choice))throw Error('Unknown forecast plan')
 return projects(d,{...s,orders:choice==='park'?[]:[{type:choice,i:0,stamp:1}]})
}

export function scenarios(pack,period){
 const preset=event(startingCity(pack.site)).settings
 return selectMembers(pack).map(({id,rainMm},i)=>{
   const imported={rainMm}
   const settings=period?{...preset,preset:'freq'+period,shape:'file',imported}:
     {...preset,preset:'import',rain:100,shape:'file',imported}
   const mm=forcing(settings).mm
   return {id,letter:'ABCD'[i],settings,mm,total:sum(mm),dawn:sum(mm.slice(0,6))}
 })
}

// A coarse simulated gauge bulletin, not a second model initialization.
// Show the closest alternative(s) at 06:00. Always keep ties, including dry days.
export function bulletin(storms,draw){
 const delta=storms.map(t=>Math.abs(t.dawn-storms[draw].dawn))
 const limit=delta.slice().sort((a,b)=>a-b)[1]
 return storms.map((_,i)=>i).filter(i=>delta[i]<=limit+1e-6)
}

// Deck height and open road supports have no hydraulic effect in model.js.
// The rain park is common to all three plans. Reassess network connectivity
// and entries using the same water field, never change that field in place.
// Only expose fields used by the renderer and this exercise. The campaign's
// sub-hour duration and onset cannot be inferred from hourly snapshots.
export function projectRun(grid,base,choice,actions){
 if(choice==='park')return base
 if(choice!=='road'&&choice!=='homes')throw Error('Forecast plans must preserve flow')
 const {lift,deck}=measures(grid,actions)
 const frames=base.frames.map(f=>choice==='road'?{...f,...grid.network.assess(f.depth,lift)}:
    {...f,exposed:grid.homes.reduce((a,j)=>a+Number(f.depth[j]-deck[j]>=.15),0)})
 return {frames,deck,lift,peak:base.peak,finePeak:base.finePeak}
}

export function assessStorm(grid,d,s,base){
 const result={}
 for(const choice of plans){
   const run=projectRun(grid,base,choice,work(d,s,choice)),area=d[0]
   const cut=run.frames.slice(1).filter(f=>f.blocked[area.road.link]).length
   const exposed=area.buildings.filter(j=>run.finePeak[grid.homes[j]]-run.deck[grid.homes[j]]>=.15).length
   const call=evacuation(grid,d,s,run)
   result[choice]={run,cut,exposed,rides:call.options.slice(0,2),need:call.blocks[0].need,urgent:call.blocks[0].urgent}
 }
 return result
}

export function report(rows,choice,mode){
 const cases=rows.map(row=>row[choice])
 const rides=cases.map(c=>c.rides[mode])
 const saved=sum(rows.map(r=>r.park.exposed-r[choice].exposed))
 const regained=sum(rows.map(r=>r.park.cut-r[choice].cut))
 const clear=cases.filter(c=>!c.cut).length
 const open=rides.filter(r=>r.open).length
 const badges=[
   ['users','Urgent first',rides.every((r,i)=>r.urgentServed===cases[i].urgent),'Meet all urgent requests in every storm.'],
   ['bus','Seats vs. time',rides.some(r=>r.mode===1&&r.served===r.capacity),'See how a coach can carry 20 people in at least one storm and still miss all eight urgent pickups.'],
   ['route','Road crew',regained>0,'Reopen at least one street hour compared with the park alone.'],
   ['home','Dry doorstep',saved>0,'Spare at least one building compared with the park alone.']
 ]
 return {badges,open,saved,regained,clear}
}
