import {howToButton} from './howto.js'
import {bundledPack,parsePack,selectMembers} from './forecastData.js'
import {startingCity,work,plans,initialPeriod,scenarios,bulletin,assessStorm,report} from './challenge.js'
import {sum} from './model.js'
import {yearRun,districts,additions,moments} from './years.js'
import {tripPosition} from './evacuation.js'
import {places} from './blocks.js'
import {face} from './communityView.js'
import {neighbor} from './neighbors.js'

const $=id=>document.getElementById(id)
const two=n=>String(n).padStart(2,'0')
const clock=h=>two(Math.floor(h))+':'+two(Math.floor(h*60)%60)
const span=values=>{
 const low=Math.min(...values),high=Math.max(...values)
 return low===high?String(low):low+'–'+high
}
const projects={
 park:['trees','Rain park only','Keep the current street and entrances.'],
 road:['route','Raise the road','Lift the street 2 ft. Water can flow below.'],
 homes:['home','Elevate entrances','Raise doorways 3 ft. Streets can still flood.']
}

export function createForecast({scene,grid,centers,site,ic,changeMap,send,leave,cue,audio,showRain,moveSplit,escape,openGuide}){
 const root=$('forecast'),s=startingCity(site),d=districts(grid,centers,site),block=d[0]
 const city=site==='pin'?'Pin Point':'Savannah',street=escape(block.road.n),resident=neighbor(s,0)
 const btn=(id,icon,label,kind='',extra='')=>`<button data-fc="${id}" class="${kind}" ${extra}>${icon?ic(icon):''}${label}</button>`
 const iconBtn=(id,icon,title,extra='')=>btn(id,icon,'','fcIcon',`aria-label="${title}" title="${title}" ${extra}`)
 let phase='',savedPose,pack=bundledPack(site),period=initialPeriod(site)
 let storms=[],rows=[],ticket=0,pending=null,choice='park',draw=null,mode=0,previous=-1
 let now=0,paused=false,split=false,hour=-1,streetFrames,ride,tracking=false,afterTrip=false
 let earned=new Set(),remaining=[]
 const chosen=()=>rows[draw][choice]
 const active=()=>!!phase
 const small=()=>innerWidth<=735&&innerHeight>520
 const locked=()=>rows.length!==storms.length
 const name=()=>projects[choice][1]
 function render(next,body){
   phase=next;root.dataset.phase=next;root.hidden=false
   root.dataset.storm=next==='watch'||next==='result'?storms[draw].letter:''
   const top=`<div class="fcTop">
     <div class="surface fcTitle">${btn('exit','left','<span>Sandbox</span>','','aria-label="Back to sandbox"')}<b>Forecast Challenge</b></div>
     <div class="surface fcControls">${howToButton('forecast')}${iconBtn('audio',audio()?'loud':'silent','Weather sounds','aria-pressed="'+audio()+'"')}
     ${iconBtn('center','target','Recenter camera')}${iconBtn('help','book','Field guide')}${iconBtn('close','x','Exit Forecast Challenge')}</div>
   </div>`
   root.innerHTML=top+body
   root.focus({preventScroll:true})
 }
 function camera(){
   const {x,z}=block.road
   const offset=phase==='watch'?0:small()?0:Math.min(.28,208/innerWidth)
   const dist=phase==='watch'?(ride?.open&&now<ride.end?295:430):small()?755:566
   scene.fly([x+offset*dist,z+(small()&&phase!=='watch'?.24:0)*dist,dist,10,phase==='watch'?46:52],.68)
 }
 function clear(){
   split=false;$('divider').hidden=true;scene.split(null);scene.setTrips([]);scene.drive(-1);scene.blend(0)
   tracking=false;ride=streetFrames=null;hour=-1;now=0;paused=false
 }
 function exit(){
   clear();pending=null;ticket++;rows=[];storms=[];draw=null;remaining=[]
   phase='';root.hidden=true;root.replaceChildren();root.removeAttribute('data-phase')
   document.body.classList.remove('inGame')
   scene.projects([]);scene.growth([]);scene.neighborhoods([]);scene.area(null)
   scene.fly(savedPose,.5);leave()
   $('forecastButton').focus({preventScroll:true})
 }
 function home(){
   savedPose=scene.getPose().slice()
   document.body.classList.add('inGame')
   start(pack,period)
 }
 function start(source,depth){
   const next=scenarios(source,depth)
   if(pack!==source||period!==depth)earned.clear()
   pack=source;period=depth;storms=next
   clear();pending=null;ticket++;rows=[];choice='park';draw=null;previous=-1;remaining=[]
   scene.neighborhoods(places(s,d));scene.growth(additions(d,s).map(a=>a.j))
   plan();nextJob()
 }
 function dryScene(){
   // Clear the last storm before each new plan, including replays.
   const depth0=new Float32Array(grid.N)
   const f={hour:0,rain:0,tide:0,depth:depth0,flow:new Uint8Array(grid.N*2).fill(128)}
   const calm={peak:depth0,deck:depth0,frames:[f,f]}
   scene.display(f,calm,0,false,calm,null,undefined,12)
 }
 function nextJob(){
   if(!locked())return
   pending={forecastJob:++ticket,actions:work(d,s,'park'),settings:storms[rows.length].settings}
   if(!send(pending))fallback()
 }
 function fallback(){
   const q=pending
   if(q)setTimeout(()=>{if(pending===q)receive({forecastJob:q.forecastJob,simulated:yearRun(grid,q)})},30)
 }
 function receive({forecastJob,simulated}){
   if(!pending||forecastJob!==ticket)return
   pending=null
   rows.push(assessStorm(grid,d,s,simulated))
   updatePlan()
   nextJob()
 }
 const sourceLabel=()=>pack.model+(pack.sourceStepHours===6?' · Debby':' · imported')
 const tag=()=>period?period+'-year rain + 4%':'Original amounts'
 const area=()=>`<div class="fcKicker">${ic('pin')} ${block.name} · ${city} · 2035</div>`
 function rainChart(focus){
   const peak=Math.max(.1,...storms.flatMap(t=>t.mm))
   return `<div class="fcGraph">
    ${storms.map(({letter,mm,total},i)=>{
      const selected=!focus||focus.includes(i)
      const bars=mm.map((v,j)=>`<rect x="${j*10}" y="${22-v/peak*21}" width="8.2" height="${v/peak*21}" rx="1.1" />`).join('')
      return `<div class="fcSeries${selected?'':' fcOut'}" aria-label="Storm ${letter}, ${total.toFixed(1)} millimeters${!selected?', outside update':''}">
       <b>${letter}</b><svg viewBox="0 0 240 22" preserveAspectRatio="none" aria-hidden="true">${bars}${focus?'<path d="M59 0V22" stroke="#fff" stroke-width="2"/>':''}</svg><span>${total.toFixed(1)} mm</span></div>`
    }).join('')}
    <div class="fcAxis"><span>00</span><span>06</span><span>12</span><span>18</span><span>24h</span></div></div>`
 }
 const marker=()=>`<svg class="fcLine" aria-hidden="true"><path id="fcBefore"/><path id="fcPath"/></svg><div id="fcMarker" hidden></div>`
 function plan(){
   clear()
   dryScene()
   const same=draw!==null
   render('plan',marker()+`<div class="surface fcWeatherCard">
    <div class="fcRow"><b>${storms.length} possible storms</b>${btn('weather','adjust','Weather','fcSoft')}</div>
    <small>${sourceLabel()} · ${tag()}</small>${rainChart()}
    <small>${period?'Same amount, different timing.':'Original amounts for each run.'} Counts are not odds.</small>
    </div>
    <article class="surface fcDock">${area()}
    <h1>One bus. Which plan?</h1>
    <div class="fcStory">${face(s,0)}<div><b>${resident.name} · Fictional neighbor</b><q>${site==='pin'?'Our rain park is holding water. Will the bus still get through?':'The school is closing. Eight riders need to leave early. Can we keep the street open?'}</q></div></div>
    <div class="fcRow fcPrompt"><strong>1 &nbsp; Choose one investment</strong><span>3 credits</span></div>
    <div class="fcPlans">${plans.map(k=>btn('plan-'+k,projects[k][0],`<span><b>${projects[k][1]}</b><small>${projects[k][2]}</small></span><em>${k==='park'?0:3}</em>`,'','aria-pressed="'+(choice===k)+'"')).join('')}</div>
    <div id="fcEstimate" role="status"></div>
    <div class="fcActions">${btn('lock','check',same?'Replay storm '+storms[draw].letter:'Lock plan','primary',locked()?'disabled':'')}
    ${btn('switch','map',site==='pin'?'Savannah':'Pin Point','fcSoft')}</div>
    <div class="fcBottom"><small class="fcObjective">${earned.size===4?'All badges earned':!earned.has(0)?'Goal · 8 urgent riders in every storm':!earned.has(1)?'Compare seats and timing':!earned.has(2)?'Goal · Restore street access':'Goal · Protect a doorway'}</small>${btn('weather','adjust','Weather · '+tag(),'fcEdit')}${btn('badges','trophy',earned.size+'/4 badges','fcEdit')}</div>
    <small class="fcMobileSource">${sourceLabel()} · ${storms.length} possible storms</small>
    <dialog id="fcSettings" aria-label="Challenge options" class="surface"></dialog></article>`)
   scene.projects(work(d,s,choice));camera();updatePlan()
 }
 function updatePlan(){
   if(phase!=='plan')return
   const estimate=$('fcEstimate'),n=storms.length
   root.querySelector('[data-fc=lock]').disabled=locked()
   if(locked()){
     estimate.innerHTML=`<span>Checking the bus routes · ${rows.length} of ${n}</span><progress max="${n}" value="${rows.length}"></progress>`
     return
   }
   const tests=rows.map(row=>row[choice])
   const dry=rows.every(row=>!row.park.cut&&!row.park.exposed)
   const coach=tests.filter(t=>t.rides[1].open).length
   estimate.innerHTML=`<div class="fcRow"><b>${span(tests.map(c=>c.exposed))} exposed</b><b>${span(tests.map(c=>c.cut))} h closed</b></div>
    <small>Buildings and street closures across ${n} storms</small>
    <p>${dry?'No exposed buildings or street closures here with the park alone. Try a bigger storm under Weather.':`The 11:00 coach gets through in ${coach} of ${n}. `+(choice==='park'?'Preview an upgrade before you decide.':choice==='homes'?'Higher doorways do not change the bus route.':'The water still reaches the same buildings.')}</p>`
 }
 function chooseWeather(){
   const dlg=$('fcSettings')
   const dry=selectMembers(pack).some(m=>!sum(m.rainMm))
   dlg.innerHTML=`<div class="fcRow"><h2>Weather</h2>${iconBtn('dismiss','x','Close settings')}</div>
   <p>${sourceLabel()}<br>${pack.initUtc.slice(0,16).replace('T',' ')} UTC · ${pack.sourceStepHours} h rain · ${pack.gridDegrees}° grid</p>
   ${rainChart()}<small>Testing ${storms.length} of ${pack.members.length} whole patterns. ${storms.map(t=>t.letter+' = member '+t.id).join(' · ')}. ${pack.sourceStepHours===6?'Six-hour rain is spread evenly over each hour.':''}</small>
   <label for="fcPeriod">Rainfall over 24 hours</label>
   <select id="fcPeriod">${[0,5,10,25,50,100].map(v=>`<option value="${v}" ${period===v?'selected':''} ${v&&dry?'disabled':''}>${v?v+'-year rainfall + 4%':'Original amounts'}</option>`).join('')}</select>
   <p>${dry?'A dry member cannot be scaled. Use original amounts.':'Design storms use the timing of each run with local NOAA Atlas 14 totals increased 4%.'} The game adds 0.12 m to sea level with no storm surge. Times are game hours.</p>
   <div class="fcActions">${btn('apply','check','Use weather','primary')}${btn('import','upload','Import WeatherNext 3','fcSoft')}</div>
   <input type="file" id="fcFile" hidden accept=".json,application/json">
   <p id="fcMessage" role="status"></p>
   <small>Choose a ${city} ensemble JSON from weather/ensemble.py. Files stay on this device. Changing weather starts a new badge set.</small>
   ${pack.sourceStepHours===1?btn('default','replay','Restore bundled Debby storms','fcEdit'):''}
   <details><summary>About this simulation</summary><small>${escape(pack.attribution||'WeatherNext 2 Mini · ERA5 initialization')} The rain gauge is a game clue. The riders are fictional. Follow local officials for emergency instructions.</small></details>`
   dlg.showModal()
 }
 async function importWeather(input){
   const file=input.files[0],message=$('fcMessage')
   if(!file)return
   input.value=''
   try{
     if(file.size>512*1024)throw Error('Choose a single ensemble JSON under 512 KB.')
     const source=parsePack(JSON.parse(await file.text()),site)
     if(!input.isConnected||!input.closest('dialog').open)return
     start(source,0)
   }catch(err){message.textContent=err instanceof SyntaxError?'This file is not valid JSON. Choose an ensemble export.':err.message}
 }

 function dispatch(){
   if(locked())return
   if(draw===null){
     if(!remaining.length)remaining=storms.map((_,i)=>i)
     if(remaining.length===1&&remaining[0]===previous)remaining=storms.map((_,i)=>i)
     const pool=remaining.filter(i=>i!==previous)
     draw=pool[Math.floor(Math.random()*pool.length)]
     remaining.splice(remaining.indexOf(draw),1);previous=draw
   }
   const candidates=bulletin(storms,draw)
   const range=span(candidates.map(i=>storms[i].dawn.toFixed(1)))
   const list=candidates.map(i=>storms[i].letter).join(' / ')
   const bus=mode=>{
     const rides=candidates.map(i=>rows[i][choice].rides[mode]),n=rides.filter(r=>r.open).length
     return btn('bus-'+mode,'bus',`<span><b>${mode?'11:00 coach':'08:00 shuttle'}</b>
       <small>${mode?'20 seats · misses urgent riders':'12 seats · 8 urgent riders first'}</small></span>
       <em class="${n===rides.length?'':'fcRisk'}">${n}/${rides.length}<small>routes open</small></em>`,'fcBus')
   }
   render('dispatch',marker()+`<article class="surface fcDock">
    <div class="fcKicker">${ic('rain')} 06:00 · Rain gauge update</div>
    <h1>When do you leave?</h1>
    <p>${block.name} · ${name()} locked in</p>
    <div class="fcBrief"><div class="fcRow"><strong>Still in play</strong><b>${list}</b></div>
    ${rainChart(candidates)}
    <small>${range} mm before the white line at 06:00. ${candidates.length===storms.length?'The gauge still fits every pattern.':'Highlighted storms best match the simulated gauge.'}</small></div>
    <div class="fcStory">${face(s,0,1,true)}<div><b>${resident.name} · Fictional neighbor</b><q>Eight people need the early ride. If we wait, will the bigger bus make it through?</q></div></div>
    <div class="fcPrompt"><strong>2 &nbsp; Send one bus</strong></div>
    ${bus(0)}${bus(1)}
    <small>Counts show how often a route stays open for the trip in the highlighted storms. These are game scenarios, not odds.</small>
    </article>`)
   // Only the elapsed six hours can influence the dawn view.
   const r=chosen().run
   scene.display(r.frames[6],r,0,showRain(),{peak:rows[draw].park.run.frames[6].depth},null)
   $('fcPath').classList.toggle('fcClosed',!!r.frames[6].blocked[block.road.link])
   camera();cue([349,523])
 }
 function lineFor(path,project){
   let visible=false
   return path.map(([x,z])=>{
     const p=project(x,z,4)
     const code=p.visible?(visible?'L':'M')+p.x.toFixed(1)+' '+p.y.toFixed(1):''
     visible=p.visible
     return code
   }).join(' ')
 }
 function label(project){
   const pin=$('fcMarker')
   if(!pin)return
   const trip=tripPosition(ride,now)
   const {x,z}=trip||block.road
   const point=project(x,z,9)
   pin.hidden=!point.visible||split
   const title=trip?ride.served+' aboard':street
   if(pin.textContent!==title)pin.textContent=title
   if(!pin.hidden)pin.style.transform=`translate3d(${point.x}px,${point.y}px,0) translate(-50%,-124%)`
   const path=$('fcPath')
   path.classList.toggle('fcRiding',!!trip&&!split)
   const route=trip?ride.trips[0].path:grid.network.links[block.road.link].p
   const line=lineFor(split?grid.network.links[block.road.link].p:route,project)
   if(path.getAttribute('d')!==line)path.setAttribute('d',line)
   const before=$('fcBefore')
   if(split){
     const x=$('divider').style.left
     before.setAttribute('d',line)
     before.style.clipPath=`inset(0 calc(100% - ${x}) 0 0)`
     path.style.clipPath=`inset(0 0 0 ${x})`
   }else if(before.hasAttribute('d')){
     before.removeAttribute('d');path.style.clipPath=''
   }
 }
 function refresh(force=false){
   const h=Math.floor(now),r=chosen().run,base=rows[draw].park.run,frame=r.frames[h]
   scene.blend(now-h);scene.drive(now)
   $('fcTime').textContent=clock(now)
   $('fcRange').value=now
   $('fcRange').setAttribute('aria-valuetext',clock(now))
   if(force||h!==hour){
     hour=h
     scene.display(frame,r,0,showRain(),base,split?base.frames[h]:null)
     const {a,b}=streetFrames[h]
     const status=o=>o.cut?'closed':'open'
     $('fcBefore').classList.toggle('fcClosed',a.cut)
     $('fcPath').classList.toggle('fcClosed',b.cut)
     $('fcMarker').classList.toggle('fcClosed',b.cut)
     $('fcRoad').textContent=street+' · '+status(b)
     $('fcRoad').classList.toggle('fcRisk',b.cut)
     $('fcLive').textContent=split?'Park only · '+status(a)+' · '+a.wet+' exposed   /   Upgrade · '+status(b)+' · '+b.wet+' exposed':
       b.wet+' exposed now · '+sum(storms[draw].mm.slice(0,h)).toFixed(0)+' mm so far'
     const trip=h<ride.start?ride.label+' due at '+two(ride.start)+':00':!ride.open?'Trip blocked · '+escape(ride.reason):
       h<ride.end?ride.served+' aboard · '+ride.urgentServed+' urgent':ride.served+' reached the map edge · '+ride.urgentServed+' urgent'
     $('fcRide').innerHTML=trip
   }
   return frame
 }
 function watch(m){
   clear();mode=m;ride=chosen().rides[mode]
   const t=storms[draw]
   render('watch',marker()+`<div class="surface fcStatus" aria-live="polite">
    <div class="fcKicker">${ic('rain')} Storm ${t.letter} · ${block.name} · ${name()}</div>
    <h2 id="fcRide"></h2><b id="fcRoad"></b><small id="fcLive"></small>
    <div id="fcDifference" hidden>${btn('peak','target','See biggest change','fcEdit')}</div>
    </div>
    <div class="surface fcTransport">
     ${iconBtn('pause','pause','Pause storm')}<b id="fcTime"></b>
     <input id="fcRange" aria-label="Challenge storm hour" type="range" min="0" max="24" step=".01">
     ${btn('trip','bus','<span>Departure</span>','fcSoft','aria-label="Jump to departure"')}
     ${choice!=='park'?btn('compare','compare','<span>Compare</span>','fcSoft','aria-label="Compare with park only" aria-pressed="false"'):''}
     ${btn('result','right','Results','primary')}
    </div>`)
   scene.setTrips(ride.trips)
   streetFrames=moments(grid,d,rows[draw].park.run,chosen().run)[0].frames
   tracking=true;afterTrip=false;now=6
   scene.projects(work(d,s,choice));camera();refresh(true)
   cue([392,494,587])
 }
 function pause(value){
   paused=value
   const button=root.querySelector('[data-fc=pause]')
   button.innerHTML=ic(paused?'play':'pause')
   const label=paused?'Play storm':'Pause storm'
   button.title=label;button.setAttribute('aria-label',label)
 }
 function tick(dt){
   if(phase==='dispatch')return chosen().run.frames[6]
   if(phase!=='watch')return
   if(paused||$('fieldGuide').open)return chosen().run.frames[hour]
   const trip=tripPosition(ride,now)
   const step=trip ? .20 : now<ride.start ? 1.6 : !ride.open&&now<ride.end ? .50 : 2.7
   const next=now+dt*step
   now=now<ride.start&&next>=ride.start?ride.start:Math.min(24,next)
   if(trip&&tracking)scene.followBus(trip.x,trip.z,dt)
   if(!afterTrip&&now>=ride.end){
     afterTrip=true
     if(tracking)camera()
     cue(ride.open?[523,659]:[277,220])
   }
   if(now>=24){results();return}
   return refresh()
 }
 function medalRow(badges){
   return `<div class="fcMedals">${badges.map(([icon,label,won,hint],i)=>`<span class="${won?'fcWon':earned.has(i)?'fcPast':''}" title="${hint}">${ic(icon)} ${label}${won?' ✓':''}</span>`).join('')}</div>`
 }
 function results(){
   const selected=chosen(),base=rows[draw].park,other=selected.rides[1-mode]
   const actual=selected.rides[mode],outcome=report(rows,choice,mode),t=storms[draw]
   outcome.badges.forEach((b,i)=>{if(b[2])earned.add(i)})
   const waiting=selected.need-actual.served
   const verdict=actual.open?`${actual.served} aboard, ${waiting} still waiting`:'The bus couldn’t get through'
   let why=actual.open?mode?'The coach reached the map edge, but it left too late for all eight urgent pickups. Try the earlier shuttle.':'The shuttle took all eight urgent riders and four others. Who would still need a later ride?':
     escape(actual.reason)+'. All '+waiting+' requests went unmet. The route needs to stay open through arrival.'
   if(!actual.open&&other.open)why+=' The other bus had a route.'
   const gain=base.cut-selected.cut,spared=base.exposed-selected.exposed
   const impact=choice==='park'?'Try raising the road or the entrances in this same storm.':
    choice==='homes'?(spared?spared+' fewer buildings exposed. The street still floods on the same schedule.':'The raised doorways didn’t change exposure here. Check the other storms.'):
    gain?gain+' fewer hours closed on '+street+'. Building exposure is unchanged.':'The upgrade gained no street hours here. Check where else the route can flood.'
   const table=rows.map((row,i)=>{
     const c=row[choice],r=c.rides[mode],l=storms[i].letter
     return `<tr class="${draw===i?'fcHit':''}"><th>${btn('view-'+i,'play',l,'','aria-label="Watch storm '+l+'"')}</th>
       <td>${c.exposed}</td><td>${c.cut} h</td><td class="${r.open?'':'fcRisk'}">${r.open?r.served:'Blocked'}</td><td class="${r.urgentServed<c.urgent?'fcRisk':''}">${r.urgentServed}/${c.urgent}</td></tr>`
   }).join('')
   const peak=streetFrames.reduce((a,b)=>b.impact>a.impact?b:a,streetFrames[14]).h
   clear()
   render('result',marker()+`<article class="surface fcDock fcResult">
    <div class="fcKicker">${ic('rain')} Storm ${t.letter} · ${name()} · ${two(actual.start)}:00</div>
    <h1>${verdict}</h1>
    <p>${why}</p>
    <div class="fcStory">${face(s,0,1,!actual.open)}<div><b>${block.name} · ${selected.exposed} exposed · ${selected.cut} h closed</b><small>${impact}</small></div></div>
    <div class="fcRow fcPrompt"><strong>Route open in ${outcome.open} of ${rows.length} storms</strong>${btn('badges','trophy',earned.size+'/4','fcEdit')}</div>
    <table><thead><tr><th>Play</th><th>Exposed</th><th>Closed</th><th>Riders</th><th>Urgent</th></tr></thead>
    <tbody>${table}</tbody></table>
    <small>${actual.label} · ${street} · Each row is a separate simulated day.</small>
    ${medalRow(outcome.badges)}
    <div class="fcActions">${btn('other','bus','Try '+two(other.start)+':00 '+other.label.toLowerCase(),'primary')}${btn('retry','undo','Change plan','fcSoft')}</div>
    <div class="fcBottom">${btn('replay','replay','Replay '+t.letter,'fcEdit')}${btn('new','rain','Draw new storm','fcEdit')}</div>
    <dialog id="fcSettings" aria-label="Challenge badges" class="surface"></dialog></article>`)
   scene.display(selected.run.frames[peak],selected.run,0,showRain(),base.run,null)
   $('fcPath').classList.toggle('fcClosed',!!selected.run.frames[peak].blocked[block.road.link])
   camera();cue([392,494,587,784].slice(0,2+outcome.badges.filter(b=>b[2]).length))
 }
 function badges(){
   const dlg=$('fcSettings')
   const items=report(rows,choice,mode).badges
   dlg.innerHTML=`<div class="fcRow"><h2>${earned.size} of 4 badges</h2>${iconBtn('dismiss','x','Close badges')}</div>
   <p>Badges record what you explored across all weather patterns, including storms you didn’t draw. Compare the urgent requests on each trip.</p>
   ${items.map(([icon,name,,hint],i)=>`<div class="fcStory">${ic(icon)}<div><b>${name}${earned.has(i)?' · earned':''}</b><small>${hint}</small></div></div>`).join('')}
   <small>Some storms leave all buildings dry or close every route. Change weather to start a new collection. Badges last until you change weather or reload.</small>`
   dlg.showModal()
 }
 root.addEventListener('click',e=>{
   const b=e.target.closest('[data-fc]')
   if(!b||b.disabled)return
   const [action,n]=b.dataset.fc.split('-')
   if(action==='exit'||action==='close')return exit()
   if(action==='center')return camera()
   if(action==='help')return openGuide()
   if(action==='audio')return audio(true).then(()=>{b.innerHTML=ic(audio()?'loud':'silent');b.setAttribute('aria-pressed',audio())})
   if(action==='badges')return badges()
   if(action==='dismiss')return $('fcSettings').close()
   if(phase==='plan'){
     if(action==='switch'){exit();changeMap('forecast');return}
     if(action==='weather')return chooseWeather()
     if(action==='import')return $('fcFile').click()
     if(action==='apply'){
       const next=+$('fcPeriod').value
       if(next===period)return $('fcSettings').close()
       return start(pack,next)
     }
     if(action==='default')return start(bundledPack(site),initialPeriod(site))
     if(action==='plan'){
       choice=n
       root.querySelectorAll('.fcPlans button').forEach(el=>el.setAttribute('aria-pressed',el===b))
       scene.projects(work(d,s,choice));updatePlan();cue([440,554])
     }
     if(action==='lock')dispatch()
   }else if(phase==='dispatch'&&action==='bus')watch(+n)
   else if(phase==='watch'){
     if(action==='result')results()
     if(action==='pause'){if(now>=24)now=0;pause(!paused)}
     if(action==='trip'){now=ride.start;tracking=true;afterTrip=false;pause(false);camera();refresh(true)}
     if(action==='peak'){
       const peak=streetFrames.reduce((a,b)=>b.impact>a.impact?b:a,streetFrames[14])
       now=peak.h;tracking=false;pause(true);camera();refresh(true)
     }
     if(action==='compare'){
       split=!split;$('divider').hidden=!split
       if(split)moveSplit(50);else scene.split(null)
       const change=streetFrames.some(m=>m.saved||m.a.cut!==m.b.cut)
       $('fcDifference').hidden=!split||!change
       b.setAttribute('aria-pressed',split);refresh(true)
     }
   }else if(phase==='result'){
     if(action==='replay')watch(mode)
     if(action==='other')watch(1-mode)
     if(action==='view'){draw=+n;watch(mode)}
     if(action==='retry')plan()
     if(action==='new'){previous=draw;draw=null;plan()}
   }
 })
 root.addEventListener('change',e=>{if(e.target.id==='fcFile')importWeather(e.target)})
 root.addEventListener('input',e=>{
   if(e.target.id!=='fcRange')return
   pause(true);now=+e.target.value;tracking=false;refresh(true)
 })
 function key(e){
   if($('fcSettings')?.open||e.defaultPrevented)return
   if(e.key==='Escape')exit()
   if(phase==='watch'&&e.code==='Space'&&!e.target.closest('button,input')){
     e.preventDefault();pause(!paused)
   }
 }
 return {home,active,receive,fallback,key,label,tick,split:()=>split}
}
