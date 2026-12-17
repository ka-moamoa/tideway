import {tools,defaultSettings,run} from './model.js'
import {localReport} from './community.js'
import {drill} from './drill.js'

const storm=(site,changes)=>({...defaultSettings,site,...changes})
const design=(site,period,changes={})=>storm(site,{preset:'freq'+period,surge:0,shape:'mini',bound:'inches',...changes})
export const missions=[
 {title:'Two blocks, one budget',art:'square',place:'Chatham Square',site:'savannah',icon:'rain',radius:260,x:-551,z:730,
  forecast:'10-year rain · 6.71 in',story:'Ten buildings flood across two blocks. Can you protect both with four credits?',
  objective:'Protect 7 of 10 buildings, then try for all 10. Keep peak isolation at 1 junction or less.',
  hint:'Compare the two streets. One project can protect a cluster but leave another block exposed.',
  sites:[[-719,828,'West Gaston St'],[-500,628,'West Jones St']],types:['garden','pump','ditch','homes','basin'],
  budget:4,settings:design('savannah',10),camera:[-600,718,770,12,51],at:20,start:9,end:22,
  lesson:'A pump takes the entire budget. Elevation protects entries. Improving drains can also keep nearby roads connected.'},
 {title:'When the power goes out',art:'district',place:'The Harambee House',site:'savannah',icon:'battery',radius:300,x:-201,z:1686,
  forecast:'Major hurricane · blackout',story:'The grid fails and ordinary drains clog. Can East Park Lane stay open without grid power?',
  objective:'Spare 50 buildings. Keep East Park Lane open at every check. Cut total exposure below 1,550 building-hours.',
  hint:'You can combine upgrades at a site. A pump needs a microgrid here. One building wet for two hours adds two building-hours.',
  sites:[[-340,1620,'East Park · west'],[-35,1540,'Price St'],[-201,1686,'Harambee House']],
  types:['pump','backup','ditch','homes','plaza'],budget:12,
  settings:storm('savannah',{preset:'extreme',surge:4.2,rain:120,slr:.3,upkeep:0,power:false}),alternate:{power:true,upkeep:30},
  camera:[-195,1610,850,16,61],start:6,end:21,at:16,
  lesson:'Grid power and maintenance can fail together. Backup restores 70% of covered pump capacity. Improved drains retain some capacity even when other drains clog.'},
 {title:'The last shuttle',art:'transit',place:'Pin Point',site:'pin',icon:'bus',radius:300,x:-430,z:355,
  forecast:'Coastal storm · 3 departures',story:'120 fictional travelers. Three waves of departures. Every extra shuttle uses a credit you could spend on a road.',
  objective:'Help 100 of 120 fictional riders reach the map edge. Can everyone get a ride? Limit exposure at home to 6 people or fewer.',
  hint:'Cars carry 72 people. Two shuttles are free. Each extra one takes 12. Earlier departures and open roads matter as much as seats.',
  sites:[[-400,120,'Kendricks Ln'],[-820,280,'Bond Ave'],[-430,355,'Pin Point Ave']],
  types:['ditch','road','pump','garden'],budget:4,settings:storm('pin',{}),
  camera:[-630,238,1230,12,60],start:9,end:12,at:10,
  lesson:'A seat helps only if its route stays connected. The edge is a fictional destination. Starting exposure overlaps departures and does not predict displacement.'},
 {title:'A higher tide',art:'marsh',place:'Pin Point Heritage Museum',site:'pin',icon:'tide',radius:300,x:8,z:440,
  forecast:'100-year rain · 12.1 in',story:'Pin Point’s museum shares Gullah Geechee history. Can people still reach it with 2 m of surge and a 0.6 m rise in sea level?',
  objective:'Keep the Pin Point Avenue link cut for at most 2 hours. Eliminate every cut. Also spare 3 of 8 buildings near the museum.',
  hint:'Try a mix of projects. Flooding at either end can close a whole road link. The 1% annual chance belongs to the rain alone.',
  sites:[[0,230,'East junction'],[-560,340,'Midway'],[-840,310,'West junction']],
  types:['road','ditch','pump','homes','float'],budget:6,settings:design('pin',100,{slr:.6,surge:2}),alternate:{slr:0},
  camera:[-399,300,1460,2,58],start:7,end:22,at:15,
  lesson:'A raised road can stay open while buildings flood. Extra water at the coast can slow drainage. This is a what-if exercise, with no assigned year or joint probability.'}
]
export const price=(list,buses=2)=>list.reduce((s,a)=>s+tools[a.type].cost,0)+Math.max(0,buses-2)
export function project(m,index,type){
 const [x,z]=m.sites[index]
 return {type,x,z,angle:type==='road'&&m.art==='transit'?-.30:0,index}
}
// The same grid, boundary conditions, project rules and solver as free play.
export function playRun(g,id,list,first){
 const m=missions[id],s=m.settings
 if(first)return {unbuilt:run(g,s),reference:m.art==='marsh'?run(g,{...s,...m.alternate}):null}
 return {built:run(g,s,list),other:m.alternate?run(g,{...s,...m.alternate},list):null}
}
export function grade(g,centers,id,unbuilt,built,opts,other,reference){
 const m=missions[id],local=localReport(g,centers,m,m.radius),a=local.measure(unbuilt),b=local.measure(built)
 const alt=other?local.measure(other):null,n=a.exposed-b.exposed
 let rows=[],goals=[],note='',trips=[]
 const row=(label,key)=>[label,a[key],b[key]]
 if(id===0){
   rows=[row('Buildings exposed','exposed'),row('Peak isolated junctions','peak'),row('Building-hours','duration')]
   goals=[[n>=7,'Spare 7 buildings'],[n===a.exposed,'Spare all 10'],[b.peak<=1,'At most 1 isolated junction']]
   note=n===0?'No building crossed back below the threshold. Try another street, or compare drainage and storage.':n<10?`${n} spared. Try splitting the budget between the two streets.`:b.peak>1?'Entries stayed dry, but some junctions still lost access. What removes water from the street?':'Both blocks stayed below the entry threshold. Road access is a separate test.'
 }else if(id===1){
   rows=[row('Buildings exposed','exposed'),row('Road hours cut','cut'),row('Building-hours','duration')]
   goals=[[n>=50,'Spare 50 buildings'],[b.cut===0,'No road cuts'],[b.duration<1550,'Below 1,550 building-hours']]
   note=`Your plan with grid power and 30% drain condition exposed ${alt.exposed} buildings. Under both failures it exposed ${b.exposed}. ${b.cut?'Try protecting the center site.':'The nearest link stayed connected.'}`
 }else if(id===2){
   const u=drill(g,unbuilt,centers,m,opts),v=drill(g,built,centers,m,opts)
   trips=v.trips
   rows=[['Reach map edge',u.departed,v.departed],['Without a seat',u.waiting,v.waiting],['Road cutoff',u.stranded,v.stranded],['Exposed at origin',u.displaced,v.displaced]]
   goals=[[v.departed>=100,'100 reach the edge'],[v.departed===120,'All 120 reach the edge'],[v.displaced<=6,'At most 6 exposed at origin']]
   note=v.waiting?`${v.waiting} people had no seat. Try another shuttle. Both columns use your departure hour and fleet.`:v.stranded?`Everyone had a seat, but ${v.stranded} lost a route. Leave earlier or improve the west and north approaches.`:'All three waves reached the map edge. People can leave and still have an exposed home.'
 }else{
   rows=[row('Road hours cut','cut'),row('Buildings exposed','exposed'),row('Building-hours','duration')]
   goals=[[b.cut<=2,'At most 2 hours cut'],[b.cut===0,'No road cuts'],[n>=3,'Spare 3 buildings']]
   note=`With the original sea level, your plan lost the link for ${alt.cut} h. With 0.6 m more, it lost it for ${b.cut} h. Unbuilt exposure rose from ${local.measure(reference).exposed} to ${a.exposed} buildings.`
 }
 return {rows,goals,note,trips,stars:goals.filter(([pass])=>pass).length}
}
