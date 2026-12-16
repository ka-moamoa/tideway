import assert from 'node:assert/strict'
import city from './data/city.json' with {type:'json'}
import pin from './pin/city.json' with {type:'json'}
import {forcing,lattice,run} from './src/model.js'
import {archive,archiveNames,stormFor,archivedWeather,isEdited,eastern,timestamp} from './src/storms.js'

// KSAV window total (mm), Fort Pulaski peak (m NAVD88) and its local time.
// Keep explicit clocks so a machine using UTC still catches date and DST errors.
const expected={
 october: [61.468,1.664,'Oct 5 · 07:24 EDT'],
 august:  [23.622,1.504,'Aug 8 · 20:42 EDT'],
 may:     [79.756,1.319,'May 11 · 20:42 EDT'],
 november:[111.76,1.240,'Nov 7 · 11:54 EST'],
 helene:  [83.058,1.764,'Sep 27 · 05:12 EDT'],
 debby:   [216.408,1.562,'Aug 5 · 22:18 EDT'],
 idalia:  [38.354,1.511,'Aug 30 · 08:42 EDT'],
 nicole:  [28.448,1.939,'Nov 10 · 10:06 EST'],
 dorian:  [11.43,1.677,'Sep 4 · 13:42 EDT'],
 irma:    [120.904,2.494,'Sep 11 · 13:42 EDT'],
 matthew: [292.1,2.592,'Oct 8 · 03:42 EDT'],
 june:    [161.798,1.432,'Jun 23 · 18:12 EDT']
}
const near=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-8,label+' '+a+' vs '+b)
const news=['www.wtoc.com','www.connectsavannah.com','www.gpb.org']
assert.deepEqual(archive.map(r=>r.id),Object.keys(expected))
assert.equal(stormFor('debby'),undefined) // WeatherNext Mini has its own preset.
for(const r of archive){
 const {id,preset,creek}=r
 const [total,crest,when]=expected[id]
 assert.equal(stormFor('archive-'+id),r)
 assert.equal(archiveNames[preset],r.name+' · '+r.year)
 for(const key of ['name','title','report','task','pin'])assert.ok(r[key]?.trim(),id+' '+key)
 const sources=r.sources.map(([label,url])=>{
   assert.ok(label.trim())
   const link=new URL(url)
   assert.equal(link.protocol,'https:')
   return link.hostname
 })
 // The 2014 event is documented in the city flood assessment.
 assert.ok(sources.some(host=>news.includes(host))||
   (id==='june'&&sources.includes('www.savannahga.gov')),id+' local reporting')
 assert.equal(new URL(r.rainUrl).protocol,'https:')
 assert.equal(r.rainMm.length,24)
 assert.ok(r.rainMm.every(mm=>Number.isFinite(mm)&&mm>=0))
 assert.ok(r.traceIndices.every(i=>r.rainMm[i]===0))
 assert.equal(r.rainMm[r.wetHour-1],Math.max(...r.rainMm))
 near(r.total,total,id)
 assert.deepEqual([r.station.id,r.datum,r.stepMinutes],['8670870','NAVD88',6])
 assert.equal(r.crest,crest)
 assert.equal(timestamp(r,r.crestHour)+' '+eastern(r),when)
 assert.equal(new URL(r.observedUrl).searchParams.get('product'),'water_level')
 assert.equal(new URL(r.predictedUrl).searchParams.get('product'),'predictions')
 assert.notDeepEqual(r.observedM,r.predictedM)
 // Shipyard Creek provides timing only, with no readings before 2019.
 assert.ok(creek.passed<=creek.total)
 if(creek.passed){
   const hours=(Date.parse(creek.peakUtc)-Date.parse(r.initUtc))/3600000
   assert.ok(hours>=0&&hours<=24,id+' creek peak')
 }else{
   assert.ok(+r.year<2019&&creek.note)
   assert.equal(creek.peakUtc,null)
 }

 for(const site of ['savannah','pin']){
   const original=archivedWeather(r,site)
   assert.equal(isEdited(original),false)
   assert.equal(original.imported.initUtc,r.initUtc)
   for(const edit of [{power:false},{upkeep:0},{slr:.3},{rain:0},{waterSource:'tide'}]){
     assert.ok(isEdited(archivedWeather(r,site,{...original,...edit})),id+' edit')
   }
   for(const waterSource of ['observed','tide']){
     const levels=waterSource==='tide'?r.predictedM:r.observedM
     assert.equal(levels.length,241)
     // Even a modified save must take its rain and boundary from the archive.
     const saved={...original,waterSource,site:'other',surge:4,phase:6,boundary:[99],imported:{rainMm:[99]}}
     const restored=archivedWeather(stormFor(saved.preset),site,saved)
     assert.deepEqual(restored,{...original,waterSource,boundary:levels})
     assert.deepEqual([restored.site,restored.surge,restored.phase],[site,0,0])
     const base=forcing(restored)
     const edited=forcing(archivedWeather(r,site,{...saved,rain:125,slr:.3}))
     // Observed levels already include surge. Even stale synthetic settings
     // must leave the entire measured or predicted curve unchanged.
     const stale=forcing({...restored,surge:4,phase:6})
     r.rainMm.forEach((mm,h)=>{
       near(base.mm[h],mm,id)
       near(edited.mm[h],1.25*mm,id)
     })
     levels.forEach((m,i)=>{
       near(base.sea(i/10),m,id)
       near(stale.sea(i/10),m,id)
       near(edited.sea(i/10),m+.3,id)
       if(i)near(base.sea((i-.5)/10),(m+levels[i-1])/2,id)
     })
   }
 }
}

// Two full solver runs keep the default suite quick. These are modeled game
// outputs, not observed counts of damaged buildings or road closures.
for(const [site,geo,id,counts] of [
 ['savannah',city,'debby',[1235,1492,1101]],
 ['pin',pin,'matthew',[389,165,165]]
]){
 const r=stormFor('archive-'+id)
 const {frames,exposed,closed,isolated}=run(lattice(geo),archivedWeather(r,site))
 assert.deepEqual([exposed,closed,isolated],counts,site)
 assert.equal(frames.length,25)
 frames.forEach((f,h)=>{
   near(f.rain,h?r.rainMm[h-1]:0,id)
   near(f.tide,r.observedM[h*10],id)
   assert.ok(f.depth.every(v=>v>=0&&Number.isFinite(v)))
 })
}
console.log('Historical storms passed for all '+archive.length+' windows, both water sources and both maps.')
