import records from '../data/storms.json' with {type:'json'}
import shipyard from '../data/shipyard.json' with {type:'json'}
import {defaultSettings,sum} from './model.js'

// Accounts describe the wider event, often outside both playable maps or
// the 24-hour slice. They never set a flooded cell or an impassable road.
const city=['City flood assessment · draft','https://www.savannahga.gov/DocumentCenter/View/36744/City-of-Savannah_FMP-Update_HIRA-Hazard-Identification-and-Risk-Assessment-Draft-03202026?bidId=#page=70']
const accounts={
 june:{
   name:'June deluge',title:'June thunderstorms',
   report:'On June 23, storms lingered over Chatham County. The airport measured 3.69 inches in a single hour. The rain continued after our water record ends.',
   sources:[city],
   task:'Jump to the downpour. Can a rain garden hold this much at once? Compare a detention park.',
   pin:'Start the evacuation drill ahead of the late burst. Which trips finish before the rain arrives?',
 },
 august:{
   name:'August rain',title:'August flash flooding',
   report:'WTOC reported a closure at Abercorn and DeRenne. The city recorded 22 flooded intersections. The airport saw less than an inch in this window. One station can miss a neighborhood downpour.',
   sources:[['WTOC','https://www.wtoc.com/2025/08/08/road-flooding-savannah-august-8-2025/'],city],
   task:'Check Impacts. If the map looks quiet, where would you add a rain gauge?',
   pin:'Look at the local creek record below. What else would you need to know about rain in the village?',
 },
 matthew:{
   name:'Matthew',title:'Hurricane Matthew',
   report:'Fallen trees cut off Pin Point’s only road for days. Neighbors turned Sweetfield of Eden Baptist Church into a shelter and supply hub. In Savannah, water reached doorways along River Street.',
   sources:[['Connect Savannah','https://www.connectsavannah.com/community-2/cant-keep-pin-point-down-3845481/'],['NWS field survey','https://www.weather.gov/media/chs/events/PSHCHS_Matthew2016.pdf#page=23']],
   task:'Try a barrier on River Street. Check both ends for water that gets around it.',
   pin:'Start at Sweetfield. Check Access on the way out. What would a fallen tree change? The sandbox closes roads for water alone.',
 },
 irma:{
   name:'Irma',title:'Hurricane Irma',
   report:'Water cut off a Rose Dhu resident near Coffee Bluff for hours. At Fort Pulaski, floodwaters swept away the wooden bridges across the moat.',
   sources:[['WTOC','https://www.wtoc.com/story/36378609/coffee-bluff-area-resident-cleaning-up-after-irmas-floodwaters/'],['National Park Service','https://www.nps.gov/fopu/learn/historyculture/climate.htm']],
   task:'Keep the rain, switch to predicted tide in Storm settings and compare high water along the river.',
   pin:'Raise one stretch of road near the marsh. Does the route beyond it still connect at high water?',
 },
 dorian:{
   name:'Dorian',title:'Hurricane Dorian',
   report:'After coastal evacuations, Georgia saw relatively little damage. Tybee’s mayor attributed water on a road to rain. A near miss is worth testing too.',
   sources:[['Georgia Public Broadcasting','https://www.gpb.org/news/2019/09/05/evacuation-lifted-in-coastal-georgia-after-hurricane-dorian']],
   task:'Check Access before you spend. Would the same plan make sense if sea level rose by a foot?',
   pin:'Try the evacuation drill before and after high water. Does an earlier departure help here?',
 },
 nicole:{
   name:'Nicole',title:'Tropical Storm Nicole',
   report:'At high tide, water covered US 80 near Bull River Bridge. Police closed the route to Tybee for about an hour. That crossing is outside both maps.',
   sources:[['WTOC','https://www.wtoc.com/2022/11/10/strong-wind-rain-nicole-impact-tybee-island/?outputType=amp']],
   task:'Set rainfall to zero. How much of the waterfront exposure remains?',
   pin:'At Diamond Causeway, test whether lifting one road keeps a whole route open.',
 },
 idalia:{
   name:'Idalia',title:'Hurricane Idalia',
   report:'River Street avoided the high water many feared. Two senior housing complexes lost power for over a day, leaving residents who needed medical devices especially vulnerable.',
   sources:[['WTOC · housing','https://www.wtoc.com/2023/09/01/community-helps-residents-senior-apartment-complex-during-power-outage/'],['WTOC · riverfront','https://www.wtoc.com/2023/08/31/idalia-causes-power-outages-storm-debris-savannah/']],
   task:'Place a pump in a low spot. Switch off pump power and see whether a microgrid helps.',
   pin:'Test a pump with power off near the village. What else would need backup power?',
 },
 debby:{
   name:'Debby',title:'Tropical Storm Debby',
   report:'Flooding surrounded 37 Tremont Park homes and reached inside at least six. WTOC reported rescues near Corvair and Hobson. Later Ogeechee River flooding falls outside this day.',
   sources:[['WTOC','https://www.wtoc.com/2024/08/06/floodwaters-trap-people-inside-their-homes/'],['NWS report','https://www.weather.gov/media/chs/TropicalEventSummary/PSHCHS_2024AL04_Debby_ImpactNarratives.pdf#page=5']],
   task:'Find a flooded block and test a detention park. Then try the same plan with Debby’s WeatherNext 2 Mini rain.',
   pin:'Try a rain garden near the park. Compare access during the heaviest rain and the coastal peak.',
 },
 helene:{
   name:'Helene',title:'Hurricane Helene',
   report:'Downed trees and power lines blocked Coffee Bluff Road, the only exit for some Southside residents. Some families were still recovering from Debby. The campaign’s tree locations are hypothetical.',
   sources:[['WTOC · access','https://www.wtoc.com/2024/09/27/recovery-efforts-continue-chatham-county-after-helene-ripped-through-southeast-georgia/'],['WTOC · recovery','https://www.wtoc.com/2024/09/26/residents-prepare-fur-hurricane-helene-while-still-recovering-tropical-storm-debby/?outputType=amp']],
   task:'Reuse a plan from Debby. Turn off pump power. Which investments still work?',
   pin:'Trace the village exit in Access. Where could neighbors keep supplies if debris blocked the way?',
 },
 november:{
   name:'November rain',title:'November downpour',
   report:'Street flooding returned to Corvair Avenue near Tremont Park months after Debby. WTOC also listed Abercorn at East Duffy among the flooded intersections.',
   sources:[['WTOC','https://www.wtoc.com/2024/11/07/roads-washed-out-flooded-torrential-rain-dumps-coastal-empire/'],['NWS event','https://www.weather.gov/chs/HeavyRain-6-8_Nov_2024']],
   task:'Try clogged drains, then restore capacity. Can maintenance change which streets flood?',
   pin:'Try a rain barrel network. Is there room left to catch the second burst of rain?',
 },
 may:{
   name:'May rain',title:'May street flooding',
   report:'WTOC visited Paulsen and 60th Streets after heavy rain. Residents described repeated street flooding and asked what more the city could do.',
   sources:[['WTOC','https://www.wtoc.com/2025/05/12/definitely-more-work-needs-be-done-savannah-locals-react-recent-flooding/']],
   task:'Try a rain garden and better drains on the same block. Which investment lasts longer?',
   pin:'Compare rain gardens and a floodable plaza near the park. What could the space do on dry days?',
 },
 october:{
   name:'October rain',title:'October street flooding',
   report:'Chatham County firefighters responded to a stranded vehicle near East Gateway Boulevard and Abercorn Street. A driver told WTOC her car stopped in rising water.',
   sources:[['WTOC','https://www.wtoc.com/2025/10/05/heavy-rain-flooding-savannah-sunday/']],
   task:'Scrub through Access one hour at a time. Which route breaks first? Try raising just that stretch.',
   pin:'Follow a route from the museum to Diamond Causeway. Would earlier bus service help?',
 }
}

export const archive=records.map(r=>{
 const rain=Math.max(...r.rainMm),crest=Math.max(...r.observedM)
 return {...r,...accounts[r.id],preset:'archive-'+r.id,year:r.initUtc.slice(0,4),
   total:sum(r.rainMm),crest,wetHour:r.rainMm.indexOf(rain)+1,crestHour:r.observedM.indexOf(crest)/10,
   creek:shipyard[r.id]}
}).sort((a,b)=>b.initUtc.localeCompare(a.initUtc))
const lookup=new Map(archive.map(r=>[r.preset,r]))
export const stormFor=preset=>lookup.get(preset)
export const archiveNames=Object.fromEntries(archive.map(r=>[r.preset,r.name+' · '+r.year]))
export const isEdited=s=>s.rain!==100||s.slr!==0||s.waterSource==='tide'||s.upkeep!==defaultSettings.upkeep||!s.power

// An exported plan can change stressors, never rewrite the station series.
export function archivedWeather(r,site,adjustments=defaultSettings){
 const {rain,slr,upkeep,power}=adjustments
 const tide=adjustments.waterSource==='tide'
 return {...defaultSettings,site,preset:r.preset,rain,slr,upkeep,power,surge:0,phase:0,
   waterSource:tide?'tide':'observed',boundary:tide?r.predictedM:r.observedM,
   imported:{schema:'savannah-weather/v1',model:'KSAV hourly observations',initUtc:r.initUtc,rainMm:r.rainMm}}
}

const fmt=options=>new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',...options})
const date=fmt({month:'short',day:'numeric'}), time=fmt({hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
const zone=fmt({hour:'numeric',timeZoneName:'short'})
const instant=(r,h)=>Date.parse(r.initUtc)+Math.round(h*60)*60000
export const localClock=(r,h)=>time.format(instant(r,h))
export const localDay=(r,h)=>date.format(instant(r,h))
export const eastern=r=>zone.formatToParts(instant(r,0)).find(p=>p.type==='timeZoneName').value
export const timestamp=(r,h)=>localDay(r,h)+' · '+localClock(r,h)

// One row per NOAA timestamp. Leave rain blank between hourly reports.
// The real report minute is included alongside its modeled hourly boundary.
export function stationCsv(storms){
 const lines=['event,year,hour,water_utc,water_local,zone,fort_pulaski_observed_m_navd88,fort_pulaski_predicted_m_navd88,noaa_inferred,noaa_rate_flag,ksav_report_utc,ksav_hourly_mm,ksav_trace']
 for(const r of storms){
   const start=Date.parse(r.initUtc)
   const iso=m=>new Date(start+m*60000).toISOString().replace('.000Z','Z')
   for(let i=0;i<=240;i++){
     const h=i/10,k=h-1
     const rainfall=i>0&&i%10===0?[iso(k*60+r.rainEndMinutes[k]),r.rainMm[k],+r.traceIndices.includes(k)]:['','','']
     lines.push([r.id,r.year,h,iso(i*6),timestamp(r,h).replace(' · ',' '),eastern(r),r.observedM[i],r.predictedM[i],
       +r.inferredIndices.includes(i),+r.rateFlagIndices.includes(i),...rainfall].join(','))
   }
 }
 return lines.join('\n')+'\n'
}
