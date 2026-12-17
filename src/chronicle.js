import {powerReplay} from './powerReplay.js'
import {howToButton} from './howto.js'
import {sum} from './model.js'
import {districts,yearRun} from './years.js'
import {neighbor} from './neighbors.js'
import {face} from './communityView.js'
import {tripPosition} from './evacuation.js'
import {localHour} from './daylight.js'
import {archivedWeather,timestamp,localClock} from './storms.js'
import {incidents,dispatch} from './incidents.js'
import {works,series,sequences,current,assets,cash,dateOf,total,extra,begin,buy,installations,lots,interval,measure,rebuild,results,advance,snapshot,restore,relief} from './chronology.js'

const $=id=>document.getElementById(id)
const art=(s,i,concerned=false)=>face(s,i,Math.floor((Number(current(s)?.year||2025)-2014)/5),concerned)
const region=site=>site==='pin'?'Pin Point':'Savannah'
const delta=(n,unit)=>n===0?'No change in '+unit:Math.abs(n)+(n>0?' fewer ':' more ')+unit
const titles={pair:'52 days apart',all:'Eleven years on the coast'}
const delay=hours=>Math.floor(hours/24)+' days'+(hours%24?' and '+hours%24+' hours':'')
const day=n=>n===1?'1 day':n+' days'
const displayDate=(r,h)=>new Date(Date.parse(r.initUtc)+h*3600000).toLocaleDateString('en-US',{timeZone:'America/New_York',month:'short',day:'numeric',year:'numeric'})
const paper=(url,label)=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${label} ↗</a>`
const bridge='https://www.wtoc.com/2024/09/26/residents-prepare-fur-hurricane-helene-while-still-recovering-tropical-storm-debby/?outputType=amp'
const county='https://cms.chathamcountyga.gov/api/assets/public-information/802e8c64-c588-4fa5-ac56-38068b4ed595?download=0#page=1'
const pruning='https://www.cearhub.org/projects/pin-point-resilience-projects'
const memories={
   june:'The heaviest rain comes late today. I’d like to get people home before the last roads close.',
   matthew:'A tree could turn a dry street into a dead end. Which stop should we protect?',
   irma:'It’s the water coming in from the coast that worries me. Can we keep the road passable?',
   dorian:'It barely rained at the airport. Let’s check for tree damage before we call it a quiet day.',
   nicole:'I’m thinking about the route off the island. What if high tide arrives first?',
   idalia:'I’m looking for a place to charge equipment. Is the pickup stop on backup power?',
   helene:'Some neighbors are back home after Debby. Which stops will still need the extra help?',
   november:'We just got through Helene. Could we take a look at the drains this time?',
   may:'A garden has a limit. Can we give the water somewhere else to go?',
   august:'It looks dry here, but we heard about flooding across town. Where else should we measure rain?',
   october:'One last bus. Is it better to leave early or wait for more seats?'
 }
const voices=[
 'I want the kids to get home before the street floods. Can we plant a garden along their walk?',
 'I fix bikes here. If a tree falls at our stop, how will we get to the next ride?',
 'My ferry shift ends late. Is there room for everyone on that last coach?',
 'We bring food to the church. What happens if a tree cuts off the pickup road?',
 'I can keep the stop lit with a microgrid. It could help a pump here too.',
 'I’m recording the sounds of the marsh. If the power goes, can everyone still board?'
]
function line(s,i){
 const n=s.days[i]
 if(n)return `We’re still fixing up after ${series(s)[s.history.length-1].name}. We have ${extra(n)} extra pickup request${extra(n)===1?'':'s'} this time.`
 if(s.parks[i]&&s.history.at(-1)?.orders.some(a=>a.i===i&&a.type==='garden'))return 'The garden reopened as a rain park. Now we have more room for water and a place to meet.'
 if(i===0&&s.history.length&&s.history.at(-1).remaining[i]===0&&s.history.at(-1).after[i].wet)return 'The crew finished the repairs on our block. Can we keep the road open this time?'
 if(i===1&&memories[current(s).id])return memories[current(s).id]
 return voices[i+(s.site==='pin'?3:0)]
}

export function createChronicle({scene,grid,centers,site,ic,covers,send,changeMap,leave,cue,audio,showRain,saveJSON,openGuide,toFuture}){
 const root=$('chronicle'),d=districts(grid,centers,site),city=region(site)
 const btn=(id,icon,label,css='',attr='')=>`<button type="button" data-past="${id}" class="${css}" ${attr}>${icon?ic(icon):''}${label}</button>`
 const icon=(id,key,name)=>btn(id,key,'','',`aria-label="${name}" title="${name}"`)
 const pressed=on=>'aria-pressed="'+!!on+'"'
 const value=(n,label)=>`<span><strong>${n}</strong>${label}</span>`
 const active=()=>!!phase,pausedClass=()=>paused?'play':'pause'
 const saved={},key=kind=>'tideway-past-1-'+site+'-'+kind
 let phase='',s,r,focus=0,originalPose,local=true,pending=null,ticket=0
 let demo,nightView=false
 let baseline,initial,trial,plain,built,call,ride,report,crew,preview,now,paused,tracking,frame=-1,aid=-1,elapsed=0,rolling=false,workDate=-1,recoveryLots
 const dry=new Float32Array(grid.N)
 const calm={frames:[0,1].map(hour=>({hour,depth:dry,flow:new Uint8Array(2*grid.N).fill(128),tide:0,rain:0})),deck:dry,peak:dry}
 const cache=kind=>{try{return restore(JSON.parse(localStorage.getItem(key(kind))),site,kind)}catch{local=false;return null}}
 for(const k of Object.keys(sequences))saved[k]=cache(k)
 function persist(){
   saved[s.kind]=s
   try{localStorage.setItem(key(s.kind),JSON.stringify(snapshot(s)));local=true}catch{local=false}
 }
 const sub=()=>`<div class="hcTop">
   ${btn('home','left','<span>Historical campaign</span>','surface','aria-label="Historical campaign menu"')}
   <b class="surface">${city} · ${Math.min(s.history.length+1,series(s).length)}/${series(s).length}</b>
   <div class="surface">${howToButton('walkthrough')}${icon('sound',audio()?'loud':'silent','Weather sounds')}${icon('help','book','Field guide')}${icon('save','save','Save plan and completed rounds')}${icon('exit','x','Back to sandbox')}</div>
 </div>`
 function show(next,body){
   phase=next;root.dataset.phase=phase;root.hidden=false
   root.innerHTML=(phase==='menu'||phase==='loading'&&!s?'':sub())+body
   root.focus({preventScroll:true})
 }
 function reset(){
   demo=null;nightView=false
   pending=null;ticket++;frame=-1;rolling=false
   baseline=initial=plain=trial=built=call=ride=report=null
   scene.setTrips([]);scene.drive(-1);scene.split(null);scene.area(null);scene.growth([]);scene.projects([]);scene.neighborhoods([]);scene.incidents()
   scene.stop();scene.blend(0);$('divider').hidden=true
 }
 function exit(){
   reset();root.hidden=true;root.replaceChildren();phase=''
   document.body.classList.remove('inGame')
   if(originalPose)scene.fly(originalPose,.6)
   originalPose=null;leave()
 }
 function home(shortcut){
   originalPose??=scene.getPose().slice()
   reset();document.body.classList.add('inGame')
   if(shortcut==='power'){demonstrate();return}
   if(Object.hasOwn(sequences,shortcut)){start(shortcut);return}
   show('menu',`<div class="hcShade"><article class="surface hcMenu">
     <div class="hcCover" style="background-image:linear-gradient(0deg,#0f202a 3%,#0d17251a 100%),url(${covers[site==='pin'?3:1]})">
      <div class="hcBar">${btn('exit','left','Sandbox')}${howToButton('walkthrough')}${btn('switch','map','Switch to '+region(site==='pin'?'savannah':'pin'))}</div>
      <div class="hcKicker">${city} · Historical campaign</div>
      <h1>Between storms</h1>
      <p>What happens when another storm arrives while neighbors are still repairing their homes?</p>
     </div>
     <div class="hcChoice">${['pair','all'].map(kind=>{
       const last=saved[kind],count=last?.history.length||0,done=count===sequences[kind].length
       const tag=kind==='pair'?'2024 · 2 storms':'2014–25 · 12 storms'
       return `<section><div class="hcKicker">${tag}</div><h2>${titles[kind]}</h2>
        <p>${kind==='pair'?'Face Debby, decide whose repairs come first, then meet Helene with a single crew and one bus.':'Start with the June downpour. Build through Matthew, Irma and the street floods of 2025.'}</p>
        ${btn('start-'+kind,done?'book':'play',last?(done?'Review results':'Continue · '+current(last).name):kind==='pair'?'Start with Debby':'Begin in 2014','primary')}
        ${last?btn('again-'+kind,'replay','Start over','hcText'):''}</section>`
     }).join('')}</div>
     ${btn('power','battery','Helene · Watch the grid fail and recover','hcPowerLink')}
     <div class="hcNote">Weather comes from station records. We invented the neighbors, damage, outages and bus requests for this exercise. ${local?'Plans and completed storms save separately on this device.':'Local saving unavailable. Download your plan before leaving.'}</div>
     <div class="hcBar">${btn('future','campaign','2030 campaign')}${btn('load','upload','Load history')}${btn('help','book','Guide')}<input id="hcFile" type="file" accept=".json,application/json" hidden></div>
     <small id="hcStatus" role="status"></small></article></div>`)
 }
 // A separate exercise, with no campaign save, orders or credits.
 function demonstrate(){
   reset();s=null;r=sequences.pair.find(storm=>storm.id==='helene')
   const plain=incidents(grid,d,r),repaired=incidents(grid,d,r,[],'power')
   simulate(plain,[],original=>{
     simulate(repaired,[],restored=>{
       phase='power';root.dataset.phase=phase
       demo=powerReplay({root,scene,grid,d,storm:r,plain,repaired,original,restored,ic,btn,showRain})
     })
   })
 }
 function start(kind,restart=false){
   if(restart&&saved[kind]&&!confirm('Replace your saved “'+titles[kind]+'” campaign in '+city+'? Your other campaigns will stay saved.'))return
   s=(!restart&&saved[kind])||begin(site,kind)
   persist();load()
 }
 function load(){
   reset();r=current(s)
   if(!r)return finish()
   const previous=s.history.at(-1)
   focus=previous&&Math.max(...s.days)>0?s.days.indexOf(Math.max(...s.days)):0
   plain=incidents(grid,d,r)
   simulate(plain,[],run=>{
     baseline=run
     if(!previous||!Math.max(...s.days)){
       const scores=measure(d,run).map(b=>b.wet+b.cut+b.power)
       focus=scores.indexOf(Math.max(...scores))
     }
     plan()
   })
 }
 function simulate(schedule,actions,then){
   const job={pastJob:++ticket,settings:{...archivedWeather(r,site),incidents:schedule},actions}
   pending={job,then}
   show('loading',`<div class="surface hcLoad">${ic('waves')} Testing routes · ${r.name}</div>`)
   if(!send(job))fallback()
 }
 function fallback(){
   const q=pending
   if(q)setTimeout(()=>{if(pending===q)receive({pastJob:q.job.pastJob,simulated:yearRun(grid,q.job)})},15)
 }
 function receive({pastJob,simulated}){
   if(!pending||pastJob!==ticket)return
   const done=pending.then;pending=null;frame=-1;done(simulated)
 }
 function focusOn(i=focus,closeup=false){
   focus=i
   const narrow=innerWidth<=740&&!(innerHeight<=560&&innerWidth>=540)
   const stop=['dispatch','watch','result'].includes(phase)
   const recovering=phase==='recover'
   const close=['dispatch','bus'].includes(phase)||closeup
   const p=stop?d[i].road:d[i],dist=close?190:recovering?268:phase==='watch'&&ride?295:stop?420:540
   const dx=phase==='watch'||narrow?0:Math.min(.35,170/innerHeight)*dist
   const dz=narrow&&phase!=='watch'?(recovering ? .218 : .29)*dist:0
   const plot=recovering&&narrow?recoveryLots?.[i]?.lots:null
   const center=plot?.park||plot?.canopy||p
   scene.fly([center.x+dx,center.z+dz,dist,13,close?64:stop?49:56],.65)
 }
 const tabs=()=>`<div class="hcTabs">${d.map(({i,name})=>btn('focus-'+i,'',name,'',pressed(i===focus))).join('')}</div>`
 const heading=()=>`<div class="hcKicker">${dateOf(r)} · ${(r.total/25.4).toFixed(2)} in at KSAV</div><h2>${r.title}</h2>`
 const repairSites=(remaining,total)=>d.map(({i,x,z})=>({x,z,i,remaining:remaining[i],total:total[i]})).filter(a=>a.total>0)
 function quiet(){
   scene.setTrips([]);scene.drive(-1);scene.blend(0);scene.area(null)
   scene.display(calm.frames[0],calm,0,false,calm,null,Number(r?.year),12)
 }
 function plan(){
   ride=report=call=trial=built=initial=null;crew='none';nightView=false;frame=-1;quiet()
   show('plan',`<div class="surface hcSide" id="hcPlan"></div><div id="hcMarker" hidden></div>
     <div class="surface hcStory"><div class="hcKicker">Regional record</div><p>${r.report}</p>${paper(r.sources[0][1],r.sources[0][0])}</div>`)
   updatePlan();focusOn()
 }
 function updatePlan(){
   const before=measure(d,baseline)[focus],a=d[focus],n=neighbor(s,focus),all=assets(s)
   const alerts=[plain.trees[0]?'Tree risk · '+d[plain.trees[0].i].name:'',plain.outage?'Power risk · '+d[plain.outage.i].name:''].filter(Boolean)
   const el=$('hcPlan'),scroll=el.querySelector('.hcFlow')?.scrollTop||0
   el.innerHTML=`<div class="hcFlow">${heading()}<small>Recorded weather · Simulated local impacts</small><p>${alerts.length?alerts.join(' &nbsp; / &nbsp; '):'Water only · No wind incidents in this round'}</p>
     ${tabs()}
     <div class="hcVoice">${art(s,focus,!!s.days[focus])}<div><b>${n.name} · ${a.place}</b><small>Fictional neighbor</small><p>${line(s,focus)}</p></div></div>
     <div class="hcMetrics">${value(before.wet,'Wet buildings')+value(before.cut+'h','Road cut')+value(day(s.days[focus]),'Repairs left')}</div>
     <small>Exposure without projects. Tap to add or undo. Unspent credits carry over.</small>
     <div class="hcStore">${Object.entries(works).map(([k,[name,price,icon,desc]])=>{
       const owned=s.built.find(b=>b.i===focus&&b.type===k),bought=all.some(b=>b.i===focus&&b.type===k)
       return btn('buy-'+k,icon,`<span>${k==='garden'&&s.parks[focus]?'Rain park':name}</span><b>${owned?'Built':bought?'✓':price}</b>`,'',`title="${desc}" ${pressed(bought)} ${owned||(!bought&&price>cash(s))?'disabled':''}`)
     }).join('')}</div><small id="hcTip">${s.orders.length?'Queued · '+s.orders.map(b=>d[b.i].name+' '+works[b.type][0].toLowerCase()).join(', '):'Tree care prevents a scripted fall. Backup keeps a pickup stop powered.'}</small>
     <details class="hcContext"><summary>Regional account &amp; goals</summary><p>${r.report} ${paper(r.sources[0][1],r.sources[0][0])}</p>
     <p>Each star marks one goal. Compare exposure and service interruptions with the same storm before improvements. A bus can meet the total pickup goal and still miss urgent requests.</p></details>
     </div>
     <div class="hcFoot"><b>${cash(s)} credits<small>${all.length} project${all.length===1?'':'s'}</small></b>${btn('run','play','Run '+r.name,'primary')}</div>`
   el.querySelector('.hcFlow').scrollTop=scroll
   scene.projects(installations(s,d));scene.neighborhoods(lots(s,d))
   scene.incidents({focus,repairs:repairSites(s.days,s.totals).filter(a=>a.remaining)})
 }

 function launch(){
   trial=incidents(grid,d,r,assets(s))
   const ready=v=>{initial=built=v;now=0;watch(true)}
   const actions=installations(s,d)
   if(assets(s).length)simulate(trial,actions,ready)
   else ready(baseline)
 }
 function gridTools(review=false){
   const out=trial?.outage
   if(!out)return ''
   const locate=review?btn('fault','','Outage · '+localClock(r,out.start)):btn('circuit','target','Power area')
   const restore=review&&out.end<=24?btn('restore','','Restored · '+localClock(r,out.end)):''
   return `<div class="hcGridTools">${btn('lights','moon','Night preview','',pressed(nightView))}${locate}${restore}</div>`
 }
 function focusPower(){
   tracking=false;focus=trial.outage.i
   const narrow=innerWidth<=740&&!(innerHeight<=560&&innerWidth>=540)
   const p=grid.pin&&focus===2?{x:-21,z:277}:d[focus]
   const watching=phase==='watch'
   const dist=narrow?Math.max(730,innerHeight*.99):grid.pin?565:700
   const dx=watching||narrow?0:Math.min(.35,176/innerHeight)*dist
   const dz=narrow&&!watching ? .28*dist : 0
   scene.fly([p.x+dx,p.z-dx*.23+dz,dist,13,57],matchMedia('(prefers-reduced-motion: reduce)').matches ? .001 : .65)
 }
 function renderFrame(force=false){
   const h=Math.floor(now),f=built.frames[h]
   scene.blend(now-h);scene.drive(ride?now:-1)
   if(frame!==h||force){
     frame=h;scene.display(f,built,0,showRain(),baseline,null,Number(r.year),nightView?21:localHour(r.initUtc,h),nightView)
     const i=f.outageDistrict
     const outages=f.outage?[{...d[i].road,i,backup:trial.backup.includes(i)}]:[]
     scene.incidents({trees:f.trees||[],outages,focus})
     const timer=$('hcHour')
     if(timer){
       const playing=ride&&now>=ride.start&&now<ride.end
       const tree=f.trees?.[0]
       const trip=ride?(playing?ride.served+' aboard':now>=ride.end?ride.served+' picked up':ride.label+' at '+localClock(r,ride.start)):''
       const power=f.outage?d[i].name+(trial.backup.includes(i)?' · Stop on backup':' · Grid out'):
         h===trial.outage?.end?d[trial.outage.i].name+' · Grid restored':''
       const msg=[trip,tree?'Tree · '+tree.n:'',power].filter(Boolean)
       timer.textContent=msg.join('   /   ')||(preview?'A dispatch call is coming':'Storm in progress')
       $('hcWeather').textContent=`${(f.rain/25.4).toFixed(2)} in last hour · ${f.closed} links cut · ${f.isolated} junctions isolated`
       const target=tree?.i??(f.outage?i:-1)
       $('hcInspect').hidden=target===-1
       $('hcInspect').dataset.past='locate-'+target
       if(!paused&&!playing&&h===trial.times[0]+2&&target!==-1){
         if(nightView&&trial.outage)focusPower()
         else focusOn(target,true)
         cue([247,185])
       }
     }
   }
   if($('hcScrub')){
     $('hcScrub').value=now
     $('hcTime').textContent=timestamp(r,Math.floor(now*60)/60)
   }
   return f
 }
 function watch(first){
   preview=first;paused=false;tracking=true;frame=-1
   show('watch',`<div id="hcMarker" hidden></div>
    <div class="surface hcLive"><div class="hcKicker">${r.title} · ${r.year}</div><b id="hcHour"></b><small id="hcWeather"></small>
     ${btn('locate','target','See incident','','id="hcInspect" hidden')}${gridTools()}</div>
    <div class="surface hcTimeline">
      ${icon('pause','pause','Pause replay')}<b id="hcTime"></b>
      <input type="range" min="0" max="${first?trial.times[0]:24}" step=".01" id="hcScrub" aria-label="Replay hour">
      ${btn('skip','right',first?'Dispatch now':'See results','primary')}
    </div>`)
   scene.setTrips(ride?.trips||[])
   if(ride)focus=ride.i
   if(nightView&&trial.outage&&!ride)focusPower()
   else focusOn()
   renderFrame(true)
 }
 function decide(){
   crew='none';ride=null;built=initial;trial=incidents(grid,d,r,assets(s))
   scene.drive(-1);scene.setTrips([])
   call=dispatch(grid,d,r,built,trial,s.days)
   const [early,late]=trial.times,tree=trial.trees[0],outage=trial.outage
   if(!tree&&!outage){busMenu();return}
   focus=tree?.i??outage.i;now=early+2
   show('dispatch',`<div class="surface hcSide"><div class="hcFlow">
     <div class="hcKicker">${timestamp(r,early)} · Radio call</div><h2>One response crew</h2>
     <p>The shuttle can leave now. A coach leaves at ${localClock(r,late)}. Choose one job the crew can finish by then.</p>
     <div class="hcAlert">${ic('eye')} Preview · ${localClock(r,now)} · Fictional incidents</div>${gridTools()}
     ${tree?incidentCard(tree.i,'trees','trees','Clear '+tree.n,'A tree will block the pickup road. Water can still cut the route after clearance.'):''}
     ${outage?incidentCard(outage.i,'power','blocked','Restore '+d[outage.i].name+' power',trial.backup.includes(outage.i)?'The microgrid protects the coach. Grid power returns a pump to full capacity.':'The stop loses eight coach seats. Pumps in the outage area need backup.'):''}
     ${plain.trees.length&&!tree?'<p>Tree care prevented the fall on '+plain.trees[0].n+'.</p>':''}
     <small>Actual weather drives the flood. Road damage and the outage are scenario assumptions.</small>
     </div><div class="hcFoot">${btn('crew-none','arrow','Keep crew on standby','hcFull')}</div></div>`)
   cue([392,329,392]);renderFrame(true)
   if(nightView&&outage)focusPower()
   else focusOn(focus,true)
 }
 function incidentCard(i,choice,k,title,detail){
   return `<div class="hcJob">${btn('locate-'+i,'target',d[i].name+' · Find on map','hcText')}<p>${detail}</p>
    ${btn('crew-'+choice,k,title,'hcFull')}</div>`
 }
 function respond(k){
   crew=k;trial=incidents(grid,d,r,assets(s),crew)
   if(k==='none'){built=initial;busMenu();return}
   focus=k==='trees'?trial.trees[0].i:trial.outage.i
   simulate(trial,installations(s,d),run=>{built=run;busMenu()})
 }
 function busMenu(){
   const previous=call
   call=dispatch(grid,d,r,built,trial,s.days)
   const [early,late]=trial.times
   const changed=crew==='trees'?trial.trees[0].i:crew==='power'?trial.outage.i:-1
   const shift=changed<0?null:call.options[changed*2+1]
   const detail=shift?`${crew==='trees'?'Tree cleared':'Grid restored'} at ${shift.name}. ${shift.open?'Coach pickup '+previous.options[changed*2+1].served+' → '+shift.served+'.':shift.reason+'.'}`:''
   const pending=sum(call.blocks.map(b=>b.extra))
   now=late
   show('bus',`<div class="surface hcSide hcBus"><div class="hcFlow">
     <div class="hcKicker">${timestamp(r,early)} · Choose one ride</div><h2>Who gets the bus?</h2>
     <p>Only the early shuttle can take urgent riders. The coach comes later with up to 20 seats.</p>${gridTools()}
     ${detail?`<div class="hcAlert">${detail}</div>`:''}
     <div class="hcMatrix"><small>${call.need} requests</small><b>Shuttle<small>${localClock(r,early)}</small></b><b>Coach<small>${localClock(r,late)}</small></b>
     ${call.blocks.map(b=>`${btn('locate-'+b.i,'',`<b>${b.name}</b><small>${b.need} need rides</small>${b.extra?'<small>+'+b.extra+' riders</small>':''}`,'hcStop')}
      ${call.options.filter(o=>o.i===b.i).map(o=>{
        const note=o.open?(o.mode?(o.penalty?'−8 · outage':o.outage?'Backup on':'Later ride'):o.urgentServed+' urgent'):o.reason
        return btn('ride-'+(2*o.i+o.mode),'',`<b>${o.open?o.served+' riders':'Cut off'}</b><small>${note}</small>`,o.penalty||!o.open?'hcRisk':'',o.open?'':'disabled')
      }).join('')}`).join('')}</div>
      <small>${pending?'Includes '+pending+' extra request'+(pending===1?'':'s')+' from unfinished repairs. ':''}Map shows coach departure. Tap a stop name to visit.</small>
      <p>${call.urgent} urgent requests. Each trip needs an open path to the edge of this game map at departure and arrival.</p>
    </div><div class="hcFoot">${trial.trees.length||trial.outage?btn('reroute','left','Change crew'):''}${btn('pass','right','Skip bus')}</div></div>`)
   renderFrame(true)
   if(nightView&&trial.outage)focusPower()
   else focusOn()
 }
 function depart(option){
   if(option&&!option.open)return
   ride=option;now=trial.times[0];watch(false);cue([392,494,587])
 }
 function label(project){
   const marker=$('hcMarker')
   if(!marker)return
   const trip=phase==='watch'&&tripPosition(ride,now)
   if(!trip&&phase!=='plan'){marker.hidden=true;return}
   const p=trip||d[focus].road,pt=project(p.x,p.z,12)
   marker.hidden=!pt.visible
   const name=trip?ride.served+' aboard':d[focus].place
   if(marker.textContent!==name)marker.textContent=name
   marker.style.transform=`translate(${pt.x}px,${pt.y}px) translate(-50%,-100%)`
 }
 function tick(dt){
   if($('fieldGuide').open)return
   if(phase==='power')return demo.tick(dt)
   if(phase==='recover'&&rolling){
     const end=duration(),t=elapsed+dt*end/5
     elapsed=Math.min(end,t)
     if(elapsed>=end){rolling=false;updateRoll()}
     updateRecovery()
   }
   if(!['watch','dispatch','bus','result'].includes(phase)||!built)return
   if(phase==='watch'&&!paused){
     const trip=tripPosition(ride,now),alert=now>=trial.times[0]+2&&now<trial.times[1]&&(trial.trees.length||trial.outage)
     // Let the restoration finish on screen even without a bus at this stop.
     const restoring=nightView&&Math.floor(now)===trial.outage?.end
     const next=now+dt*(trip ? .2 : restoring ? .4 : alert ? .82 : preview ? 2.4 : 2.8)
     if(trip&&tracking)scene.followBus(trip.x,trip.z,dt)
     if(ride&&tracking&&now<ride.end&&next>=ride.end)focusOn(ride.i)
     now=ride&&now<ride.start&&next>=ride.start?ride.start:Math.min(24,next)
     if(preview&&now>=trial.times[0]){decide();return}
     if(now>=24){summary();return}
     return renderFrame()
   }
   return built.frames[Math.floor(now)]
 }

 function summary(){
   scene.drive(-1);scene.setTrips([])
   report={...results(measure(d,baseline),measure(d,built),call,ride),crew}
   const a=report.before,b=report.after
   const goal=report.goals.map(([yes,label])=>`<div class="hcGoal ${yes?'hcWin':''}">${ic(yes?'star':'circle')}${label}</div>`).join('')
   const advice=total(b,'power')&&s.orders.some(p=>p.type==='pump'&&b[p.i].power&&!trial.backup.includes(p.i))?'A pump lost power. Try adding a microgrid to the same block.':
     total(b,'trees')?'The fallen tree kept a road closed. Try tree care or change the crew assignment.':
     !report.goals[0][0]?'Exposure stayed high. Try raising entries or increasing drainage on the wettest block.':
     total(b,'held')?'Gardens captured '+total(b,'held').toLocaleString('en-US')+' m³. Finish repairs before the next storm to open a rain park.':
     'Try the other departure and see which riders would lose their connection.'
   focus=ride?.i??focus;now=Math.round(r.crestHour)
   show('result',`<div class="surface hcSide"><div class="hcFlow">${heading()}
     <div class="hcVoice">${art(s,focus,true)}<div><b>${ride?ride.label+' · '+ride.name:'No extra bus'}</b><p>${ride?.served||0} riders picked up. ${call.need-(ride?.served||0)} requests left, including ${call.urgent-(ride?.urgentServed||0)} urgent.</p></div></div>
     <div class="hcKicker">Without a plan → Your response</div>
     <div class="hcMetrics">${[['wet','Wet buildings'],['cut','Road hours lost'],['power','Grid hours lost']].map(([k,label])=>value(total(a,k)+' → '+total(b,k),label)).join('')}</div>
     <div class="hcTable">${b.map((v,i)=>btn('locate-'+i,'target',`<b>${d[i].name}</b><span>${v.wet} wet · ${v.cut}h cut · ${v.power}h out</span>`)).join('')}</div>
     ${gridTools(true)}
     <small>Three study blocks. Microgrids keep local equipment working during grid loss. ${crew==='none'?'No crew sent.':crew==='trees'?'Crew cleared the fallen tree.':'Crew restored the grid.'}</small>
     <h3>${report.stars} of 3 planning goals met</h3>${goal}
     <p>${advice}</p><div class="hcBar">${btn('retry','replay','Edit plan')}${btn('reroute','bus','Dispatch again')}</div>
    </div><div class="hcFoot">${btn('recover','arrow','See recovery','primary hcFull')}</div></div>
    <div class="surface hcReview">${btn('impact','rain','Rain peak')}${trial.trees.length||trial.outage?btn('damage','blocked','Incident'):''}${btn('crest','tide','High water')}<b id="hcStamp">${timestamp(r,now)}</b></div>`)
   focusOn();renderFrame(true);cue([392,494,587,784].slice(0,1+report.stars))
 }
 function context(){
   if(r.id==='debby')return `A Tremont Park resident had to pause work on her home as Helene approached. ${paper(bridge,'WTOC')}`
   if(r.id==='helene')return `Chatham County reported 304 trees down, 47 on power lines. ${paper(county,'County bulletin')}`
   if(site==='pin'&&r.id==='matthew')return `Pin Point residents organized preventive pruning and tree removal. ${paper(pruning,'CEAR Hub')}`
   return r.report+' '+paper(r.sources[0][1],r.sources[0][0])
 }
 const duration=()=>interval(s).hours??Math.max(24,...rebuild(s,report.after).total.map(t=>t*24))
 function recovery(){
   const {next,hours}=interval(s)
   const {total:work}=rebuild(s,report.after)
   aid=-1;elapsed=0;rolling=false;workDate=-1
   focus=work.indexOf(Math.max(...work))
   quiet();scene.projects([])
   show('recover',`<div class="surface hcSide"><div class="hcFlow">
     <div class="hcKicker">${next?'Next · '+next.name+' · '+dateOf(next):'Final neighborhood visit'}</div>
     <h2>${next?Math.round(hours/24+1)+' days between storms':'After '+r.name}</h2>
     <p>${next?'After the replay, '+delay(hours)+' remain for repairs. ':''}Send volunteers to one block to finish up to ${relief} days of work now.</p>
     <div id="hcRepairs">${d.map(({i,name})=>btn('aid-'+i,'',`${art(s,i,!!work[i])}<span><b>${name} <strong id="hcLeft${i}"></strong></b><i><em id="hcProgress${i}"></em></i><small id="hcWork${i}"></small></span>`,'',pressed(false))).join('')}</div>
     <small id="hcBenefit"></small>
     <div class="hcAlert">${context()}</div>
     <small>${next?'Unfinished work adds one ride request per 15 days left, rounded up to a maximum of six per block. Next grant · '+(hours<2160?2:3)+' credits.':'Use the slider to see when each block finishes its remaining repairs.'}</small>
     </div>
     <div class="hcFoot">${btn('back','left','Results')}${btn('commit','arrow',next?'Start '+next.name:'Finish campaign','primary')}</div></div>
     <div class="surface hcElapsed">
       <div class="hcBar">${btn('roll','play','Watch repairs')}<strong id="hcDate"></strong></div>
       <input id="hcCalendar" type="range" aria-label="Hours after the storm" step="1" min="0" max="${duration()}" value="0">
       <div class="hcBar">${btn('first','', 'After '+r.name)}${btn('last','',next?'Before '+next.name:'Work complete')}</div>
     </div>`)
   updateRecovery(true);focusOn()
 }
 function updateRoll(){
   const b=root.querySelector('[data-past=roll]')
   b.innerHTML=ic(rolling?'pause':'play')+(rolling?'Pause':'Watch repairs')
 }
 function updateRecovery(force=false){
   const end=duration(),h=Math.floor(elapsed),v=Math.floor(h/24)
   $('hcCalendar').value=h
   if(workDate===v&&!force&&h<end)return
   workDate=v
   const rows=report.after,live=rebuild(s,rows,aid,h),arrival=rebuild(s,rows,aid,end)
   const next=interval(s).next
   $('hcDate').textContent=displayDate(r,24+h)
   const figures=repairSites(live.remaining,live.total)
   scene.incidents({focus,repairs:figures})
   recoveryLots=scene.neighborhoods(lots(s,d,live.parks))
   for(const {i} of d){
     const left=live.remaining[i],finish=arrival.remaining[i],newPark=!s.parks[i]&&arrival.parks[i]
     $('hcLeft'+i).textContent=left?left+'d left':'0 days left'
     $('hcProgress'+i).style.width=(1-left/Math.max(live.total[i],1))*100+'%'
     const plan=next?(finish?`${finish}d left · +${extra(finish)} ride${extra(finish)===1?'':'s'}`:newPark?'Rain park opens':'Scheduled work done'):day(live.start[i])+' of repairs'
     $('hcWork'+i).textContent=(aid===i?'Team · ':'')+(next?'At '+next.name+' · ':'')+plan
     root.querySelector('[data-past=aid-'+i+']').setAttribute('aria-pressed',aid===i)
   }
   $('hcBenefit').textContent=aid<0?'Team unassigned. Select a block to preview, then drag through time.':
     d[aid].name+' · '+Math.min(relief,live.total[aid])+' workdays saved. '+(live.total[aid]?'Select again to move the team.':'Try a block with more work.')
 }
 function commit(){
   s=advance(s,report,aid);persist();cue([392,494,659])
   load()
 }
 function finish(){
   const stars=total(s.history,'stars'),riders=sum(s.history.map(h=>h.ride?.served||0)),priority=sum(s.history.map(h=>h.ride?.urgent||0))
   const nParks=s.parks.filter(Boolean).length
   const peak=sum(s.history.map(h=>total(h.before,'wet')-total(h.after,'wet')))
   const savedDays=sum(s.history.map((h,j)=>h.aid<0?0:Math.min(relief,rebuild({...s,days:s.history[j-1]?.remaining||[0,0,0]},h.after).total[h.aid])))
   quiet();scene.neighborhoods(lots(s,d));scene.incidents()
   show('end',`<div class="hcShade"><article class="surface hcEnd"><div class="hcKicker">${city} · ${titles[s.kind]} · ${stars} / ${s.history.length*3} goals met</div><h1>What held up?</h1>
    <div class="hcMetrics">${value(riders,'Rides completed')+value(priority,'Urgent riders')+value(savedDays,'Workdays saved by teams')}</div>
    <p>${sum(s.history.map(h=>h.need))-riders} ride requests went unmet. ${delta(peak,'building exposures')} across all rounds. ${nParks} rain park${nParks===1?'':'s'} opened before the campaign ended. Each storm counts separately.</p>
    <div class="hcLog">${s.history.map((h,i)=>{
     const next=series(s)[i+1],left=sum(h.remaining.map(extra))
     return `<div><b>${series(s)[i].name} · ${series(s)[i].year}</b><span>${h.stars}/3 ${ic('star')}</span>
      <small>${h.crew==='power'?'Power crew':h.crew==='trees'?'Tree crew':'No crew'} · ${h.ride?h.ride.served+' riders at '+d[h.ride.i].name:'No bus'} · ${h.aid===-1?'No volunteer crew':'Repairs in '+d[h.aid].name}</small>
      <small>${next?left?'Unfinished work added '+left+' ride requests for '+next.name+'.':'Scheduled repairs finished before '+next.name+'.':'Last round · '+Math.max(...h.remaining)+' more simulated days to finish repairs.'}</small></div>`
    }).join('')}</div><p>Who would still need a ride back home once the road reopens?</p>
    <div class="hcBar">${btn('home','left','Campaigns')}${btn('save','save','Save history')}${btn('again-'+s.kind,'replay','Play again','primary')}</div></article></div>`)
 }

 function choose(id){
   const [a,k]=id.split('-'),i=Number(k)
   if(a==='exit'){exit();return}
   if(a==='home'){home();return}
   if(a==='help'){openGuide('historical');return}
   if(a==='power'&&phase==='menu'){demonstrate();return}
   if(phase==='power'){demo.choose(a,k);return}
   if(a==='sound'){audio(true).then(()=>{
     const b=root.querySelector('[data-past=sound]')
     if(b)b.innerHTML=ic(audio()?'loud':'silent')
   });return}
   if(a==='save'){saveJSON(snapshot(s),'Tideway-history-'+site+'-'+s.kind+'.json');return}
   if(a==='start'||a==='again'){start(k,a==='again');return}
   if(a==='load'){$('hcFile').click();return}
   if(a==='future'){exit();toFuture();return}
   if(a==='switch'){exit();changeMap('history');return}
   if(['lights','circuit','fault','restore'].includes(a)&&trial?.outage){
     if(a==='lights'){
       nightView=!nightView
       root.querySelector('[data-past=lights]').setAttribute('aria-pressed',String(nightView))
     }
     if(phase==='result'&&(a==='fault'||a==='restore')){
       now=a==='fault'?trial.outage.start:trial.outage.end
       $('hcStamp').textContent=timestamp(r,now)
     }
     if(a!=='lights'||nightView)focusPower()
     renderFrame(true);return
   }
   if(a==='locate'){
     tracking=false;focus=i;renderFrame(true);focusOn(i,true);return
   }
   if(a==='reroute'){decide();return}
   if(phase==='plan'){
     if(a==='run'){launch();return}
     if(a==='focus'){focus=i;updatePlan();focusOn()}
     if(a==='buy'){
       s=buy(s,focus,k);persist();updatePlan()
       if(s.orders.some(o=>o.i===focus&&o.type===k))$('hcTip').textContent=d[focus].name+' · '+works[k][3]
       cue([392,523])
       root.querySelector('[data-past="buy-'+k+'"]').focus({preventScroll:true})
     }
   }else if(phase==='watch'){
     if(a==='pause'){paused=!paused;pauseLabel()}
     if(a==='skip'){if(preview)decide();else summary()}
   }else if(phase==='dispatch'&&a==='crew')respond(k)
   else if(phase==='bus'){
     if(a==='ride')depart(call.options[i])
     if(a==='pass')depart(null)
   }else if(phase==='result'){
     if(a==='retry'){plan();return}
     if(a==='recover'){recovery();return}
     if(['damage','crest','impact'].includes(a)){
       now=a==='damage'?trial.times[0]+2:a==='crest'?Math.round(r.crestHour):r.wetHour
       if(a==='damage')focus=trial.trees[0]?.i??trial.outage.i
       renderFrame(true);focusOn();$('hcStamp').textContent=timestamp(r,now)
     }
   }else if(phase==='recover'){
     if(a==='commit'){commit();return}
     if(a==='back'){rolling=false;scene.neighborhoods(lots(s,d));scene.projects(installations(s,d));summary();return}
     if(a==='aid'){aid=aid===i?-1:i;focusOn(i);cue([392,494])}
     if(a==='roll'){
       if(elapsed>=duration())elapsed=0
       rolling=!rolling
     }
     if(a==='first'||a==='last'){rolling=false;elapsed=a==='last'?duration():0}
     updateRoll();updateRecovery(true)
   }
 }
 function pauseLabel(){
   const b=root.querySelector('[data-past=pause]')
   b.innerHTML=ic(pausedClass());b.setAttribute('aria-label',paused?'Play replay':'Pause replay')
 }
 root.onclick=e=>{
   const b=e.target.closest('[data-past]')
   if(b)choose(b.dataset.past)
 }
 root.oninput=e=>{
   if(e.target.id==='pwScrub'){demo.choose('stamp',e.target.value);return}
   if(e.target.id==='hcScrub'){now=+e.target.value;paused=true;pauseLabel();renderFrame(true)}
   if(e.target.id==='hcCalendar'){elapsed=+e.target.value;rolling=false;updateRoll();updateRecovery(true)}
 }
 root.onchange=async e=>{
   if(e.target.id!=='hcFile')return
   const file=e.target.files[0];e.target.value=''
   if(!file)return
   try{
     if(file.size>250000)throw Error()
     const obj=JSON.parse(await file.text())
     if(phase!=='menu')return
     const loaded=restore(obj,site,obj?.kind)
     if(!loaded)throw Error()
     if(saved[loaded.kind]&&!confirm('Replace your saved “'+titles[loaded.kind]+'” in '+city+' with this file?'))return
     s=loaded;persist();load()
   }catch{if($('hcStatus'))$('hcStatus').textContent='Choose a historical campaign file for '+city+'.'}
 }
 function keydown(e){
   if(e.key==='Escape'){if(phase==='menu')exit();else home()}
   if(e.code==='Space'&&!['INPUT','BUTTON','A','SUMMARY'].includes(e.target.tagName)){
     if(phase==='power'){e.preventDefault();demo.choose('roll')}
     if(phase==='watch')choose('pause')
     if(phase==='recover')choose('roll')
   }
 }
 return {home,active,receive,fallback,tick,label,key:keydown}
}
