import {dial,localHour,daylight,wrapHour} from './daylight.js'
import {archiveNames,stormFor,archivedWeather,isEdited,timestamp,localClock,localDay,eastern} from './storms.js'
import {stormLibrary} from './library.js'
import {createForecast} from './forecast.js'
import {firstProject} from './firstProject.js'
import {createStarter,offerStarter} from './starter.js'
import {createChronicle} from './chronicle.js'
import {createYears} from './campaign.js'
import {newJournal} from './journal.js'
import {lessons} from './discovery.js'
import {createGame} from './play.js'
import {coach} from './coach.js'
import {oddsPanel,chance} from './odds.js'
import {searchIndex} from './search.js'
import urbanPlaces from '../data/places.json'
import pinPlaces from '../pin/places.json'
import {communityData,localReport,shifts} from './community.js'
import {drill} from './drill.js'
import {soundscape} from './ambience.js'
import {howToButton,setupTutorials} from './howto.js'
import {design,rainYears} from './model.js'
const pin=location.hash.split('/')[0]==='#pin-point',site=pin?'pin':'savannah'
const places=pin?pinPlaces:urbanPlaces
import {inflateSync,strFromU8} from 'fflate'
import {BookOpen,Compass,CalendarRange,Gamepad2,Star,Circle,ArrowLeft,Users,Bus,Volume2,VolumeX,BatteryCharging,Barrel,Drone,Landmark,Rocket,Vault,ShieldCheck,createElement,Columns2,Search,Image as Scenery,ChevronsLeftRight,MapPin,ChevronDown,ChevronUp,ChevronRight,Waves,Layers,Route,CircleHelp,Hammer,SlidersHorizontal,CloudRain,WavesArrowUp,Building2,Unplug,GitFork,Plus,Minus,Scan,Box,Maximize,Plane,Info,RotateCcw,Play,Pause,X,Shovel,Sprout,Trees,Fan,Fence,House,Undo2,Trophy,FileUp,Download,ArrowRight,Check,RotateCw,Sun,Moon,Sunrise,Sunset,Eye,Map} from 'lucide'
import {lattice,defaultSettings,tools,presets,forcing,clamp,sum,comparison,run,centroid} from './model.js'
import {createScene} from './scene.js'
import debby from '../data/debby.json'
import pulaski from '../data/pulaski.json'
const icons={campaign:CalendarRange,book:BookOpen,compass:Compass,gamepad:Gamepad2,star:Star,circle:Circle,left:ArrowLeft,users:Users,bus:Bus,loud:Volume2,silent:VolumeX,shield:ShieldCheck,barrel:Barrel,battery:BatteryCharging,park:Landmark,drone:Drone,vault:Vault,floater:Waves,rocket:Rocket,compare:Columns2,chevrons:ChevronsLeftRight,search:Search,image:Scenery,pin:MapPin,down:ChevronDown,up:ChevronUp,right:ChevronRight,waves:Waves,layers:Layers,route:Route,help:CircleHelp,hammer:Hammer,adjust:SlidersHorizontal,rain:CloudRain,tide:WavesArrowUp,building:Building2,blocked:Unplug,split:GitFork,plus:Plus,minus:Minus,target:Scan,box:Box,expand:Maximize,fly:Plane,info:Info,replay:RotateCcw,play:Play,pause:Pause,x:X,shovel:Shovel,sprout:Sprout,trees:Trees,fan:Fan,fence:Fence,home:House,undo:Undo2,trophy:Trophy,upload:FileUp,save:Download,arrow:ArrowRight,check:Check,rotate:RotateCw,sun:Sun,moon:Moon,sunrise:Sunrise,sunset:Sunset,eye:Eye,map:Map}
const $=id=>document.getElementById(id), $$=s=>[...document.querySelectorAll(s)]
const ic=name=>createElement(icons[name],{'aria-hidden':'true'}).outerHTML
const escape=v=>String(v).replace(/[<>&"']/g,c=>({'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;',"'":'&#39;'})[c])
const f=n=>n.toLocaleString('en-US'),feet=d=>(d/.3048).toFixed(1)+' ft',inch=d=>(d/25.4).toFixed(2)+' in'
const mobile=()=>window.innerWidth<=730
$('stage').textContent=`Building ${pin?'Pin Point':'Savannah'} in 3D…`
document.querySelector('header .logo').innerHTML=document.querySelector('#loading .logo').innerHTML
$$('[data-i]').forEach(e=>e.innerHTML=ic(e.dataset.i))
const areas=pin?places.slice(0,7).map(([n,,x,z,d])=>[n,x,z,14,d]):[
 ['River Street',184,-298,20,540],['City Hall',7,-293,46,370],['Talmadge Bridge',-745,-1107,93,940],
 ['City Market',-398,-181,24,570],['Johnson Square',-15,-136,23,480],['Hutchinson Island',418,-737,30,1150],
 ['Forsyth Park',-494,1350,20,900],['Cathedral Basilica',-4,563,70,490],['Eastern Wharf',1154,138,18,990],
 ['Savannah River',74,-539,3,870]]
const names={...Object.fromEntries(Object.entries(presets).map(([k,v])=>[k,v.name])),...Object.fromEntries(rainYears.map(n=>['freq'+n,n+'-year rainfall'])),debby:'Storm Debby',...archiveNames,import:'Imported rain'}
// Scenic links open on a dry hour without changing the normal start view.
const tours={
 '#savannah/streets':[68,244,163,19,54],
 '#savannah/night':[68,244,158,28,44],
 '#savannah/river-night':[-98,-350,810,52,14.55],
 '#pin-point/night':[40,189,183,34,54],
 '#pin-point/streets':[40,189,183,34,54],
 '#savannah/colonial':[126,356,286,16,60],
 '#savannah/forsyth':[-415,1027,169,192,44],
 '#savannah/lafayette':[-38,594,188,-111,28],
 '#pin-point/park':[-186,219,141,23,54]
}
const scenic=tours[location.hash]
// An undated storm on a scenic link begins on dry streets at a specified
// hour. Elapsed storm time and every simulated quantity remain unchanged.
const startHour=scenic?(location.hash.endsWith('night')?21:8):0
let previewHour=-1
const previews=[[-1,'Follow storm clock'],[3,'03:00 · Late night'],[6.5,'06:30 · Sunrise'],[8,'08:00 · Morning rush'],[12.5,'12:30 · Lunch'],[17,'17:00 · Evening rush'],[19.25,'19:15 · Sunset'],[21,'21:00 · Night']]
function startInstant(record){
 return record?.initUtc||(state.preset==='debby'?debby.initUtc:state.preset==='import'?state.imported?.initUtc:null)
}
function showClock(h,stamp,elapsed){
 const control=$('sceneClock'),fixed=previewHour>=0
 control.hidden=mode!==0||!!layer
 if(control.hidden)return
 const phase=daylight(h)
 const icon=phase.rim>.36?(h<12?'sunrise':'sunset'):phase.night>.54?'moon':'sun'
 if(control.dataset.icon!==icon){
   control.dataset.icon=icon
   control.firstElementChild.innerHTML=ic(icon)
 }
 const label=dial(h)
 control.lastElementChild.textContent=fixed||label!==elapsed?label:''
 control.classList.toggle('fixed',fixed)
 const description=(fixed?'Preview':stamp?'Savannah local time':'Scene time')+' · '+label+' · Change lighting and street activity'
 control.title=description
 control.setAttribute('aria-label',description)
}
const landmarkViews={
 'Forsyth Park Fountain':tours['#savannah/forsyth'],
 'Colonial Park Cemetery':tours['#savannah/colonial'],
 'Lafayette Square':tours['#savannah/lafayette'],
 'Pin Point Neighborhood Park':tours['#pin-point/park']
}
let state={...defaultSettings,site},clock=scenic?0:14,playing=false,speed=1,mode=0,base,plan,baseline=false
let grid,geo,centers,scene,worker,job=0,busy=false,panel='',toast,activeTool='',angle=0,actions=[],undo=[],inspect=null
const journal=newJournal()
let starter,practice,chronicle,forecast,years,game,coaching,stressBase=null,oddsFactor=2,oddsSeed=1
let custom=null,activeWeather=0,showLabels=true,showRain=true,showTraffic=true,showWalkers=true,trafficYear=0,currentFrame=-1,previousRun,previousMode,flyover=false
const budget=()=>12-sum(actions.map(a=>tools[a.type].cost)), current=()=>baseline?base:plan
const tip=(s,ms=2850)=>{clearTimeout(toast);$('notice').textContent=s;$('notice').hidden=!s;if(s)toast=setTimeout(()=>$('notice').hidden=true,ms)}
const $drawer=$('drawer')
// Comparison is a view on a matching pair of runs. Never change weather,
// time or saved actions when the handle moves.
let comparing=false,divider=50,local=true,nearby=null,projectIndex=-1
let graphics='auto',selected=null,index,placeFilter='All',hits=[],cursor=-1
// Location, community priorities and transport drills are local workshop state.
const community=communityData(pin,places)
let observations=[]
let anchor=community.anchors[0],layer='',note='',coverage=null,stress=null,challenging=false,shock='blackout'
let buildPage='core',drillHour=8,shuttles=2,trials=null,driving=false,priorSpeed=1
const voices=soundscape()
let sound=false,loudness=.54,lightning=!matchMedia('(prefers-reduced-motion: reduce)').matches,nextFlash=5
const tabs=(items,active,prefix)=>`<div class="subtabs">${items.map(([k,title])=>`<button data-act="${prefix}-${k}" aria-pressed="${active===k}">${title}</button>`).join('')}</div>`
function areaContext(point){
 const {past,income}=community.at(point)
 return `<div class="context">${past?`1936 HOLC area <b>${past.id}</b>${past.grade==='D'?' · historically redlined':''}`:'No historical lending grade here'}<br>${income?.pct!=null?`<b>${income.lowPct??'—'}%</b> low income · <b>${income.pct}%</b> low or moderate${income.moe!=null?' (±'+income.moe+' points)':''}<br>${income.name} · 2016–20`:'No HUD income estimate here'}</div>`
}
function locationSelect(){
 const list=community.anchors
 const idx=list.findIndex(a=>a.name===anchor.name&&a.x===anchor.x&&a.z===anchor.z)
 return `<div class="placeRow"><select aria-label="Community focus" id="watch">${idx<0?`<option value="-1" selected>${escape(anchor.name)}</option>`:''}${list.map((a,i)=>`<option value="${i}" ${i===idx?'selected':''}>${escape(a.name)}</option>`).join('')}</select><button class="wide" aria-label="Fly to focus" data-act="visit">${ic('target')}</button></div>`
}
function communityPanel(){
 const groups=coverage|| (coverage=shifts(grid,centers,base,plan,community))
 const rows=groups.map((item,i)=>!item.total?'':`<tr><td>${i?'HUD ≥51%':'HOLC D'}</td><td>${item.was}</td><td>${item.spared}</td><td>${item.added}</td></tr>`).join('')
 return `${locationSelect()}
 <p class="hint">${escape(anchor.description||'What should stay accessible here? Check a place that residents identify.')}</p>
 <div class="set">${wide('test','shield','Stress test')}${wide('drill','bus','Evacuation drill')}</div>
 <div class="set">${wide('region','map',pin?'Switch to Savannah':'Switch to Pin Point')}</div>
 <h3>Community context</h3>
 ${tabs([['off','3D view'],...pin?[]:[['holc','Redlining']],['income','Income']],layer||'off','layer')}
 ${areaContext(anchor)}
 <p class="hint">${pin?'Pin Point is a Gullah Geechee community. Residents have organized tree care ahead of hurricanes. Which routes would they prioritize here?':'Savannah’s 1936 lending map reflects racial discrimination against Black neighborhoods. Which streets need investment today? Ask residents what the map misses.'} These layers describe areas. They cannot tell you a family’s income or how deep the water gets.</p>
 <h3>Who benefits across this map?</h3>
 <table><thead><tr><th>Area</th><th>Before</th><th>Spared</th><th>New</th></tr></thead><tbody>${rows}</tbody></table>
 <small>Exposed building footprints at any five-minute step. HUD rows include areas with at least 51% low- or moderate-income residents. Areas may overlap.</small>
 <label for="localNote">Resident priorities</label>
 <textarea id="localNote" maxlength="420" placeholder="What flood or maintenance issue is missing here?">${escape(note)}</textarea>
 <small>Saved with the plan for this focus. Leave out names and private details.</small>
 <div class="set">${wide('save','save','Save plan & note')}</div>
 <h3>Study area</h3>
 <p class="hint">Study areas have separate maps and plans. Save before switching.</p>
 <details><summary>Sources and limits</summary><p>City view includes <a target="_blank" rel="noopener" href="https://dsl.richmond.edu/panorama/redlining/data">Mapping Inequality, University of Richmond</a>, 1936 HOLC map adapted under <a href="https://creativecommons.org/licenses/by-nc/2.5/" target="_blank">CC BY-NC 2.5</a>. Grade D marked redlined areas. A missing grade is unknown. <a href="https://www.arcgis.com/home/item.html?id=09eceb08d95d429dae9f88fe39826bf1" target="_blank">HUD estimates</a> cover whole block groups. Margins refer to the combined share. Verify priorities directly with residents.</p></details>`
}
function stressPanel(){
 const r=localReport(grid,centers,anchor)
 const rows=[r.measure(base),r.measure(plan),stress]
 function metric(k,label){return `<tr><td>${label}</td>${rows.map(q=>`<td>${q?.[k]??'—'}</td>`).join('')}</tr>`}
 return `${locationSelect()}
 <p>Measure how quickly service breaks down within 300 m of this point. Compare your plan with the same plan under a failure.</p>
 ${tabs([['blackout','No power'],['clog','Clogged'],['both','Both'],['bridges','Bridges']],shock,'failure')}
 <p class="hint">${shock==='bridges'?'Close all '+grid.network.links.filter(l=>l.b).length+' mapped bridge links, even when dry. This tests dependence on crossings. No bridge damage is predicted.':shock==='blackout'?'Grid power off. Microgrids can support pumps.':shock==='clog'?'Normal drainage maintenance drops to zero. Upgraded drains retain capacity.':'Power off and normal drainage maintenance at zero.'}</p>
 <table><thead><tr><th>Full storm</th><th>Base</th><th>Plan</th><th>Failure</th></tr></thead><tbody>
 ${metric('exposed','Exposed buildings')}${metric('duration','Building-hours')}${metric('peak','Most isolated')}${metric('cut','Road hours cut')}${metric('longest','Longest cut (h)')}</tbody></table>
 <p class="hint">${r.count} footprints, ${r.points} road nodes. ${r.unserved} without a dry path excluded from isolation. Five-minute exposure intervals sum to building-hours. Isolation and cuts use hourly samples. Nearest road is ${escape(r.link?.n||'unknown')}.${r.link?.b?' Bridge status is unassessed.':''}</p>
 ${stress?`<div class="challenge"><b>${stress.peak>rows[1].peak||stress.duration>rows[1].duration||stress.cut>rows[1].cut?'Service worsens under stress':'No extra loss on these measures'}</b><p class="hint">Under the same failure, ${stressBase.exposed} buildings were exposed without upgrades and ${stress.exposed} with your plan. Nearest road hours cut went from ${stressBase.cut??"—"} to ${stress.cut??"—"}.</p><p class="hint">${stress.peak-rows[1].peak} change in peak isolation. ${Math.round((stress.duration-rows[1].duration)*10)/10} change in building-hours. Check whether service was already lost before the failure.</p></div>`:''}
 <button class="primary" data-act="stress" ${busy||challenging?'disabled':''}>${ic('shield')}${challenging?'Testing…':'Run failure test'}</button>
 <div class="set">${wide('community','users','Community')}${wide('build','hammer','Improve plan')}</div>
 <small>This test does not change your storm or plan.</small>`
}
function runStress(){
 if(busy||challenging)return
 if(shock==='bridges'){
   stressBase=localReport(grid,centers,anchor).measure(base,true);stress=localReport(grid,centers,anchor).measure(plan,true);open('test',true);return
 }
 const shockState={...state}
 if(shock!=='clog')shockState.power=false
 if(shock!=='blackout')shockState.upkeep=0
 challenging=true;stress=null
 const id=++testJob
 open('test',true)
 if(worker)worker.postMessage({test:id,settings:shockState,actions})
 else setTimeout(()=>completeStress(id,run(grid,shockState,actions),actions.length?run(grid,shockState):null),10)
}
let testJob=0
function completeStress(id,run,none){
 if(id!==testJob)return
 stressBase=localReport(grid,centers,anchor).measure(none||run)
 challenging=false;stress=localReport(grid,centers,anchor).measure(run)
 if(panel==='test')open('test',true)
}
function invalidateTest(){testJob++;stress=null;challenging=false}
function drillData(){
 if(trials)return trials
 const opts={hour:drillHour,buses:shuttles}
 const play=r=>drill(grid,r,centers,anchor,opts)
 return trials=[play(base),play(plan)]
}
function drillPanel(){
 const [b,p]=drillData()
 const line=(name,k)=>`<tr><td>${name}</td><td>${b[k]}</td><td>${p[k]}</td></tr>`
 return `${locationSelect()}
 <p>Can your group move ${p.people} fictional participants to the map edge? Send 24 cars and up to four shuttles in three waves.</p>
 ${range('leave','Start hour',0,20,1,drillHour,n=>n+' h')}
 ${range('bus','Shuttles · 12 seats each',0,4,1,shuttles,String)}
 <div id="drillStats"><table><thead><tr><th>Exercise</th><th>Base</th><th>Plan</th></tr></thead><tbody>
 ${line('Reach map edge','departed')}${line('No seat','waiting')}${line('Road cutoff','stranded')}${line('Exposed at origin','displaced')}</tbody></table></div>
 <button class="primary" data-act="dispatch" ${busy||!p.people?'disabled':''}>${ic('bus')} Watch plan departures</button>
 <p class="hint">The last row overlaps the others. It counts fictional participants whose starting building reaches about 6 inches of water above its entry in any sampled hour. It cannot establish actual displacement.</p>
 <p class="hint">Both columns use the selected hour and shuttles. Blue cars and yellow shuttles follow modeled roads. Timing is illustrative. The map edge is not a shelter. No traffic queues, return paths, verified safe routes or mortality estimates.</p>
 ${wide('community','users','Community')}`
}
function endDrill(){
 if(!driving)return
 driving=false;scene.setTrips([]);scene.drive(-1);$('journey').hidden=true;speed=priorSpeed;stopPlay()
}
function dispatch(){
 const planDrill=drillData()[1]
 if(comparing)compareView(false)
 baseline=false;open('');scene.projects(actions);markers()
 setLayer('');selected=null;scene.setTrips(planDrill.trips)
 clock=drillHour;setMode(0,false);priorSpeed=speed;speed=.25
 scene.fly(pin&&anchor.name==="Pin Point"?[-1060,330,2240,18,73]:[anchor.x,anchor.z,1350,12,64],.75)
 driving=true;playing=true;player();$('journey').hidden=false
}
function updateDrill(){
 scene.drive(driving?clock:-1)
 if(!driving)return
 const d=drillData()[1]
 if(clock>=drillHour+3&&playing){clock=drillHour+3;stopPlay()}
 const arrived=d.trips.reduce((n,v)=>n+(v.end<=clock?v.count:0),0)
 $('arrivals').textContent=arrived+' / '+d.people+' at edge · '+d.waiting+' without seats · '+d.stranded+' cut off'
}
function setLayer(name){
 layer=name==='off'?'':name
 scene.layer(layer,community[layer])
 $('sceneClock').hidden=mode!==0||!!layer
 $('contextKey').hidden=!layer
 if(layer){
   $('contextCopy').innerHTML=layer==='holc'?'<b>1936 HOLC</b> · Red shows grade D<br>Mapping Inequality · University of Richmond · CC BY-NC 2.5':'<b>HUD low + moderate income</b> · 2016–20<br>Share of block group residents'
   const colors=layer==='holc'?[['#83ccca','A'],['#7ea1e7','B'],['#ffd067','C'],['#e45857','D']]:[['#b5d9db','<25%'],['#53c3bc','25–50%'],['#286e99','51–74%'],['#9727ac','75%+'],['#929292','N/A']]
   $('layerScale').innerHTML=colors.map(([color,label])=>`<span><i style="background:${color}"></i>${label}</span>`).join('')
 }
}
function storeNote(){
 observations=observations.filter(a=>a.x!==anchor.x||a.z!==anchor.z)
 if(note.trim())observations.push({name:anchor.name,x:anchor.x,z:anchor.z,note})
 return observations.slice(-50)
}
function switchFocus(place){
 storeNote();anchor=place;invalidateTest();trials=null;note=observations.find(a=>a.x===anchor.x&&a.z===anchor.z)?.note||''
 visit()
}
function visit(){
 selected={...anchor,d:layer?1575:825,kind:'Landmark'}
 $('location').firstElementChild.textContent=anchor.name
 if(mode!==0)setMode(0,false)
 scene.fly([anchor.x,anchor.z,layer?1575:825,15,layer?79:54])
}
function switchSite(level){
 // Save a temporary per-map draft for a *switch*, independent of exports.
 try{
   sessionStorage.setItem('tide-'+site,JSON.stringify({schema:'tideway-plan/1',settings:state,actions,anchor,observations:storeNote(),note,clock,site}))
   sessionStorage.setItem('tideResume',pin?'savannah':'pin')
 }catch{if((actions.length||note)&&!confirm('Temporary storage is unavailable. Switch without keeping this plan?'))return}
 location.hash=(pin?'savannah':'pin-point')+(Number.isInteger(level)?'/mission-'+level:level==='start'?'/start':level==='history'?'/history':level==='campaign'?'/campaign':level==='forecast'?'/forecast':typeof level==='string'&&level.startsWith('storms/')?'/'+level:'');location.reload()
}
async function hear(){
 try{
   if(sound)voices.disable();else await voices.enable()
   sound=!sound;$('audio').innerHTML=ic(sound?'loud':'silent')
   $('audio').setAttribute('aria-pressed',String(sound))
   $('audio').title=sound?'Mute weather sounds':'Enable weather sounds'
 }catch{tip('Audio is unavailable here. Try opening the file in Chrome.')}
}
function ambience(dt,gameFrame){
 if(!base)return
 const h=Math.floor(clock),fr=gameFrame||current().frames[h],audible=gameFrame||mode===0
 const wet=audible?Math.min(1,fr.rain/20):0
 const flash=wet>.54&&nextFlash<=0
 nextFlash-=dt
 if(flash){
   nextFlash=8+Math.random()*10
   if(lightning&&showRain)$('flash').animate([{opacity:0},{opacity:.26,offset:.15},{opacity:.13,offset:.35},{opacity:0}],{duration:940})
 }
 if(sound)voices.update({rain:wet,tide:audible?clamp((fr.tide+1.2)/5,0,1):0,flow:audible?clamp(fr.drained/55000,0,1):0,pump:audible?clamp(fr.pumped/600,0,1):0,thunder:flash})
}
function profileOptions(d){
 const sources=[['center','Centered storm'],['mini','Debby · WeatherNext 2 Mini mean'],...[0,1,2,3].map(n=>['m'+n,'Debby · Mini run '+(n+1)])]
 if(custom&&sum(custom.rainMm)>0)sources.push(['file','Imported · '+escape(custom.model)])
 const record=design(d),scale=d.bound||'inches',years=+d.preset.slice(4)
 return `<p><b>${pin?'Pin Point':'Savannah'} · ${record.inches.toFixed(2)} in over 24 h</b><br>${100*record.aep}% annual chance of reaching or exceeding this point rainfall. NOAA Atlas 14, 90% interval ${record.low}–${record.high} in.</p>
 <details class="oddBox"><summary>Explore the odds · ${chance(years,1)>.999?'&gt;99.9':Number((100*chance(years,1)).toFixed(1))}% in 30 years</summary><div id="odds">${oddsPanel(years,oddsFactor,oddsSeed)}</div></details>
 <label for="profile">Rain timing</label><select id="profile">${sources.map(([id,name])=>`<option value="${id}" ${d.shape===id?'selected':''}>${name}</option>`).join('')}</select>
 <label for="bound">Depth to test</label><select id="bound">${[['inches','Central estimate'],['low','Lower 90% limit'],['high','Upper 90% limit']].map(([id,name])=>`<option value="${id}" ${scale===id?'selected':''}>${name} · ${record[id]} in</option>`).join('')}</select>
 <p class="hint">We scale the selected timing to this total. The annual chance applies only to the central, unscaled 24-hour rain amount. The surge, tide and street impacts have no assigned return period.</p>`
}

function splitPosition(value){
 divider=clamp(value,4,96)
 const n=Math.round(divider)
 $('divider').style.left=divider+'%'
 $('grip').setAttribute('aria-valuenow',n)
 $('grip').setAttribute('aria-valuetext',n+'% before, '+(100-n)+'% after')
 const visible=starter?.active()?starter.split():comparing||game?.split()||years?.split()||forecast?.split()
 scene.split(visible?divider/100:null)
 if(starter?.active())starter.divided(divider)
}
function compareView(on){
 comparing=!!on
 baseline=false
 document.body.classList.toggle('comparing',comparing)
 $('divider').hidden=$('paired').hidden=!comparing
 $('compare').setAttribute('aria-pressed',String(comparing))
 $('compare').querySelector('span').textContent=comparing?'Exit compare':'Compare'
 splitPosition(divider)
 if(scene){scene.projects(actions);markers()}
}
function targetProject(i,move=true){
 projectIndex=i
 const p=actions[i]
 if(!p)return
 const radius=tools[p.type].r
 const chatham=!pin&&Math.hypot(p.x+551,p.z-730)<1
 nearby={p,radius,name:chatham?'Chatham Square':pin&&p.x===-770&&p.z===270?'Bond Avenue':tools[p.type].name,
   buildings:grid.homes.filter((_,j)=>{const [x,z]=centers[j];return Math.hypot(x-p.x,z-p.z)<=radius})}
 if(move){
   selected=null
   const d=Math.max(370,3.55*radius,3.3*radius*innerHeight/innerWidth)
   scene.fly([p.x,p.z,d,chatham?20:scene.getPose()[3],55],1.25)
 }
}
function compareNumbers(){
 if(!comparing||!actions.length)return
 if(!nearby||nearby.p!==actions[projectIndex])targetProject(actions.length-1,false)
 const access=mode===2,around=local&&!access
 const peak=mode===1,h=Math.floor(clock)
 function value(r){
  const step=peak?r:r.frames[h]
  if(access)return step.closed
  if(!around)return step.exposed
  const depths=peak?r.peak:step.depth
  return nearby.buildings.reduce((sum,i)=>sum+(depths[i]-r.deck[i]>=.15),0)
 }
 const a=value(base),b=value(plan),diff=Math.abs(a-b)
 $('prior').textContent=f(a);$('later').textContent=f(b)
 $('metric').textContent=(access?'Road links cut':peak?'Exposed over 24 h':'Buildings exposed')+(diff?' · '+f(diff)+(b<a?' fewer':' more'):' · No change')
 $('scopeName').innerHTML=(around?escape(nearby.name)+' · '+nearby.radius+' m radius':'Whole map')+(access?'':ic('down'))
 $('scope').title=access?'All modeled streets':'Select a project or the whole map'
 $('scope').setAttribute('aria-label',$('metric').textContent+' · '+$('scopeName').textContent+' · Comparison options')
}
function startCompare(){
 endDrill();setLayer('')
 if(busy)return tip('The simulation is still running. Try again in a moment.')
 if(comparing){open('');compareView(false);redraw(true);return}
 if(!actions.length){open('compare');return}
 selected=null
 open('');inspect=null;$('readout').hidden=true
 compareView(true);targetProject(actions.length-1,!flyover);redraw(true)
}
function demo(){
 if(actions.length||busy)return
 stopPlay();open('');selected=null;clock=17;local=true;divider=50
 state={...defaultSettings,site}
 actions=[{type:'pump',x:pin?-770:-551,z:pin?270:730,angle:0}]
 undo=[[]];baseline=false
 setMode(0,false);targetProject(0);compareView(true);compute(true)
}
function compareIntro(){
 return `<p>Drag the divider to see the same storm before and after a project. Move the camera or scrub the timeline to explore both sides together.</p>
 <h3>${pin?"Try a Pin Point pump":"Try a Chatham Square pump"}</h3>
 <p>Load the coastal storm at hour 17 with one stormwater pump in ${pin?"Pin Point near Bond Avenue":"Chatham Square"}. This starts a new scenario.</p>
 <p class="hint">This teaching example was chosen for a visible change. The pump location and capacity are hypothetical. Try switching off power.</p>
 <button data-act="demo" class="primary">${ic('compare')} Try ${pin?'Pin Point':'Chatham Square'}</button>
 <div class="set">${wide('build','hammer','Build your own plan')}</div>`
}
function scopes(){
 return `<p>Before shows the baseline. After includes every project in your plan. The counts use the selected hour or the full storm in Impacts.</p>
 ${choice('allMap','map','Whole map','All modeled buildings and road links',ic('right'),!local)}
 ${actions.map((a,i)=>choice('focusProject-'+i,tools[a.type].icon,tools[a.type].name+' · '+(i+1),tools[a.type].r+' m radius · '+escape(grid.network.nearest(a.x,a.z)?.n||'Selected area'),ic('target'),i===projectIndex&&local)).join('')}
 <p>The circle marks the project area. Water can move beyond it. Exposure starts at 15 cm (about 6 in) of modeled water above the entry threshold. The Access view counts road links across the whole map.</p>
 <div class="set">${wide('details','layers','Full results')}${wide('weather','adjust','Storm settings')}</div>`
}
const dividerEl=$('divider')
let held=null
dividerEl.onpointerdown=e=>{
 if(e.button!==0)return
 e.preventDefault();held=e.pointerId;dividerEl.setPointerCapture(held)
 $('grip').focus({preventScroll:true});dividerEl.classList.add('sliding')
}
dividerEl.onpointermove=e=>{if(held===e.pointerId)splitPosition(e.clientX*100/innerWidth)}
dividerEl.onlostpointercapture=()=>{held=null;dividerEl.classList.remove('sliding')}
dividerEl.ondblclick=()=>splitPosition(50)
$('grip').onkeydown=e=>{
 const delta=e.shiftKey?10:2
 const position={ArrowLeft:divider-delta,ArrowRight:divider+delta,Home:4,End:96,PageUp:divider+10,PageDown:divider-10}[e.key]
 if(position!==undefined){e.stopPropagation();e.preventDefault();splitPosition(position)}
}
const quietMotion=matchMedia('(prefers-reduced-motion: reduce)')
quietMotion.addEventListener('change',()=>{if(panel==='graphics')open(panel,true)})
function displayPanel(){
 return `<label for="quality">Rendering quality</label>
 <select id="quality">${[['auto','Automatic'],['high','Detailed'],['lite','Lightweight']].map(([k,v])=>`<option value="${k}" ${graphics===k?'selected':''}>${v}</option>`).join('')}</select>
 <div id="renderHealth"></div>
 <label for="sceneTime">Lighting and street activity</label>
 <select id="sceneTime">${previews.map(([hour,name])=>`<option value="${hour}" ${previewHour===hour?'selected':''}>${name}</option>`).join('')}</select>
 <p>Follow the clock or hold a time in Sandbox. ${startInstant(stormFor(state.preset))?'The storm uses Savannah local time.':'This scene starts at '+dial(startHour)+'.'} Rush hours and lights are illustrative. They leave flood depths and evacuation times unchanged.</p>
 <label>Street traffic<input id="trafficToggle" type="checkbox" ${quietMotion.matches?'disabled':showTraffic?'checked':''}></label>
 <label>People walking<input id="walkToggle" type="checkbox" ${quietMotion.matches?'disabled':showWalkers?'checked':''}></label>
 <label for="trafficYear">Traffic reference year</label>
 <select id="trafficYear">${[0,2023,2022,2017,2016,2014].map(v=>`<option value="${v}" ${trafficYear===v?'selected':''}>${v||'Auto · storm year or 2023'}</option>`).join('')}</select>
 <p>${quietMotion.matches?'Reduced motion hides cars and walkers.':'Zoom in for passing cars and walkers.'} Georgia DOT annual averages guide traffic on covered roads. Missing years use 2023. Tap a street to see the reference. These visuals don’t affect evacuations.</p>
 <p>Automatic adjusts to your screen and frame rate. It starts with lighter effects on phones.</p>
 <p>Detailed adds moving clouds, reflected buildings, rain ripples and finer brickwork. Two views can make slower devices work harder.</p>
 <p>Lightweight reduces pixel density and skips the reflection pass. All modes use the same water depths and building counts.</p>
 <label>Show place names<input id="labelsToggle" type="checkbox" ${showLabels?'checked':''}></label>
 <label>Lightning glow<input id="lightning" type="checkbox" ${lightning?'checked':''}></label>
 ${range('loudness','Weather volume',0,100,1,Math.round(loudness*100),v=>v+'%')}
 <div class="set">${wide('audio',sound?'loud':'silent',sound?'Mute weather sounds':'Enable weather sounds')}</div>
 <label>Show rain<input id="rainToggle" type="checkbox" ${showRain?'checked':''}></label>`
}
const filters=['All','Neighborhood','Landmark',...pin?[]:['Square'],'Park']
function placesContent(){
 return `<div id="finder"><div class="searchbox">${ic('search')}<input id="query" type="search" placeholder="Address, place or street" aria-label="Address, place or street" autocomplete="off" spellcheck="false"></div>
 <div id="filters">${filters.map((k,i)=>`<button data-act="filter-${i}" aria-pressed="${i===0}">${i?k+'s':k}</button>`).join('')}</div></div>
 <p class="hint" id="coverage">Search downtown and part of Hutchinson Island. Address pins are approximate parcel locations.</p>
 <div class="set region">${wide('region','map',pin?'Switch to Savannah':'Switch to Pin Point')}</div><div id="matches"></div>`
}
function queryPlaces(){
 const value=$('query').value.trim()
 hits=index.find(value,placeFilter)
 cursor=-1
 $('coverage').textContent=!hits.length?'No match in this map. Check the street direction or try a nearby landmark.':value?'Address pins mark approximate parcels. Choose a result to fly there.':(pin?'Pin Point and surroundings. ':'Downtown and part of Hutchinson Island. ')+f(index.count)+' approximate parcel addresses, searchable offline.'
 const symbols={Neighborhood:'map',Square:'trees',Landmark:'pin',Park:'trees',Address:'building',Street:'route'}
 $('matches').innerHTML=hits.map(({name,kind},i)=>choice('place-'+i,symbols[kind],escape(name),kind==='Address'?'Approximate parcel':kind,ic('right'))).join('')
 $drawer.scrollTop=0
}
function filterPlaces(i){
 placeFilter=filters[i];$('query').value=''
 $$('#filters button').forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)))
 queryPlaces()
}
function setupFinder(){
 placeFilter='All';queryPlaces()
 const input=$('query')
 input.oninput=()=>{
  placeFilter='All';$$('#filters button').forEach((b,i)=>b.setAttribute('aria-pressed',String(i===0)))
  queryPlaces()
 }
 input.onkeydown=e=>{
  if(!hits.length)return
  if(e.key==='Enter'){e.preventDefault();locate(hits[Math.max(0,cursor)])}
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){
   e.preventDefault()
   cursor=clamp(cursor+(e.key==='ArrowDown'?1:-1),0,hits.length-1)
   const rows=$$('#matches button')
   rows.forEach((row,i)=>row.classList.toggle('active',i===cursor))
   rows[cursor].scrollIntoView({block:'nearest'})
  }
 }
 if(!mobile())input.focus()
}
function locate(hit){
 if(!hit)return
 if(driving)endDrill()
 open('');inspect=null;$('readout').hidden=true
 selected=hit
 const {name,x,z,d,kind}=hit
 $('location').firstElementChild.textContent=name+(kind==='Address'?' · Approx.':'')
 const view=mode===0&&landmarkViews[name]
 scene.fly(view||[x,z,d,mode===0?scene.getPose()[3]:0,kind==='Neighborhood'?64:mode===0?49:68],1.25)
}

let autoJob=0
function stopPlay(){autoJob=0;playing=false;player()}
const library=stormLibrary($('stormLibrary'),{ic,pin,switchSite,start:(r,jump)=>{
 endDrill();stopPlay();scene.stop();setLayer('')
 if(comparing)compareView(false)
 selected=inspect=null;baseline=false;$('readout').hidden=true;open('')
 clock=jump==='play'?0:jump==='rain'?r.wetHour:Math.round(r.crestHour)
 state=archivedWeather(r,site)
 if(!actions.length){
   if(pin&&r.id==='matthew')locate({name:areas[2][0],x:areas[2][1],z:areas[2][2],d:870,kind:'Landmark'})
   else if(!pin&&['matthew','irma','nicole'].includes(r.id))locate({name:'River Street',x:184,z:-298,d:1050,kind:'Landmark'})
   else scene.home()
 }
 setMode(0,false);compute(true)
 if(jump==='play')autoJob=job
}})
function showLibrary(id){
 stopPlay();scene.stop()
 const current=(panel==='weather'?draft:state).preset
 library(id||(current==='debby'?'debby':stormFor(current)?.id))
}
function player(){
 $('play').innerHTML=ic(playing?'pause':'play')
 $('play').setAttribute('aria-label',playing?'Pause':'Play')
 $('speed').textContent=speed+'×'
}
function plot(){
 const {mm,sea}=forcing(state)
 const ys=Array.from({length:97},(_,i)=>sea(i/4)),low=Math.min(...ys),high=Math.max(...ys)
 const pts=ys.map((v,i)=>[i*1000/96,36-(v-low)*29/Math.max(.01,high-low)].join(',')).join(' ')
 const bars=mm.map((r,i)=>{
  const h=36*r/Math.max(1,...mm)
  return Array.from({length:4},(_,a)=>`<rect x="${(i*4+a)*1000/96+1}" width="7.8" rx="1.4" y="${39-h}" height="${h}"/>`).join('')
 }).join('')
 $('plot').innerHTML=`<svg viewBox="0 0 1000 40" preserveAspectRatio="none" aria-hidden="true">
   <defs><linearGradient id="rainfall" x1="0" x2="0" y2="1"><stop stop-color="#78caff" stop-opacity=".84"/><stop offset="1" stop-color="#5297db" stop-opacity=".26"/></linearGradient></defs>
   <g fill="url(#rainfall)">${bars}</g><polyline points="${pts}" fill="none" stroke="#74e7ce" stroke-width="2" vector-effect="non-scaling-stroke"/>
   <path d="M0 40H1000" stroke="#ffffff45"/></svg>`+
   Array.from({length:9},(_,i)=>`<span class="tick" style="left:${i*12.5}%">${i*3}h</span>`).join('')
}
function redraw(force=false){
 if(!base||!scene)return
 const r=current(),i=Math.floor(clock),frame=r.frames[i],peak=mode===1
 const minutes=Math.floor(clock*60+1e-7)
 const record=stormFor(state.preset)
 const stamp=startInstant(record)
 const hh=minutes/60
 if(force||$('elapsed').dataset.minute!==String(minutes)){
   $('elapsed').dataset.minute=minutes
   $('elapsed').textContent=peak?'24 h':record?localClock(record,hh):[Math.floor(minutes/60),minutes%60].map(n=>String(n).padStart(2,'0')).join(':')
   $('clockTitle').textContent=peak?'Peak overlay':record?localDay(record,hh)+' '+eastern(record)+' · +'+i+'h':'Elapsed time'
   const time=previewHour>=0?previewHour:stamp?localHour(stamp,hh):wrapHour(hh+startHour)
   showClock(time,stamp,$('elapsed').textContent)
   $('scrub').setAttribute('aria-valuetext',peak?'Peak overlay':$('elapsed').textContent+' '+$('clockTitle').textContent+(mode===0?' · Scene '+dial(time):''))
 }
 $('cursor').hidden=peak;$('scrub').value=clock;$('cursor').style.left=(clock/24*100)+'%'
 if(!force&&currentFrame===i&&previousRun===r&&previousMode===mode)return
 currentFrame=i;previousRun=r;previousMode=mode;legend(mode)
 compareNumbers()
 scene.area(comparing&&local&&mode!==2?nearby:null)
 const visualHour=previewHour>=0?previewHour:stamp?localHour(stamp,i):wrapHour(i+startHour)
 scene.display(frame,r,mode,showRain,base,comparing?base.frames[i]:null,trafficYear||Number(record?.year),visualHour,previewHour>=0)
 $('rain').textContent=inch(sum(forcing(state).mm.slice(0,peak?24:i)))
 $('tide').textContent=feet(peak?Math.max(...r.frames.map(a=>a.tide)):frame.tide)
 $('rCaption').textContent=peak?'Rain total':'Rain so far'
 $('tCaption').textContent=peak?'Peak level':record?'Coastal level':'River level'
 $('impactTitle').textContent=peak?'Map · full storm':mode===2?'Map · current access':'Map · this hour'
 $('buildings').textContent=f((peak?r:frame).exposed)
 $('closed').textContent=f((peak?r:frame).closed)
 $('isolated').textContent=f((peak?r:frame).isolated)
 $('event').textContent=state.preset.startsWith('freq')&&((state.bound||'inches')!=='inches'||state.rain!==100)?'Adjusted rainfall':names[state.preset]
 $('source').textContent=record?(isEdited(state)?'What-if · ':'KSAV · ')+(state.waterSource==='tide'?'Predicted tide':'NOAA water'):state.preset.startsWith('freq')?'Atlas 14 · '+inch(sum(forcing(state).mm)):state.preset==='debby'?'WeatherNext 2 Mini':state.preset==='import'?'File · '+state.imported.model.slice(0,23):'24-hour scenario'
 $('versus').hidden=actions.length===0
 $('versus').children[0].classList.toggle('active',baseline)
 $('versus').children[1].classList.toggle('active',!baseline)
 $('count').textContent=actions.length||''
 if(inspect)readout()
}
function setMode(n,adjust=true){
 mode=n
 if(n===1)stopPlay()
 if(adjust&&!comparing){
   if(n===0)scene.home()
   else scene.fly(pin?[-300,350,2150,16,68]:[0,170,2150,16,68],1.3)
 }
 legend(n)
 $$('[data-view]').forEach(b=>{b.classList.toggle('active',+b.dataset.view===mode);b.setAttribute('aria-pressed',+b.dataset.view===mode)})
 $('clockTitle').textContent=n===1?'Peak overlay':'Elapsed time'
 redraw(true)
}
function legend(n){
 const key=n===0?['Building exposure · 6 in',['#ff963c','Exposed'],['#bdff70','Spared by plan']]:n===1?['Peak depth on land',['#37c7e1','2–6 in'],['#ffb436','6–18 in'],['#ff6243','18+ in']]:['Road access · scenario only',['#69f6d6','Under 8 in'],['#ff6743','Cut · 8+ in'],['#a5acbf','Bridge unchecked'],['#ffdc77','Isolated']]
 if(n===1&&actions.length&&!baseline)key.push(['#9df56b','Spared'])
 $('legend').hidden=n===0&&!comparing
 $('legend').innerHTML=`<b>${key[0]}</b><div class="dots">${key.slice(1).map(([color,name])=>`<span><i style="background:${color}"></i>${name}</span>`).join('')}</div>`
}
function receive({id,baseline:b,plan:p,test,stressResult,testBase,...data}){
 if(data.lessonJob){starter.receive(data);return}
 if(data.forecastJob){forecast.receive(data);return}
 if(data.pastJob){chronicle.receive(data);return}
 if(data.yearJob){years.receive(data);return}
 if(data.mission){game.receive(data);return}
 if(test){completeStress(test,stressResult,testBase);return}
 if(id!==job)return
 busy=false
 if(b)base=b
 plan=p||base
 coverage=trials=null;coaching=coach(grid,centers,base,plan,actions,state)
 if(!actions.length){baseline=false;if(comparing)compareView(false)}
 if(comparing&&(!nearby||actions[projectIndex]!==nearby.p))targetProject(actions.length-1,false)
 $('notice').hidden=true
 const found=journal.record(grid,centers,base,plan,actions,state)
 $('found').textContent=journal.count()+'/'+lessons.length
 if(found&&$('loading').hidden)tip('Discovery · '+found+'  —  See Discover',4300)
 $('loading').hidden=true
 plot();redraw(true);markers()
 if(practice?.active())practice.receive(plan)
 if(id===1&&offerStarter(location.hash))action('start')
 if(id===1&&scenic)scene.fly(scenic,1.75)
 if(id===autoJob){autoJob=0;speed=1;playing=true;player()}
 if(id===1&&/^#(?:savannah|pin-point)\/storms(?:\/[a-z]+)?$/.test(location.hash)){
    const storm=location.hash.split('/')[2]
    showLibrary(storm)
 }
 if(id===1&&/^#(?:savannah|pin-point)\/history(?:\/(?:pair|all|power))?$/.test(location.hash)){
   const [, ,mode]=location.hash.split('/')
   history.replaceState(null,'',location.href.split('#')[0]+location.hash.split('/')[0])
   action('chronicle',mode)
 }
 if(id===1&&location.hash.endsWith('/forecast')){history.replaceState(null,'',location.href.split('/forecast')[0]);action('forecast')}
 if(id===1&&location.hash.endsWith('/2060')){
    history.replaceState(null,'',location.href.split('/2060')[0])
    action('campaign');years.preview()
 }
 if(id===1&&location.hash.endsWith('/campaign')){history.replaceState(null,'',location.href.split('/campaign')[0]);action('campaign')}
 if(id===1&&location.hash.includes('/mission-')){
    const n=Number(location.hash.split('/mission-')[1])
    history.replaceState(null,'',location.href.split('/mission-')[0])
    if(Number.isInteger(n)&&n>=0&&n<=3)game.launch(n)
 }
 if(['build','details','scope','test','drill','community','journal'].includes(panel))open(panel,true)
}
function compute(full=false){
 invalidateTest();endDrill();coverage=trials=null
 const id=++job
 full=full||busy
 busy=true
 if(base)tip('Simulating 24 hours…',15000)
 const payload={id,settings:state,actions,base:full||!base}
 if(worker)worker.postMessage({...payload,geo:id===1?geo:null})
 else setTimeout(()=>receive({id,baseline:payload.base?run(grid,state):null,plan:actions.length?run(grid,state,actions):null}),10)
}
const closeBtn=`<button data-act="close" class="close" aria-label="Close panel">${ic('x')}</button>`
const choice=(act,ico,name,small='',end='',active=false)=>`<button class="choice${active?' active':''}" data-act="${act}">${ic(ico)}<span>${name}${small?`<small>${small}</small>`:''}</span>${end}</button>`
const wide=(act,icon,text)=>`<button class="wide" data-act="${act}">${ic(icon)} ${text}</button>`
function range(key,label,min,max,step,value,fmt){
 return `<label for="${key}Setting">${label} <output id="${key}Out">${fmt(value)}</output></label><input type="range" id="${key}Setting" data-format="${key}" min="${min}" max="${max}" step="${step}" value="${value}">`
}
const formats={leave:v=>v+' h',bus:String,loudness:v=>v+'%',rain:v=>v+'%',upkeep:v=>v+'%',phase:v=>(v>0?'+':'')+v+' h',surge:feet,slr:feet}
let draft
function weatherContent(){
 const d=draft,rec=stormFor(d.preset),designStorm=d.preset.startsWith('freq'),m=d.preset==='debby',file=d.preset==='import'
 const avg=m?debby:file?custom:null
 const src=avg?`<p><b>${escape(avg.model)}</b> · ${escape(avg.initUtc.slice(0,16).replace('T',' '))} UTC<br>${inch(sum(d.imported.rainMm))} of rain over 24 h at the original scale.</p>`:''
 return `<button class="wide archiveOpen" data-act="archive">${ic('book')} Storm library ${ic('right')}</button>
   <select id="preset" aria-label="Storm scenario">${Object.entries(names).filter(([k])=>k!=='import'||custom).map(([k,n])=>`<option value="${k}" ${k===d.preset?'selected':''}>${k==='debby'?'Debby · WeatherNext 2 Mini':n}</option>`).join('')}</select>
   <div class="rainShortcuts">${[5,10,50,100].map(y=>`<button data-act="freq-${y}" aria-pressed="${d.preset==='freq'+y}">${y}-year</button>`).join('')}</div>
   ${src}
   ${rec?`<p>${timestamp(rec,0)} Eastern · ${inch(rec.total)} airport rain in 24 h. Street impacts are simulated.</p>
    <label for="waterSource">Fort Pulaski water level</label>
    <select id="waterSource"><option value="observed">Observed water</option><option value="tide" ${d.waterSource==='tide'?'selected':''}>Predicted tide only</option></select>
    <small>Keep the rain and try the astronomical tide. Changes to the original settings create a what-if scenario.</small>`:designStorm?profileOptions(d):m?`<select id="member" aria-label="WeatherNext ensemble run"><option value="-1">Mean of four runs</option>${debby.memberTotalsMm.map((v,i)=>`<option value="${i}" ${i===d.member?'selected':''}>Run ${i+1} · ${inch(v)}</option>`).join('')}</select>
   <p class="hint">Historical experiment, Aug 5–6, 2024. Regional rain from a 1° model cell. NOAA’s Fort Pulaski gauge supplies the water level. Six-hour rain totals are spread evenly.</p>
   <small>Airport rain reached 8.52 in in the matching window. Choose Debby · 2024 in the storm library to play the hourly observations.</small>`:`<p>${file?'This file supplies rainfall only. Choose a coastal boundary below.':presets[d.preset].desc+'. '+inch(presets[d.preset].mm)+' of rain before adjustments.'}</p>`}
   ${range('rain','Rainfall scale',0,200,1,d.rain,formats.rain)}
   ${m||rec?'':range('surge','Peak storm surge',0,5,.05,d.surge,feet)+range('phase','High tide shift',-6,6,1,d.phase,formats.phase)}
   ${range('slr','Sea level increase',0,1.5,.01,d.slr,feet)}
   <small>Human-caused warming raises sea levels. Keep the rain fixed and raise the water level. Which streets take longer to drain?</small>
   ${range('upkeep','Drainage condition',0,100,5,d.upkeep,formats.upkeep)}
   <small>0% represents clogged drains. At 100%, normal capacity is available.</small>
   <label>Pump power available<input type="checkbox" id="power" ${d.power?'checked':''}></label>
   <button data-act="run" class="primary">Run scenario ${ic('arrow')}</button>
   <div class="set">${wide('upload','upload','Import weather or plan')}</div>
   <p class="hint">Use a Savannah weather JSON file or a saved Tideway plan. Loading a plan replaces the current plan.</p>
   ${wide('sample','save','Download sample weather file')}`
}
function details(){
 const diff=comparison(grid,base,plan)
 const row=(name,k)=>`<tr><td>${name}</td><td>${f(base[k])}</td><td>${f(plan[k])}</td></tr>`
 const disconnected=r=>r.frames.filter(f=>f.isolated>0).length
 return `${actions.length&&!comparing?wide('showPair','compare','Compare on map'):''}<p>${state.preset.startsWith('freq')?'Design rainfall':names[state.preset]} · ${inch(sum(forcing(state).mm))} over 24 hours. Water level peaks at ${feet(Math.max(...plan.frames.map(i=>i.tide)))} at hourly resolution.</p>
 <table><thead><tr><th>Storm impacts</th><th>Baseline</th><th>Plan</th></tr></thead><tbody>
 ${row('Buildings exposed','exposed')}${row('Most links cut','closed')}${row('Most isolated junctions','isolated')}</tbody></table>
 <p><b>${diff.spared}</b> buildings avoid exposure. <b>${diff.newly}</b> become exposed. Outdoor peak water rises by over an inch at <b>${diff.worse}</b> buildings.</p>
 <h3>Between hourly snapshots</h3>
 <p>The plan exposes ${f(plan.fineExposed)} buildings at any five-minute step. ${f(plan.fineExposed-plan.exposed)} would be missed counting only on the hour.</p>
 <details><summary>Water balance · cubic meters</summary>
 <table>${Object.entries({rain:'Gross rain',initialLoss:'Initial loss',inlet:'From coast',outlet:'To coast',drain:'Drainage and infiltration',pump:'Mechanical removal',retained:'Held in storage',standing:'Water on land',residual:'Unaccounted'}).map(([k,label])=>`<tr><td>${label}</td><td>${k==='residual'?plan.volume[k].toFixed(2):f(Math.round(plan.volume[k]))}</td></tr>`).join('')}</table>
 <p>A small residual checks arithmetic only. Outlet locations, water levels and local drainage still require calibration.</p></details>
 <h3>What counts as exposed?</h3>
 <p>At least 6 inches of simulated water at a footprint’s center, accounting for raised entries. Each building is counted once in the full storm. This cannot estimate damage or occupants.</p>
 <h3>What counts as isolated?</h3>
 <p>We remove road links with 8 inches of water at any sampled point. A junction or road end is isolated if it loses its path to the map edge. ${f(plan.frames[0].total)} interior points had a path when dry. ${f(grid.network.nodes.length-grid.network.exits.length-grid.network.total)} already lacked a path. The default run assumes mapped bridges remain available. Test their loss in Community.</p>
 <p>These cutoffs are game rules. There is no travel advice here. For emergency instructions, follow <a href="https://www.chathamemergency.org/PrepareNow/EvacuationResources" target="_blank" rel="noopener">Chatham Emergency Management Agency</a>.</p>
 ${wide('save','save','Export plan and results')}`
}
function buildTitle(){
 const tool=tools[activeTool]
 const hint=tool?`${tool.name} · ${activeTool==='road'?'Tap a road to raise it.':'Tap land to place.'}`:budget()?'Choose a project, then tap the map.':'Out of credits. Undo or remove a project.'
 return `<h2>Build a plan</h2>${wide('undo','undo','Undo')}${closeBtn}<small aria-live="polite">${escape(hint)}<b>${budget()} cr</b></small>`
}
function buildContent(){
 const d=comparison(grid,base,plan),free=budget(),delta=plan.isolated-base.isolated
 const safe=!d.newly&&delta<=0,roadTarget=Math.min(3,base.closed)
 const goal=(icon,title,value,target)=>{
   const met=safe&&target>0&&value>=target
   const progress=value<0?`${f(-value)} more`:target?`${f(value)} (goal ${target})`:'None cut'
   return `<div class="goal${met?' met':''}">${ic(met?'check':icon)} ${title}<b>${progress}</b></div>`
 }
 const isolation=delta?`${f(Math.abs(delta))} ${delta<0?'fewer':'more'} isolated junctions at peak`:'Peak isolation unchanged'
 const compact=mobile()||innerHeight<=700
 const catalog=`${tabs([['core','Essentials'],['everyday','Neighborhood'],['future','Futures lab']],buildPage,'catalog')}
 ${buildPage==='future'?`<div class="future">${ic('rocket')} <span>Experimental challenge<br><small>Can your concept survive a blackout?</small></span></div><p class="hint">Fictional district deployments and capacities. Select a concept for its limits.</p>`:''}
 <div class="toolgrid">${Object.entries(tools).filter(([,t])=>(t.group||'core')===buildPage).map(([k,t])=>choice('tool-'+k,t.icon,t.name,buildPage==='future'?({swarm:'Six-hour drone response',float:'Lift with rising water',vault:'Power-dependent storage'})[k]:'',`<b>${t.cost} cr</b>`,activeTool===k).replace('<button ',t.cost>free?'<button disabled ':'<button ')).join('')}</div>
 ${activeTool?`<p class="hint">${tools[activeTool].desc}</p>${activeTool==='wall'?wide('rotate','rotate','Rotate barrier · '+angle+'°'):''}`:''}`
 return `${compact?catalog:''}<div class="planGoals" aria-live="polite">
 ${goal('building','Buildings spared',d.spared,5)}
 ${goal('route','Fewer closures at map peak',base.closed-plan.closed,roadTarget)}
 <small class="${safe?'':'warning'}">${actions.length?`${safe?'':'Try again · '}${f(d.newly)} newly exposed · ${isolation}`:'No new exposures or increase in peak isolation.'}</small>
 </div>
 ${coaching&&!busy&&(coaching.spot||plan.closed)?`<div class="set findTargets">${coaching.spot?wide('findBlock','target','Find exposed block'):''}${plan.closed?wide('findRoad','route','Find cut road'):''}</div>`:''}
 <div class="funds" aria-label="Remaining credits">${Array.from({length:12},(_,i)=>`<i class="${i<free?'remaining':''}"></i>`).join('')}</div>
 <small>${free} of 12 credits left · Illustrative costs</small>
 ${coaching&&!busy?`<div class="coach">${escape(mode===2&&!actions.length?'Red lines mark road links cut at this hour. Try Raise road on one of them.':coaching.feedback)}</div>`:''}
 ${compact?'':catalog}
 ${actions.length?`<button class="primary" data-act="showPair">${ic('compare')} Compare on map</button>`:''}
 <div class="set">${actions.length?wide('test','shield','Stress test'):''}${wide('details','layers','Compare totals')}</div>
 <div class="set">${wide('save','save','Save plan')}${wide('clear','replay','Clear')}</div>`
}
let manual,urlGuide
function openGuide(chapter){
 stopPlay();scene.stop()
 const dialog=$('fieldGuide'),frame=dialog.querySelector('iframe')
 if(!urlGuide){
   const bytes=inflateSync(Uint8Array.from(atob(manual),c=>c.charCodeAt(0)))
   urlGuide=URL.createObjectURL(new Blob([bytes,`<script>document.addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage('close-tideway-guide','*')})</script>`],{type:'text/html;charset=utf-8'}));manual=null
   window.addEventListener('message',e=>{if(e.source===frame.contentWindow&&e.data==='close-tideway-guide'&&dialog.open)dialog.close()})
   frame.src=urlGuide
 }
 if(chapter)frame.src=urlGuide+'#'+chapter
 dialog.showModal()
}
$('fieldGuide').querySelector('button').onclick=()=>$('fieldGuide').close()
function guide(){
 return `<button class="primary" data-act="start">${ic('play')} Start Here · Guided campaign</button>
 <button class="wide" data-act="guide">${ic('book')} Open field guide</button><p><b>Which trip would you want to protect?</b> In Tideway, you can replay a flood, change one decision and compare who can still get through. Neighbors in the game are fictional. Local history comes from the sources in the field guide.</p>
 ${wide('chronicle','book','Historical campaign')}
 ${wide('forecast','rain','Forecast Challenge')}
 <div class="set">${wide('campaign','campaign','Campaign')}${wide('missions','gamepad','Missions')}</div>
 <div class="set">${wide('journal','compass','Discoveries')}${wide('history','book','Storm history')}</div>
 <h3>Explore the city</h3>
 <p>Use Search or press / to find a street, parcel, landmark, park or neighborhood. The lookup runs offline. A marker is a camera target, not a surveyed entrance.</p>
 <p><b>Compare</b> or C shows the baseline on the left and your plan on the right. Drag the divider, or focus the handle and use the arrow keys. Double-click to center. Flyover and the timeline control both views. Select the counts to change the comparison area.</p>
 <p>Try Chatham Square from Compare with an empty plan. The 145 m circle shows the pump’s modeled footprint. Orange roofs meet the exposure cutoff. Lime roofs fall below it with the plan.</p>
 ${wide('graphics','image','Graphics and effects')}
 <p>Drag to pan. Right-drag or Shift-drag to orbit and tilt. Scroll or pinch to zoom. Tap any block for depth and access. Use the arrow keys to pan, Q/E to orbit and Space for playback.</p>
 <p><b>Simulation</b> animates a storm. <b>Impacts</b> shows each location’s highest water over 24 hours. These peaks may occur at different times. <b>Access</b> tests the roads at the selected hour.</p>
 <label>Show place names<input id="labelsToggle" type="checkbox" ${showLabels?'checked':''}></label>
 <label>Lightning glow<input id="lightning" type="checkbox" ${lightning?'checked':''}></label>
 ${range('loudness','Weather volume',0,100,1,Math.round(loudness*100),v=>v+'%')}
 <div class="set">${wide('audio',sound?'loud':'silent',sound?'Mute weather sounds':'Enable weather sounds')}</div>
 <label>Show rain<input id="rainToggle" type="checkbox" ${showRain?'checked':''}></label>
 <div class="set">${wide('places','map','Places')}${wide('weather','adjust','Weather')}</div>
 ${wide('archive','book','Storm library')}
 <h3>What drives the water?</h3>
 <p>Four invented storms and a historical WeatherNext 2 Mini experiment drive a simplified 20 m surface-flow model. Try more rain, higher seas or clogged drains. The chart shows hourly rain and river level on separate relative scales. Impacts and water depths update at each completed hour. The totals panel shows rain so far and river height relative to the reference datum.</p>
 <p>Use rainfall scenarios from 2 to 1,000 years to scale a storm shape to the local <a href="https://hdsc.nws.noaa.gov/pfds/" target="_blank">NOAA Atlas 14</a> 24-hour estimate. Import authorized WeatherNext 3 hourly amounts as a weather file to use its timing. These scenarios do not assign a recurrence interval to damage or storm surge.</p>
 <p>Tap the storm name to import weather, change scenarios or restore a saved plan. Conditions are uniform across the map. Water moves downhill between cells. There is no surveyed pipe network or local calibration.</p>
 <p>All flood results are experimental. For current conditions and emergency instructions, use <a href="https://www.chathamemergency.org/" target="_blank" rel="noopener">CEMA</a>.</p>
 <h3>Data and credits</h3>
 <p>Two separate 4.8 × 4.4 km scenes cover downtown Savannah and Pin Point. Switch maps in Community or Search. Pin Point uses SAGIS buildings and streets, USGS hydrography and 3DEP, and USDA imagery. Bridge heights are illustrative. Building heights, trees, ships, landmarks and materials include artistic estimates.</p>
 <p>Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap contributors</a>, <a href="https://docs.overturemaps.org/attribution/" target="_blank">Overture Maps Foundation</a> and Microsoft ML Buildings (ODbL). USGS 3DEP terrain and 2025 USDA NAIP aerial imagery.</p>
 <p>Approximate parcel locations from <a target="_blank" rel="noopener" href="https://pub.sagis.org/arcgis/rest/services/OpenData/Parcels/FeatureServer/27">SAGIS / Chatham County BOA, 2025 Parcel Digest</a>. Neighborhoods and parks from the City of Savannah and SAGIS / Metropolitan Planning Commission. Search covers part of the county and combines units at the same base address.</p>
 <p>Debby uses four research runs of <a href="https://huggingface.co/weathernext-community/weathernext2-mini" target="_blank">WeatherNext 2 Mini</a> and <a href="https://tidesandcurrents.noaa.gov/stationhome.html?id=8670870" target="_blank">Fort Pulaski water levels</a> as a coastal proxy. ${escape(debby.attribution)}</p>`
}
function open(name,refresh=false){
 const scroll=refresh?$drawer.scrollTop:0
 if(!refresh&&name===panel)name=''
 if(name&&driving&&name!=='graphics')endDrill()
 if(name!=='community'&&layer)setLayer('')
 if(name==='build'&&comparing){compareView(false);redraw(true)}
 panel=name;document.body.dataset.panel=name
 if(panel!=='build'){activeTool='';document.body.classList.remove('placing');scene?.projects(baseline?[]:actions)}
 $drawer.hidden=!name
 const left=['places','weather','details','compare','scope'].includes(name)
 document.body.classList.toggle('drawer-left',!!name&&left)
 document.body.classList.toggle('drawer-right',!!name&&!left)
 $drawer.className='surface'+(left?' left':'')+(name==='build'?' builder':name==='places'?' finder':'')
 if(!name)return
 if(!refresh){inspect=null;$('readout').hidden=true}
 if(name==='weather'&&!refresh)draft=structuredClone(state)
 const views={
   history:['Savannah storm history',journal.history],journal:['Discoveries',journal.panel],
   community:['Community',communityPanel],test:['Infrastructure stress',stressPanel],drill:['Evacuation drill',drillPanel],places:[pin?'Search Pin Point':'Search Savannah',placesContent],graphics:['Graphics and effects',displayPanel],
   compare:['Before and after',compareIntro],scope:['Comparison area',scopes],
   weather:['Storm settings',weatherContent],build:['Build a plan',buildContent],details:['Compare impacts',details],help:['Tideway guide',guide]
 }
 const [title,fn]=views[name]
 $drawer.setAttribute('aria-label',title)
 const toolScroll=refresh&&$drawer.querySelector(`[data-act="catalog-${buildPage}"][aria-pressed=true]`)?$drawer.querySelector('.toolgrid')?.scrollLeft:0
 $drawer.innerHTML=`<div class="title">${name==='build'?buildTitle():`<h2>${title}</h2>${closeBtn}`}</div>${fn()}`
 $drawer.scrollTop=scroll
 if(name==='places')setupFinder()
 if(name==='build') {
  if(toolScroll)$drawer.querySelector('.toolgrid').scrollLeft=toolScroll
  $drawer.querySelector('[data-act=undo]').disabled=!undo.length
  $drawer.querySelector('[data-act=clear]').disabled=!actions.length
 }
}
function prepare(k){
 draft=stormFor(k)?archivedWeather(stormFor(k),site):{...defaultSettings,site,preset:k,surge:presets[k]?.surge??.25}
 if(k.startsWith('freq'))Object.assign(draft,{shape:'mini',bound:'inches',surge:0})
 if(k==='debby')Object.assign(draft,{imported:debby,member:-1,boundary:pulaski.observedM})
 if(k==='import')draft.imported=custom
 open('weather',true)
}
$drawer.oninput=e=>{
 const key=e.target.dataset.format
 if(e.target.id==='localNote'){note=e.target.value;return}
 if(key==='loudness'){loudness=+e.target.value/100;voices.volume(loudness);$('loudnessOut').textContent=e.target.value+'%';return}
 if(key==='leave'||key==='bus'){
   if(key==='bus')shuttles=+e.target.value;else drillHour=+e.target.value
   trials=null;$(key+'Out').textContent=formats[key](+e.target.value)
   const temp=document.createElement('div');temp.innerHTML=drillPanel();$('drillStats').innerHTML=temp.querySelector('#drillStats').innerHTML
   return
 }
 if(key){
    const v=+e.target.value;draft[key]=v;$(key+'Out').textContent=formats[key](v)
 }
}
$drawer.onchange=e=>{
 const {id,value,checked}=e.target
 if(id==='watch'&&+value>=0){switchFocus(community.anchors[+value]);open(panel,true);return}
 if(id==='profile'){draft.shape=value;if(value==='file')draft.imported=custom;else delete draft.imported}
 if(id==='bound')draft.bound=value
 if(id==='lightning')lightning=checked
 if(id==='quality'){graphics=value;scene.graphics(value);measuredAt=0;$('renderHealth').textContent=''}
 if(id==='preset')prepare(value)
 if(id==='waterSource'&&stormFor(draft.preset))draft=archivedWeather(stormFor(draft.preset),site,{...draft,waterSource:value})
 if(id==='power')draft.power=checked
 if(id==='labelsToggle')showLabels=checked
 if(id==='trafficToggle'){showTraffic=checked;scene.showTraffic(checked)}
 if(id==='walkToggle'){showWalkers=checked;scene.showWalkers(checked)}
 if(id==='sceneTime'){previewHour=+value;redraw(true)}
 if(id==='trafficYear'){trafficYear=+value;redraw(true)}
 if(id==='rainToggle'){showRain=checked;redraw(true)}
 if(id==='member'){
   const i=+value;draft.member=i
   draft.imported=i<0?debby:{...debby,rainMm:debby.memberRain6hMm[i].flatMap(v=>Array(6).fill(v/6)),statistic:'member '+(i+1)}
   open('weather',true)
 }
}
function markers(){
 $('labels').innerHTML=areas.map(([n],i)=>`<div class="label${i===9?' river':''}">${i===9?n:`<button data-act="go-${i}">${n}</button>`}</div>`).join('')+
 (baseline?[]:actions).map((a,i)=>`<div class="label project"><button title="Review ${tools[a.type].name}" data-act="project-${i}">${ic(tools[a.type].icon)}</button></div>`).join('')
}
function labels(project,pose){
 if(practice?.active()){practice.label(project);return}
 if(starter?.active()){starter.label(project);return}
 if(chronicle?.active()){chronicle.label(project);return}
 if(forecast?.active()){forecast.label(project);return}
 if(years?.active()){years.label(project);return}
 if(game?.active()){game.label(project);return}
 $('compass').style.transform=`rotate(${-pose[3]}deg)`
 const bounds=[],width=innerWidth,height=innerHeight
 const nodes=$('labels').children
 const pin=$('location')
 if(selected){
   const pos=project(selected.x,selected.z,2)
   pin.hidden=!pos.visible||pos.x<18||pos.x>width-18||pos.y<115||pos.y>height-128||!!activeTool
   if(!pin.hidden){
     pin.style.transform='translate3d('+pos.x+'px,'+pos.y+'px,0) translate(-50%,-100%)'
     bounds.push([pos.x,pos.y])
   }
 }else pin.hidden=true
 for(let i=nodes.length-1;i>=0;i--){
   const node=nodes[i],a=actions[i-areas.length],p=a?[a.x,a.z,26]:areas[i].slice(1),v=project(...p)
   const {x,y}=v
   const hide=(panel==='places'&&x<450)||comparing&&(a?x<width*divider/100+20:!flyover||y<214||Math.abs(x-width*divider/100)<84)||!v.visible||!a&&(!showLabels||mode===2||pose[2]>2700||activeTool||inspect||bounds.length>=(mobile()?2:5))||x<67||x>width-65||y<(mobile()?169:137)||y>height-145||
   !a&&(i===9&&mobile()||x<(mobile()?310:330)&&y<(mobile()?344:430)||bounds.some(([u,w])=>Math.abs(u-x)<143&&Math.abs(w-y)<65))
   node.hidden=hide
   if(!hide){bounds.push([x,y]);node.style.transform=`translate3d(${x}px,${y}px,0) translate(-50%,-100%)`}
 }
}
function validPoint(p){return p&&Number.isFinite(p.x)&&Number.isFinite(p.z)&&Math.abs(p.x)<=2390&&p.z>=-1990&&p.z<=2390}
function placement(p,type=activeTool){
 if(!type||baseline||!validPoint(p))return
 let {x,z}=p,theta=angle*Math.PI/180
 if(type==='road'){
   const near=grid.network.nearest(x,z,false)
   if(!near||near.distance>95)return
   x=near.x;z=near.z;theta=near.angle
 }
 if(grid.wet[grid.cell(x,z)])return
 return {type,x,z,angle:theta}
}
function commit(next){
 undo.push(actions);actions=next;baseline=false
 if(activeTool&&budget()<tools[activeTool].cost)activeTool=''
 document.body.classList.toggle('placing',!!activeTool)
 scene.projects(actions);markers();compute()
}
function click(p){
 if(practice?.active()){practice.map(p);return}
 if(starter?.active()){starter.map(p);return}
 if(chronicle?.active()||game?.active()||years?.active()||forecast?.active())return
 if(panel==='community'&&validPoint(p)){
   switchFocus({...p,name:grid.network.nearest(p.x,p.z)?.n||'Map point'})
   open('community',true);return
 }
 if(activeTool){
   const a=placement(p)
   if(!a)return tip(activeTool==='road'?'Choose a point near a road on land.':'Choose dry ground or a flooded block inside the study area.')
   if(actions.some(b=>b.type===a.type&&Math.hypot(b.x-a.x,b.z-a.z)<35))return tip('That action is already here. Try another block.')
   if(budget()<tools[a.type].cost)return tip('Not enough credits. Undo an action to recover credits.')
   commit(actions.concat(a));return
 }
 if(panel){open('');return}
 selected=null
 if(!validPoint(p)){tip('Choose a location inside the study area.');return}
 inspect={...p,near:grid.network.nearest(p.x,p.z)}
 readout()
}
function exposureTime(r,i){
 const m=Math.round(60*r.onset[i])
 return m?String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')+' · '+Math.round(r.duration[i]*60)+' min':'Never'
}
function pairedReadout(i,near){
 const h=Math.floor(clock),peak=mode===1
 const cell=r=>feet(peak?r.peak[i]:r.frames[h].depth[i])
 const link=r=>near.b?'Bridge unchecked':r.frames[h].blocked[near.link]?'Cut':'Below cutoff'
 return `<p>${peak?'Peak ground depth':'Ground depth · Hour '+h}</p>
 <table><thead><tr><th>Before</th><th>After</th></tr></thead><tbody><tr><td>${cell(base)}</td><td>${cell(plan)}</td></tr>
 ${peak?'':`<tr><td>${link(base)}</td><td>${link(plan)}</td></tr>`}</tbody></table>
 <p>First exposure · total duration<br>6 in over entry · 5 min steps</p>
 <table><tbody><tr><td>${exposureTime(base,i)}</td><td>${exposureTime(plan,i)}</td></tr></tbody></table>
 <p>${peak?'Local peaks can occur at different hours.':'Road status uses the nearest modeled link.'}</p>`
}
function roadVolume(near){
 if(near.distance>28||near.b)return ''
 const match=scene.trafficReading(near.link)
 if(!match)return ''
 const {station,aadt,year}=match
 const note=year===2023?' · '+station.type.toLowerCase():''
 return `<p class="traffic-count">GDOT · ${year}${note}<br><b>${f(aadt)} vehicles/day</b><br>Annual average at ${escape(station.id)}</p>`
}
function readout(){
 const {x,z,near}=inspect,i=grid.cell(x,z),r=current(),a=r.frames[mode===1?r.peaktime[i]:Math.floor(clock)]
 $('readout').hidden=false
 $('readout').innerHTML=`<button data-act="dismiss" aria-label="Close location" class="close">${ic('x')}</button>${grid.wet[i]?'<h3>Water body</h3><p>Depth estimates cover land only.</p>':`<h3>${escape(near.n)}</h3><small>Nearest road · ${Math.round(near.distance)} m away</small>
 ${comparing?pairedReadout(i,near):`<p>${mode===1?'Depth at local peak':'Hourly ground depth'} <b>${feet(a.depth[i])}</b><br>Peak <b>${feet(r.peak[i])}</b> ${r.peak[i]>.002?'at hour '+r.peaktime[i]:''}<br>Baseline peak <b>${feet(base.peak[i])}</b></p><p>First exposure · total duration<br><b>${exposureTime(r,i)}</b><br>6 in over entry · 5 min steps</p><p>Road link at hour ${mode===1?r.peaktime[i]:Math.floor(clock)} · ${near.b?'Unassessed bridge':a.blocked[near.link]?'Cut in this scenario':'Below scenario cutoff'}</p>${roadVolume(near)}`}${wide('inspectZoom','target','Focus here')}<div class="set">${wide('watchHere','users','Study this block')}</div>`}`
}
function saveJSON(data,name){
 const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
 a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
}
function results(run){
 return {exposed:run.exposed,maxLinksCut:run.closed,maxIsolated:run.isolated,hourly:run.frames.map(({exposed,closed,isolated,tide},hour)=>({hour,exposed,closed,isolated,stageM:tide}))}
}
function save(){
 if(busy)return tip('Wait for the simulation to finish before saving.')
 saveJSON({schema:'tideway-plan/1',settings:state,actions,creditsRemaining:budget(),baseline:results(base),plan:results(plan),effects:comparison(grid,base,plan),site,anchor:{name:anchor.name,x:anchor.x,z:anchor.z},observations:storeNote(),fiveMinuteExposed:plan.fineExposed,waterBalanceM3:plan.volume,failure:stress?{shock,...stress}:undefined,note:'Experimental simulation for discussion only. No operational decisions.'},'Tideway-'+state.preset+'.json')
}
function validWeather(w){
 return w&&w.schema==='savannah-weather/v1'&&typeof w.model==='string'&&w.model.length<=90&&typeof w.initUtc==='string'&&Number.isFinite(Date.parse(w.initUtc))&&Array.isArray(w.rainMm)&&w.rainMm.length===24&&w.rainMm.every(r=>Number.isFinite(r)&&r>=0&&r<1000)
}
function validPlan(obj){
 const s=obj.settings,l=obj.actions
 return s&&!Object.hasOwn(s,'incidents')&&typeof s.preset==='string'&&Object.hasOwn(names,s.preset)&&(s.preset!=='debby'||[-1,0,1,2,3].includes(s.member))&&Array.isArray(l)&&l.every(a=>a&&typeof a.type==='string'&&Object.hasOwn(tools,a.type)&&[a.x,a.z,a.angle].every(Number.isFinite)&&validPoint(a))&&sum(l.map(a=>tools[a.type].cost))<=12&&
 ['upkeep','rain','surge','phase','slr'].every((k,i)=>Number.isFinite(s[k])&&s[k]>=(i===3?-6:0)&&s[k]<=[100,200,5,6,1.5][i])&&typeof s.power==='boolean'&&
 (stormFor(s.preset)?['observed','tide'].includes(s.waterSource):s.preset.startsWith('freq')?(['inches','low','high'].includes(s.bound)&&['center','mini','m0','m1','m2','m3','file'].includes(s.shape)&&(s.shape==='file'?validWeather(s.imported)&&sum(s.imported.rainMm)>0:!s.imported)):['debby','import'].includes(s.preset)?validWeather(s.imported):!s.imported)
}
function restoreFocus(data){
 observations=Array.isArray(data.observations)?data.observations.filter(a=>validPoint(a)&&typeof a.note==='string'&&typeof a.name==='string').slice(0,50):[]
 anchor=validPoint(data.anchor)&&typeof data.anchor.name==='string'?data.anchor:community.anchors[0]
 note=observations.find(a=>a.x===anchor.x&&a.z===anchor.z)?.note||''
}
$('upload').onchange=async e=>{
 try{
  const file=e.target.files[0];if(!file)return
  if(file.size>500000)throw Error()
  const data=JSON.parse(await file.text())
  if(data.schema==='tideway-plan/1'&&validPlan(data)){
    if((data.site||'savannah')!==site)return tip('This plan belongs to the other map. Switch study area first.',4600)
    restoreFocus(data)
    if(data.drill){drillHour=clamp(Math.round(Number(data.drill.hour)||0),0,20);shuttles=clamp(Math.round(Number(data.drill.buses)||0),0,4)}
    compareView(false);selected=null;state=data.settings;state.site=site;state.boundary=state.preset==='debby'?pulaski.observedM:null
    if(stormFor(state.preset))state=archivedWeather(stormFor(state.preset),site,state)
    if(state.preset==='import'||state.shape==='file')custom=state.imported
    if(state.preset==='debby'){
      const i=state.member
      state.imported=i<0?debby:{...debby,rainMm:debby.memberRain6hMm[i].flatMap(v=>Array(6).fill(v/6)),statistic:'member '+(i+1)}
    }
    actions=data.actions;undo=[];baseline=false;stopPlay();open('');markers();scene.projects(actions);compute(true)
  }else if(validWeather(data)){if(data.site&&data.site!==site)return tip('Switch study area before importing this forecast.');custom=data;prepare('import');tip('Rainfall loaded. Review the tide and run the scenario.')}
  else throw Error()
 }catch{tip('Choose a Tideway plan or a weather file with 24 hourly rain amounts in millimeters.',4500)}
 finally{e.target.value=''}
}
function flying(on){
 flyover=on
 const b=document.querySelector('[data-act=fly]')
 b.classList.toggle('on',on);b.setAttribute('aria-label',on?'Stop flyover':'Flyover');b.innerHTML=ic(on?'pause':'fly')+'<span>'+(on?'Stop flyover':'Flyover')+'</span>'
}
function actionCollapse(){$('numbers').hidden=true;document.querySelector('.headline em').innerHTML=ic('down')}
function focusBuildTarget(x,z,d,yaw,pitch){
 // On a phone, leave the target above the bottom sheet and below the tabs.
 const shift=mobile()?clamp(.5-($drawer.getBoundingClientRect().top+120)/(2*innerHeight),0,.22)*d:0
 const angle=yaw*Math.PI/180
 scene.fly([x+shift*Math.sin(angle),z+shift*Math.cos(angle),d,yaw,pitch])
}
// The goal uses the maximum simultaneous cuts, so look for a red segment
// at that hour. A street can include several independently tested links.
function findRoad(){
 const frame=plan.frames.find(f=>f.closed===plan.closed)
 const [cx,cz]=scene.getPose()
 let best=Infinity,spot=null
 grid.network.links.forEach(({p,n,b,cells},i)=>{
   if(b||!frame.blocked[i])return
   for(let j=1;j<p.length;j++){
     const [x0,z0]=p[j-1],[x1,z1]=p[j],x=(x0+x1)/2,z=(z0+z1)/2
     const cell=grid.cell(x,z)
     if(!validPoint({x,z})||grid.wet[cell])continue
     if(actions.some(a=>a.type==='road'&&Math.hypot(a.x-x,a.z-z)<35))continue
     // The whole link is painted red even if just one low spot floods.
     // Prefer a flooded section of a short link within reach of one project.
     const low=frame.depth[cell]-plan.lift[cell]>=grid.network.threshold
     const long=cells.length*grid.S>2*tools.road.r
     const score=Math.hypot(cx-x,cz-z)+(low?0:1000)+(long?500:0)+(n==='Unnamed road'?500:0)
     if(score<best){best=score;spot={x,z,name:n,d:490}}
   }
 })
 baseline=false;stopPlay();clock=frame.hour;setMode(2,false);markers()
 selected=spot
 open('build',true)
 if(spot)focusBuildTarget(spot.x,spot.z,spot.d,0,68)
 tip(`${spot?spot.name:'Access'} · ${f(frame.closed)} links cut at hour ${clock}. Try Raise road on a red line.`,4000)
}
function undoLast(){
 if(undo.length){actions=undo.pop();baseline=false;scene.projects(actions);markers();compute()}
}
function action(k,shortcut){
 if(practice?.active()){practice.action(k);return}
 if(starter?.active())return
 if(chronicle?.active()||game?.active()||years?.active()||forecast?.active())return
 if(k==='start'){
   if(pin){switchSite('start');return}
   if(!starter||!base||busy)return tip('Finishing the current storm…')
   endDrill();stopPlay();scene.stop();open('');tip('')
   const saved={divider,layer,comparing}
   setLayer('')
   $('divider').hidden=true
   starter.enter(()=>{
     setLayer(saved.layer)
     $('divider').hidden=!saved.comparing
     splitPosition(saved.divider)
     scene.projects(baseline?[]:actions);markers();redraw(true);player()
     $('world').focus({preventScroll:true})
   })
   return
 }
 if(k==='sceneTime'){
   open('graphics',panel==='graphics')
   $('sceneTime').focus()
   return
 }
 if(k==='guide'){openGuide();return}
 if(k==='contextGuide'){openGuide('place');return}
 if(k==='archive'||stormFor(k)){showLibrary(stormFor(k)?.id);return}
 if(k==='historyDebby'){prepare('debby');$drawer.scrollTop=0;return}
 if(k==='journal'||k==='history'){open(k);return}
 if(k==='missions'||k==='campaign'||k==='forecast'||k==='chronicle'){
   if(busy)return tip('Finishing the current storm…')
   if(!game||!base)return
   endDrill();stopPlay();scene.stop();open('');invalidateTest();tip('')
   if(comparing)compareView(false)
   inspect=null;$('readout').hidden=true;scene.area(null)
   if(k==='chronicle')chronicle.home(shortcut)
   else if(k==='forecast')forecast.home()
   else if(k==='campaign')years.home()
   else game.home()
   return
 }
 if(k==='findBlock'&&coaching?.spot&&!busy){
   const {x,z}=coaching.spot
   selected=null;baseline=false;stopPlay();setMode(1,false);markers();open('build',true)
   focusBuildTarget(x,z,535,20,55)
   tip('Peak exposure · Try a project on an orange or red block',2400);return
 }
 if(k==='findRoad'&&!busy&&plan.closed){findRoad();return}
 if(k.startsWith('freq-')){prepare(k.replace('-',''));return}
 if(k.startsWith('odds-')){
   if(k==='odds-roll')oddsSeed++;else oddsFactor=Number(k.slice(5))
   $('odds').innerHTML=oddsPanel(+draft.preset.slice(4),oddsFactor,oddsSeed)
   $('odds').querySelector('[data-act="'+k+'"]')?.focus({preventScroll:true})
   return
 }
 if(!scene||!base)return
  if(k==='audio'){hear().then(()=>{if(panel==='graphics'||panel==='help')open(panel,true)});return}
 if(k==='region'){switchSite();return}
 if(k==='visit'){visit();return}
 if(k==='stress'){runStress();return}
 if(k==='dispatch'){dispatch();return}
 if(k==='endDrill'){endDrill();open('drill');return}
 if(k==='watchHere'&&inspect){
   switchFocus({name:inspect.near.n+' · selected point',x:inspect.x,z:inspect.z})
   open('community');return
 }
 if(k.startsWith('layer-')){setLayer(k.slice(6));visit();open('community',true);return}
 if(k.startsWith('failure-')){shock=k.slice(8);invalidateTest();open('test',true);return}
 if(k.startsWith('catalog-')){buildPage=k.slice(8);activeTool='';scene.projects(actions);document.body.classList.remove('placing');open('build',true);return}
 if(['community','test','drill'].includes(k)){
   if(k==='community'&&!['test','drill','community'].includes(panel)){if(comparing)compareView(false)
     if(selected&&validPoint(selected)&&(selected.x!==anchor.x||selected.z!==anchor.z)){
       switchFocus(community.anchors.find(a=>a.x===selected.x&&a.z===selected.z)||{name:selected.name,x:selected.x,z:selected.z})
     }else visit()
     redraw(true)}
   open(k);return
 }

 if(k==='compare'||k==='showPair'){if(driving)endDrill();startCompare();return}
 if(k==='demo'){demo();return}
 if(k.startsWith('filter-')){filterPlaces(+k.slice(7));return}
 if(k.startsWith('place-')){locate(hits[+k.slice(6)]);return}
 if(k==='recenter'){locate(selected);return}
 if(k==='allMap'||k.startsWith('focusProject-')){
   local=k!=='allMap';open('')
   if(local){if(mode===2)setMode(0,false);targetProject(+k.split('-')[1])}
   redraw(true);return
 }
 if(['weather','build','places','details','help','graphics','scope'].includes(k)){open(k);return}
 if(k.startsWith('go-')){
   const [,x,z,h,d]=areas[+k.split('-')[1]]
   selected=null;open('');scene.focus(x,z,d);return
 }
 if(k.startsWith('tool-')){
   // Picking a tool during the short trip to a block must not stop halfway.
   if(flyover)scene.stop()
   const t=k.slice(5);activeTool=t===activeTool?'':t
   baseline=false;scene.projects(actions);markers();redraw(true)
   document.body.classList.toggle('placing',!!activeTool)
   open('build',true)
   if(!activeTool)scene.projects(actions)
   if(activeTool)tip(tools[t].desc,3200)
   return
 }
 if(k.startsWith('project-')){
   const index=+k.split('-')[1],a=actions[index]
   open('');inspect=null;$('readout').hidden=false
   $('readout').innerHTML=`<button data-act="dismiss" class="close" aria-label="Close">${ic('x')}</button><h3>${tools[a.type].name}</h3><p>${tools[a.type].desc}</p>${wide('remove-'+index,'undo','Remove project')}`
   return
 }
 if(k.startsWith('remove-')){$('readout').hidden=true;commit(actions.filter((_,i)=>i!==+k.split('-')[1]));return}
 switch(k){
  case 'close':open('');break
  case 'dismiss':inspect=null;$('readout').hidden=true;break
  case 'inspectZoom':scene.focus(inspect.x,inspect.z,380);break
  case 'run':state=draft;stopPlay();open('');compute(true);break
  case 'rotate':angle=(angle+30)%180;open('build',true);break
  case 'undo':undoLast();break
  case 'clear':commit([]);break
  case 'base':case 'plan':baseline=k==='base';if(baseline){activeTool='';document.body.classList.remove('placing');if(panel==='build')open('build',true)}scene.projects(baseline?[]:actions);markers();redraw(true);break
  case 'save':save();break
  case 'sample':saveJSON(debby,'Savannah-weather-sample.json');break
  case 'upload':$('upload').click();break
  case 'home':selected=null;scene.home();break
  case 'plus':scene.zoom(.78);break
  case 'minus':scene.zoom(1.28);break
  case 'north':scene.orbit(-scene.getPose()[3]);break
  case 'top':scene.top();break
  case 'expand':if(document.fullscreenElement)document.exitFullscreen();else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>tip('Full screen is unavailable in this preview.'));else tip('Full screen is unavailable here.');break
  case 'fly':open('');selected=null;if(mode!==0)setMode(0,false);flying(scene.tour());break
  case 'collapse':$('numbers').hidden=!$('numbers').hidden;document.querySelector('.headline em').innerHTML=ic($('numbers').hidden?'down':'up');break
  case 'speed':if(driving){speed=speed===.25?.5:.25;player();break}speed=speed===4?.5:speed*2;player();break
  case 'play':if(driving&&clock>=drillHour+3)clock=drillHour;if(mode===1){setMode(0,false);clock=0}if(clock>=24)clock=0;playing=!playing;player();redraw();break
  case 'resetTime':stopPlay();if(mode===1)setMode(0,false);clock=0;redraw();break
 }
}
document.onclick=e=>{
 const b=e.target.closest('button')
 if(!b)return
 if(b.dataset.view){if(driving)endDrill();setMode(+b.dataset.view);if(panel==='build')open('build',true);else open('')}
 if(b.dataset.act)action(b.dataset.act)
}
document.onkeydown=e=>{
 if($('howToPlay').open||$('fieldGuide').open||$('stormLibrary').open)return
 if(practice?.active()){practice.key(e);return}
 if(starter?.active()){starter.key(e);return}
 if(chronicle?.active()){chronicle.key(e);return}
 if(forecast?.active()){forecast.key(e);return}
 if(years?.active()){if(e.key==="Escape")years.escape();return}
 if(game?.active()){if(e.key==="Escape")game.escape();return}
 if(!scene||!base)return
 if(e.key==='Escape'){if(panel||!$('readout').hidden){open('');action('dismiss')}else if(flyover)scene.stop();else if(comparing)startCompare();else selected=null;return}
 if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return
 if(e.key==='/'){e.preventDefault();if(panel!=='places')open('places');$('query').focus();return}
 if(e.key.toLowerCase()==='c'&&!e.metaKey&&!e.ctrlKey){action('compare');return}
 if(e.code==='Space'&&!['BUTTON','A'].includes(e.target.tagName)){e.preventDefault();action('play')}
 if(e.key==='q')scene.orbit(-24)
 if(e.key==='e')scene.orbit(24)
 if(e.key==='+'||e.key==='=')scene.zoom(.82)
 if(e.key==='-')scene.zoom(1.2)
 if(e.key.startsWith('Arrow')){scene.stop();scene.pan(({ArrowLeft:60,ArrowRight:-60})[e.key]||0,({ArrowUp:60,ArrowDown:-60})[e.key]||0)}
}
// Fine pointer scrubbing through twilight, hour-sized keyboard steps.
$('scrub').onkeydown=e=>{
 const delta={ArrowRight:1,ArrowUp:1,ArrowLeft:-1,ArrowDown:-1}[e.key]
 if(!delta)return
 e.preventDefault()
 e.target.value=clock+delta*(e.shiftKey ? .25 : 1)
 e.target.dispatchEvent(new Event('input'))
}
$('scrub').oninput=e=>{const next=+e.target.value;stopPlay();clock=next;if(mode===1)setMode(0,false);else redraw()}
let measuredAt=0,frameCount=0
function tick(dt){
 const activeMode=starter?.active()?starter:chronicle?.active()?chronicle:forecast?.active()?forecast:years?.active()?years:game?.active()?game:null
 if(activeMode){const f=activeMode.tick(dt);if(f)ambience(dt,f);else if(sound)voices.update({rain:0,tide:0,flow:0,pump:0,thunder:false});return}
 if(panel==='graphics'){
   const now=performance.now()
   if(!measuredAt){measuredAt=now;frameCount=0}
   if(now-measuredAt>=900){
     const canvas=scene.renderer.domElement
     $('renderHealth').textContent=(scene.detail()?'Detailed':'Lightweight')+' · '+canvas.width+' × '+canvas.height+' · '+Math.round(frameCount*1000/(now-measuredAt))+' fps'
     measuredAt=now;frameCount=0
   }
   frameCount++
 }else measuredAt=0
 if(playing){clock=Math.min(driving?drillHour+3:24,clock+dt*speed*.9);if(clock===24)stopPlay();redraw()}
 scene.blend(mode===0?clock-Math.floor(clock):0)
 if(driving)updateDrill()
 ambience(dt)
}
async function boot(){
 const payload=window.payload
 manual=payload.handbook
 if(pin){
  Object.assign(payload,payload.pin)
  $('world').setAttribute('aria-label','Interactive 3D Pin Point flood simulation')
  document.querySelector('.brand [data-act=places] span').textContent='Search Pin Point'
  document.querySelector('.brand [data-act=places]').setAttribute('aria-label','Search Pin Point')
  $('credits').textContent='SAGIS · Chatham County BOA · USGS · USDA'
  document.title='Tideway • Pin Point'
 }
 try{
  if(sessionStorage.getItem('tideResume')===site){
    sessionStorage.removeItem('tideResume')
    const last=JSON.parse(sessionStorage.getItem('tide-'+site))
    if(last&&validPlan(last)){
      state=stormFor(last.settings.preset)?archivedWeather(stormFor(last.settings.preset),site,last.settings):last.settings
      actions=last.actions;clock=last.clock
      restoreFocus(last);if(state.preset==='import'||state.shape==='file')custom=state.imported
    }
  }
 }catch{}
 const images=await Promise.all(payload.imgs.map(async src=>{let img=new Image();img.src=src;await img.decode();return img}))
 geo=JSON.parse(strFromU8(inflateSync(Uint8Array.from(atob(payload.city),c=>c.charCodeAt(0)))))
 grid=lattice(geo);grid.pin=pin
 centers=geo.buildings.map(b=>centroid(b.p))
 index=searchIndex(pin?places:places.concat(community.anchors.filter(a=>!places.some(p=>p[0]===a.name)).map(a=>[a.name,'Landmark',a.x,a.z,600,a.name.includes('Harambee')?'harambe house citizens for environmental justice':''])),JSON.parse(strFromU8(inflateSync(Uint8Array.from(atob(payload.addresses),c=>c.charCodeAt(0))))),geo.roads)
 try{
   const url=URL.createObjectURL(new Blob([payload.worker],{type:'text/javascript'}))
   worker=new Worker(url);worker.onmessage=e=>receive(e.data)
   worker.onerror=()=>{worker.terminate();worker=null;if(starter?.active())starter.fallback();else if(chronicle?.active())chronicle.fallback();else if(forecast?.active())forecast.fallback();else if(years?.active())years.fallback();else if(game?.active())game.fallback();else compute(true)}
 }catch{}
 compute(true)
 delete window.payload
 scene=createScene($('world'),grid,geo,images,{click,tick,labels,endFlight:()=>flying(false),move:p=>{if(activeTool)scene.projects(actions,placement(p))}})
 document.querySelector('.commands [data-act=help]').insertAdjacentHTML('beforebegin',howToButton('sandbox','surface'))
 setupTutorials(payload.captions,held=>{scene.hold(held);voices.hold(held)})
 const shared={scene,grid,centers,site,ic,covers:payload.covers,changeMap:switchSite,moveSplit:splitPosition,
   leave:()=>{scene.projects(baseline?[]:actions);markers();redraw(true);player()},
   cue:notes=>voices.cue(notes),showRain:()=>showRain,audio:change=>change?hear():sound,
   send:data=>{if(!worker)return false;worker.postMessage(data);return true},
   saveJSON
 }
 if(!pin)practice=firstProject({scene,grid,ic,budget,undo:undoLast,
    access:hour=>{compareView(false);clock=hour;setMode(2,false);scene.area(null)},
    placeRoad:road=>{
      const project=placement(road,'road')
      if(!project||budget()<tools.road.cost)return false
      commit(actions.concat(project));return true
    },
    release:wasGarden=>{
      tip('')
      if(!wasGarden)actionCollapse()
      $('world').focus({preventScroll:true})
    }
 })
 if(!pin)starter=createStarter({...shared,launch:mode=>action(mode),
    // Only offer a handoff from an untouched Sandbox. Returning to a
    // workshop plan always brings back the original actions and clock.
    canBringPlan:()=>job===1&&!actions.length&&!undo.length&&!custom&&!observations.length&&!note&&state.preset===defaultSettings.preset,
    bringPlan:(lesson,original,garden,summary)=>{
      setLayer('');selected=null;inspect=null;$('readout').hidden=true
      state={...lesson.settings};clock=lesson.peak;divider=50;local=true
      actions=[{...lesson.project}];undo=[[]];baseline=false
      base=original;plan=garden
      targetProject(0,false);compareView(true);setMode(1,false)
      practice.start(summary)
      receive({id:++job,baseline:original,plan:garden})
    }
 })
 forecast=createForecast({...shared,escape,openGuide:()=>openGuide('forecast')})
 chronicle=createChronicle({...shared,openGuide,toFuture:()=>action('campaign')})
 years=createYears({...shared,startHere:()=>action('start'),historical:()=>action('chronicle')})
 game=createGame({...shared,
   savePlan:(m,list,opts,report)=>saveJSON({schema:'tideway-plan/1',site,settings:m.settings,actions:list,anchor:{x:m.x,z:m.z,name:m.place},mission:m.title,stars:report.stars,goals:report.goals,results:report.rows,drill:m.art==='transit'?opts:null},'Tideway-'+m.art+'.json')
 })
 scene.projects(actions);if(mobile())actionCollapse()
 setMode(0,false);player()
}
boot().catch(e=>{console.error(e);$('stage').textContent='Unable to initialize 3D. Use a WebGL 2 browser with hardware acceleration.'})
