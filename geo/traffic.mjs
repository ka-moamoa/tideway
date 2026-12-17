// Run from the Tideway project root with Node. Use --fetch to refresh the
// public input snapshots, otherwise all processing stays offline.
// e.g. node geo/traffic.mjs --fetch [directory for raw source files]
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {join} from 'node:path'
import assert from 'node:assert/strict'
import {createNetwork} from '../src/network.js'

const fetch=process.argv.includes('--fetch')
const cache=process.argv.slice(2).find(a=>a!=='--fetch')||'geo/raw/traffic'
const root='https://www.arcgis.com/home/item.html?id='
const urls={
  2023:root+'6e0525b81fc94d2dbb0987a1db04b063',
  2022:root+'f99ab69cff0c4d67b701df15243a7385',
  '2008-2017':root+'c9ce7fe9c5f94f338422e4d5c7119158',
  'Station descriptions':root+'ddfbbc6ffac5429d8a1666223bf6ae83'
}
const query='query?f=json&geometry=-81.12,31.93,-81.06,32.10&inSR=4326&geometryType=esriGeometryEnvelope&spatialRel=esriSpatialRelIntersects&outFields=*&returnGeometry=false'
const layers=[
 ['latest_data','https://services2.arcgis.com/82iS1Pc7dgs3LFZv/arcgis/rest/services/GDOT_AADT_2023/FeatureServer/0/'],
 ['samples','https://services2.arcgis.com/I9cUOJUZvdGAJncI/ArcGIS/rest/services/Georgia_Department_of_Transportation_AADT/FeatureServer/0/'],
 ['early','https://services5.arcgis.com/buITjRsK0rZsAXbQ/arcgis/rest/services/GDOT_AADT_and_TruckPct_2008to2017/FeatureServer/0/'],
 ['alt_data','https://services2.arcgis.com/IxVN2oUE9EYLSnPE/arcgis/rest/services/GDOT_AADT/FeatureServer/1/']
]
if(fetch)mkdirSync(cache,{recursive:true})
const [current,previous,old,descriptions]=layers.map(([file,layer])=>{
 const path=join(cache,file+'.json')
 if(fetch)execFileSync('curl',['--fail','--silent','--show-error','--location','--retry','2',layer+query,'-o',path])
 const data=JSON.parse(readFileSync(path))
 assert.ok(data.features?.length&&!data.exceededTransferLimit,'Incomplete source '+file)
 const rows=new Map()
 for(const {attributes:a} of data.features){
   const id=a.Station_ID||a.name
   assert.ok(id,'Missing station id')
   rows.set(id,rows.has(id)?null:a) // ambiguous historic key, exclude both
 }
 return rows
})
const records={
 year:2023,source:'Georgia Department of Transportation AADT via public ArcGIS copies',
 url:urls[2023],urls,
 units:'vehicles/day, annual average',
 note:'Approximate matches to named roads. Annual volumes are for visual density only. No live observations, directional split or storm-hour traffic is inferred.'
}
const positive=n=>Number.isInteger(n)&&n>0
const rounded=n=>Math.round(n*10)/10
for(const dir of ['data','pin']){
 const city=JSON.parse(readFileSync(dir+'/city.json'))
 const [lon,lat]=city.origin,r=lat*Math.PI/180
 const dx=111412.84*Math.cos(r)-93.5*Math.cos(3*r)+.118*Math.cos(5*r)
 const dz=111132.92-559.82*Math.cos(2*r)+1.175*Math.cos(4*r)-.0023*Math.cos(6*r)
 const roads=createNetwork(city.roads,()=>0)
 const points=[]
 for(const id of [...current.keys()].sort()){
   assert.ok(current.get(id),'Duplicate station id '+id)
   const {Year,Latitude,Longitude,AADT,Statistics_type:type}=current.get(id)
   const x=(Longitude-lon)*dx,z=(lat-Latitude)*dz
   if(Math.abs(x)>2400||z< -2000||z>2400||Year!==2023||!positive(AADT))continue
   const hit=roads.nearest(x,z),road=roads.links[hit.link]
   // Exclude ramps, service drives and bridge decks, even if a nearby
   // through street might otherwise match. Skip ambiguous cross streets.
   if(hit.distance>9||road.b||!road.n||road.n==='Unnamed road'||road.k==='service'||road.k.endsWith('_link'))continue
   // Local 9xxx/rxxx points sit on ramps or ramp approaches. 0569 falls
   // on a service road and 0652 is at the Louisville / Clay intersection.
   if(/^051-[9r]/i.test(id)||id==='051-0569'||id==='051-0652')continue
   const desc=descriptions.get(id)?.description
   if(id==='051-7082')assert.ok(road.n==='Barnard Street'&&desc?.startsWith('Barnard St'))
   const history={}
   const near=(a,b)=>Math.hypot((a-Latitude)*dz,(b-Longitude)*dx)<=15
   const prior=previous.get(id),earlier=old.get(id)
   if(earlier&&near(earlier.Lat,earlier.Long)){
     for(const y of [2014,2016,2017])if(positive(earlier['AADT_'+y]))history[y]=earlier['AADT_'+y]
   }
   if(prior&&near(prior.Latitude,prior.Longitude)&&positive(prior.AADT))history[2022]=prior.AADT
   points.push({id,x:rounded(x),z:rounded(z),lat:Latitude,lon:Longitude,name:road.n,
     link:hit.link,offset:rounded(hit.distance),aadt:AADT,type,history})
 }
 const map=dir==='data'?'savannah':'pin'
 assert.ok(points.length>=(map==='pin'?4:80))
 records[map]=points
 console.log(map,points.length,'stations',Object.fromEntries([2014,2016,2017,2022].map(y=>[y,points.filter(p=>p.history[y]).length])))
}
writeFileSync('data/traffic.json',JSON.stringify(records).replaceAll('},{"id"','},\n{"id"')+'\n')
