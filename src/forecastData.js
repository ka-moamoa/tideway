import debby from '../data/debby.json' with {type:'json'}

const schema='tideway-ensemble/v1'
function checkSite(site){
  if(site!=='savannah'&&site!=='pin')throw Error('Choose Savannah or Pin Point first.')
}

// Debby's single 1° cell covers both maps. Keep the six-hour source resolution
// explicit, even though the solver expects an amount for each hour.
export function bundledPack(site){
  checkSite(site)
  const {model,initUtc,sourceStepHours,gridDegrees,gridPoint,source,attribution,limitations}=debby
  const members=debby.memberRain6hMm.map((blocks,id)=>({
    id,rainMm:blocks.flatMap(mm=>Array(sourceStepHours).fill(mm/sourceStepHours))
  }))
  return {schema,site,model,initUtc,sourceStepHours,gridDegrees,samplePoint:{...gridPoint},
    source,attribution,limitations,members}
}

// Validate the local interchange format. This cannot verify a file's provenance.
export function parsePack(obj,site){
  checkSite(site)
  if(obj?.schema!==schema)throw Error('Select a Forecast Challenge ensemble JSON from weather/ensemble.py. Single weather files open in the sandbox.')
  const {model,sourceProduct,sourceBand,gridDegrees,sourceStepHours,initUtc,attribution}=obj
  if(obj.site!==site)throw Error('Choose a pack for '+(site==='pin'?'Pin Point':'Savannah')+' or switch maps first.')
  if(model!=='WeatherNext 3'||sourceProduct!=='weathernext_3_0_0_0p1deg'||
    sourceBand!=='total_precipitation_1hr'||gridDegrees!==0.1||sourceStepHours!==1)
    throw Error('Use WeatherNext 3 hourly precipitation members on the 0.1° grid.')
  if(typeof initUtc!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:00:00Z$/.test(initUtc)||
    !Number.isFinite(Date.parse(initUtc))||new Date(initUtc).toISOString()!==initUtc.slice(0,-1)+'.000Z')
    throw Error('Use an exact initialization hour in UTC, such as 2025-07-01T00:00:00Z.')
  const date=new Date(initUtc),year=date.getUTCFullYear()
  if(year<2024||(year<2026&&date.getUTCHours()%3))
    throw Error('Choose a run from 2024 onward. Runs in 2024 and 2025 start every three hours UTC.')
  const {lat,lon}=obj.samplePoint||{},target=site==='pin'?32:32.1
  // The nearest 0.1° grid center for each map, allowing float32 coordinate noise.
  if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat-target)>.00005||Math.abs(lon+81.1)>.00005)
    throw Error('Use the nearest grid center at '+target.toFixed(1)+'° N, 81.1° W.')
  if(typeof attribution!=='string'||!attribution.trim())throw Error('Keep the WeatherNext 3 attribution in the exported pack.')
  if(!Array.isArray(obj.members)||obj.members.length<2||obj.members.length>64)
    throw Error('Include between 2 and 64 full WeatherNext 3 members.')
  const ids=new Set(),members=[]
  for(const member of obj.members){
    const {id,rainMm}=member||{}
    if(!Number.isInteger(id)||id<0||id>63||ids.has(id))
      throw Error('Give every member a distinct integer ID from 0 to 63.')
    ids.add(id)
    if(!Array.isArray(rainMm)||rainMm.length!==24)throw Error('Member '+id+' needs 24 hourly rain amounts in mm.')
    for(const mm of rainMm){
      if(!Number.isFinite(mm)||mm<0||mm>=1000)
        throw Error('Member '+id+' needs hourly rain amounts from zero to under 1,000 mm.')
    }
    members.push({id,rainMm:rainMm.slice()})
  }
  return {schema,site,model,sourceProduct,sourceBand,gridDegrees,sourceStepHours,initUtc,
    samplePoint:{lat,lon},attribution,members}
}

// Favor different downpour intensities and timing. Cumulative rain separates a
// burst in the morning from the same burst at night more than a one-hour shift.
function distance(a,b){
  let sum=0,accumulated=0
  for(let i=0;i<24;i++){
    const delta=a.rainMm[i]-b.rainMm[i]
    accumulated+=delta
    sum+=Math.abs(delta)+Math.abs(accumulated)/24
  }
  return sum
}

// A small stress test, never a probability estimate. Start with low and high
// totals, then take whichever whole member is farthest from its closest match.
export function selectMembers(pack,limit=4){
  if(!Number.isInteger(limit)||limit<1)throw Error('Choose a positive integer sample size.')
  const n=Math.min(4,limit)
  if(pack.members.length<=n)return pack.members.slice()
  const pool=pack.members.map(m=>({m,total:m.rainMm.reduce((a,b)=>a+b,0)}))
    .sort((a,b)=>a.total-b.total||a.m.id-b.m.id)
  if(n===1)return [pool[Math.floor(pool.length/2)].m]
  const selected=[pool.shift().m]
  while(selected.length<n){
    const wettest=pool[pool.length-1].total
    let best=-1,index=0
    pool.forEach(({m,total},i)=>{
      if(selected.length===1&&total<wettest)return
      const gap=Math.min(...selected.map(s=>distance(m,s)))
      if(gap>best){best=gap;index=i}
    })
    selected.push(pool.splice(index,1)[0].m)
  }
  return selected.sort((a,b)=>a.id-b.id)
}
