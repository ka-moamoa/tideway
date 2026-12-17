import assert from 'node:assert/strict'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}
import {centroid,lattice,forcing} from './src/model.js'
import {districts,yearRun} from './src/years.js'
import {evacuation} from './src/evacuation.js'
import {bundledPack,parsePack} from './src/forecastData.js'
import {initialPeriod,startingCity,plans,work,scenarios,bulletin,projectRun,assessStorm,report} from './src/challenge.js'

// 2035 at the park. Compare the same 24 h total across four Debby timing patterns.
// The two streets behave differently even with an identical infrastructure choice.
const defaults={
 savannah:{geo:city,period:10,mm:177.25136,cut:[13,11,14,14],raised:[0,0,0,0],
   exposed:[15,5,5,3],entries:[4,0,0,0],coach:[0,20,0,0],lifted:[20,20,20,20],saved:24,regained:52},
 pin:{geo:pin,period:25,mm:235.1024,cut:[12,11,13,14],raised:[11,9,12,14],
   exposed:[8,3,4,3],entries:[6,2,3,2],coach:[20,20,0,0],lifted:[20,20,20,0],saved:5,regained:4}
}

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' vs '+b)
const pulse=(id,hour,amount)=>({id,rainMm:Array.from({length:24},(_,i)=>i===hour?amount:0)})
function imported(site,{mm,period}){
 // Synthetic hourly amounts with nonsequential member IDs. Keep 05:00–06:00 in
 // the gauge reading and 06:00–07:00 out of it, even for a two-member file.
 const pack=members=>parsePack({schema:'tideway-ensemble/v1',model:'WeatherNext 3',site,
   initUtc:'2026-05-12T13:00:00Z',sourceStepHours:1,gridDegrees:.1,
   samplePoint:{lat:site==='pin'?32:32.1,lon:-81.1},sourceProduct:'weathernext_3_0_0_0p1deg',
   sourceBand:'total_precipitation_1hr',attribution:'Synthetic test values',members},site)
 const wet=pack([pulse(31,5,10),pulse(7,6,21)])
 const design=scenarios(wet,period)
 assert.deepEqual(design.map(s=>s.id),[31,7])
 for(const [i,storm] of design.entries()){
   near(storm.total,mm)
   near(storm.mm[5+i],mm)
 }
 const raw=scenarios(wet,0)
 assert.deepEqual(raw.map(s=>s.mm),wet.members.map(m=>m.rainMm))
 assert.deepEqual(raw.map(s=>[s.total,s.dawn]),[[10,10],[21,0]])
 assert.deepEqual(bulletin(raw,1),[0,1])
 const mixed=pack([pulse(42,0,0),pulse(4,23,14),pulse(2,15,28),pulse(8,7,1)])
 const original=scenarios(mixed,0)
 assert.deepEqual(original.map(s=>s.total),[0,14,28,1])
 assert.deepEqual(bulletin(original,2),[0,1,2,3])
 assert.throws(()=>scenarios(mixed,period),/nonzero|dry/i)
}
assert.deepEqual(bulletin([9,5,13,18].map(dawn=>({dawn})),0),[0,1,2])
assert.deepEqual(plans,['park','road','homes'])

for(const [site,expected] of Object.entries(defaults)){
 imported(site,expected)
 const {geo,period,mm}=expected
 assert.equal(initialPeriod(site),period)
 const g=lattice(geo),d=districts(g,geo.buildings.map(b=>centroid(b.p)),site)
 const s=startingCity(site),initial=structuredClone(s)
 assert.equal(work(d,s,'park')[0].capacity,90)
 assert.throws(()=>work(d,s,'pump'))
 assert.throws(()=>projectRun(g,null,'ditch',[]))
 const storms=scenarios(bundledPack(site),period)
 assert.deepEqual(storms.map(t=>t.letter),['A','B','C','D'])
 assert.deepEqual(storms.map((_,i)=>bulletin(storms,i)),[[0,2],[1,2],[1,2],[1,3]])
 const rows=storms.map(({id,settings,total,mm:rain},i)=>{
   near(total,mm)
   assert.deepEqual(rain,forcing({site,preset:'freq'+period,shape:'m'+id,rain:104}).mm)
   assert.equal(settings.slr,.12)
   assert.equal(settings.surge,0)
   const base=yearRun(g,{settings,actions:work(d,s,'park')})
   const row=assessStorm(g,d,s,base)
   assert.equal(row.park.run,base)
   for(const choice of plans){
     const {run,cut,exposed,rides,urgent}=row[choice]
     const label=[site,id,choice].join(' ')
     assert.equal(cut,(choice==='road'?expected.raised:expected.cut)[i],label)
     assert.equal(exposed,(choice==='homes'?expected.entries:expected.exposed)[i],label)
     assert.equal(urgent,8)
     assert.equal(row[choice].need,27+s.growth.concat(s.zone).filter(i=>i===0).length)
     assert.deepEqual(rides.map(r=>[r.start,r.served,r.urgentServed]),
       [[8,12,8],[11,(choice==='road'?expected.lifted:expected.coach)[i],0]],label)
     // Storm C restores a blocked coach on both maps. Cross-check the fast
     // postprocessing path against independent full solver runs at every hour.
     if(i===2 && choice!=='park'){
       const full=yearRun(g,{settings,actions:work(d,s,choice)})
       for(const key of ['deck','lift','peak','finePeak','frames']) assert.deepEqual(run[key],full[key],label+' '+key)
       const local=d[0].area.measure(full)
       assert.deepEqual([cut,exposed],[local.cut,local.exposed],label)
       assert.deepEqual(rides,evacuation(g,d,s,full).options.slice(0,2),label)
     }
   }
   // Retain only the score inputs between runs.
   return Object.fromEntries(plans.map(choice=>{
     const {cut,exposed,rides,urgent}=row[choice]
     return [choice,{cut,exposed,rides,urgent}]
   }))
 })
 assert.deepEqual(s,initial)
 for(const choice of plans){
   const raised=choice==='road',homes=choice==='homes'
   for(const mode of [0,1]){
     const result=report(rows,choice,mode)
     const seats=raised?expected.lifted:expected.coach
     assert.equal(result.open,mode===0?4:seats.filter(Boolean).length)
     assert.equal(result.clear,raised&&site==='savannah'?4:0)
     assert.equal(result.regained,raised?expected.regained:0)
     assert.equal(result.saved,homes?expected.saved:0)
     assert.deepEqual(result.badges.map(b=>b[2]),[mode===0,mode===1,raised,homes])
   }
 }
 // A canceled trip cannot earn a full coach badge, and the urgent badge
 // requires eight pickups in every storm, even if the other three succeed.
 const blocked=rows.filter(r=>!r.park.rides[1].open)
 assert.equal(report(blocked,'park',1).badges[1][2],false)
 const missed=structuredClone(rows)
 missed[0].park.rides[0].urgentServed=7
 assert.equal(report(missed,'park',0).badges[0][2],false)
}
console.log('Forecast Challenge defaults, imports, bulletins, solver parity, buses and badges passed on both maps.')
