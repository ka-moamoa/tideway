import {tools,sum} from './model.js'
import {paths,chapters,unlocked,service,year,event,begin,due,cost,cash,toggle,advance,saveYears,restore,districts,additions,projects,portfolio,yearRun,evaluate} from './years.js'
const $=id=>document.getElementById(id),two=n=>String(n).padStart(2,'0')
const hints={ditch:'Clear local drains',garden:'Hold the first runoff',road:'Lift a stretch of street',pump:'Needs grid power or backup',homes:'Keep water below the door',backup:'Run pumps during a blackout',swarm:'Pump for six hours with power',float:'Lift entrances with the tide',plaza:'Store rain in a public square',vault:'Powered storage under streets',basin:'Slowly release stored water'}
export function createYears({scene,grid,centers,site,ic,covers,send,changeMap,leave,cue,audio,showRain,moveSplit,saveJSON}){
 const root=$('years'),location=site==='pin'?'Pin Point':'Savannah',key='tideway-years-1-'+site
 const d=districts(grid,centers,site)
 let s=null,phase='',path=1,lastPose,base,built,report,focus=0,ticket=0,pending,cut=false,paused=false,now=0,stamp=-1,local=true,previous=null
 try{ s=restore(JSON.parse(localStorage.getItem(key)),site) }catch{local=false}
 const persist=()=>{try{localStorage.setItem(key,JSON.stringify(saveYears(s)));local=true}catch{local=false}}
 const btn=(act,icon,label,cls='',extra='')=>`<button data-year="${act}" class="${cls}" ${extra}>${icon?ic(icon):''}${label}</button>`
 const stars=n=>`<span class="stars" aria-label="${n} of 3 stars">${[0,1,2].map(i=>`<em class="${n>i?'lit':''}">${ic('star')}</em>`).join('')}</span>`
 function show(mode,content){
   phase=mode;root.dataset.phase=mode;root.hidden=false;root.innerHTML=content
   root.focus({preventScroll:true})
 }
 function reset(){
   ticket++;pending=null;cut=false;stamp=-1;$('divider').hidden=true;scene.split(null)
   scene.setTrips([]);scene.drive(-1);scene.blend(0);scene.area(null);scene.growth([]);scene.projects([])
 }
 function exit(){
   reset();phase='';document.body.classList.remove('inGame')
   root.hidden=true;root.replaceChildren();base=built=report=previous=null
   if(lastPose)scene.fly(lastPose,.6)
   lastPose=null;leave()
 }
 function home(){
   if(!lastPose)lastPose=scene.getPose().slice()
   reset();document.body.classList.add('inGame')
   base=built=report=previous=null
   if(s)path=s.path
   show('menu',`<div class="gShade"><article class="surface gPanel yMenu">
   <div class="yCover" style="background-image:linear-gradient(0deg,#0c202cff,transparent 98%),url(${covers[site==='pin'?3:1]})">
     <div class="gMenuTop"><div class="gMini">${ic('campaign')} City campaign</div>${btn('exit','left','Sandbox','gExit')}</div>
     <h1>Thirty years in ${location}</h1><p>Three neighborhoods. Six storms. One city budget.</p>
   </div>
   <div class="yChoices">
    ${s?btn('resume','play',`${s.turn===6?'Review 2060':'Continue '+year(s.turn)} · ${paths[s.path].name}`,'primary yResume'):''}
    <p>Every five years, choose where to build, keep streets open and protect new neighbors. Test the storm as often as you like before committing.</p>
    <div class="yPaths">${paths.map((p,i)=>btn('path-'+i,null,`${ic(['tide','waves','rain'][i])}<strong>${p.name}</strong><small>${p.story}</small>`,'',`aria-pressed="${i===path}"`)).join('')}</div>
    <small>Fictional 2030–2060 experiments. Each round tests one 24-hour storm. The sequence has no assigned probability.</small>
    <div class="gRepeat">${btn('start','arrow',s?'Start over':'Begin in 2030',s?'':'primary')}${btn('switch','map',site==='pin'?'Savannah':'Pin Point')}</div>
    <div class="yFiles">${btn('load','upload','Load campaign')}${s?btn('save','save','Save a copy'):''}<input type="file" hidden id="yearFile" accept=".json,application/json"></div>
    <small id="yStatus" role="status">${local?'Auto-save on this device · One campaign per map':'Use Save a copy to keep your progress.'}</small>
    </div></article></div>`)
 }
 function header(){
   return `<div class="gTop">${btn('home','left','Campaign','surface')}<span class="gLocation surface">${location} · ${year(s.turn)}–${year(s.turn+1)}</span><div class="surface gTools">
   ${btn('audio',audio()?'loud':'silent','','',`aria-label="Weather sounds" aria-pressed="${audio()}"`)}
   ${btn('save','save','','','aria-label="Save campaign" title="Save campaign"')}
   ${btn('focus','target','','','aria-label="Recenter camera"')}
   ${btn('exit','x','','','aria-label="Back to sandbox" title="Back to sandbox"')}</div></div>`
 }
 function camera(){
   const {x,z}=d[focus],portrait=innerWidth<=760&&innerHeight>520
   const dist=portrait?790:610
   const off=phase==='watch'?0:phase==='result'?-.11:.01
   scene.fly([x+(portrait?0:-off*dist),z+(portrait&&phase!=='watch'?dist*.158:0),dist,13,53],.75)
 }
 function request(first){
   const job={yearJob:++ticket,actions:first?[]:projects(d,s),settings:event(s).settings}
   pending={job,first};show('loading',header()+`<div class="gLoading surface" role="status">${ic('waves')} ${first?'Testing the unbuilt city…':'Testing your investments…'}</div>`)
   if(!send(job))fallback()
 }
 function fallback(){
   const q=pending
   if(q)setTimeout(()=>{if(q===pending)receive({yearJob:q.job.yearJob,simulated:yearRun(grid,q.job)})},25)
 }
 function receive(data){
   if(!pending||data.yearJob!==ticket)return
   const {first}=pending;pending=null
   if(first){base=data.simulated;plan();return}
   built=data.simulated;report=evaluate(grid,d,s,base,built);watch()
 }
 function load(){
   reset();base=built=report=previous=null;focus=s.zone;persist()
   if(s.turn===6){finish();return}
   request(true)
 }
 const cuts=()=>portfolio(s).filter(a=>due(s,a))
 const progress=()=>`<div class="yLine">${chapters.map((c,i)=>`<i title="${year(i)} · ${c[1]}" class="${i<s.turn?'past':i===s.turn?'this':''}"></i>`).join('')}</div>`
 function plan(){
   cut=false;scene.split(null);$('divider').hidden=true;now=[14,19,14,19,15,14][s.turn]
   const e=event(s),w=e.settings
   const newTools=Object.keys(unlocked).filter(k=>unlocked[k]===s.turn).map(k=>tools[k].name)
   show('plan',header()+`<section class="gBrief surface">
   <div class="gMini">${ic('rain')} Round ${s.turn+1} / 6 · ${e.label}${w.rain>100&&e.period?' + '+(w.rain-100)+'%':''}</div>${progress()}
   <h2>${e.title}</h2><p>${e.tip}</p>
   <div class="yForecast"><b>${e.inches} in</b> rain · <b>${w.surge} m</b> surge<br>Sea level +${w.slr.toFixed(2)} m · ${w.power?w.upkeep===15?'Drains at 15%':'Power on':'<strong>Power out</strong>'}</div>
   ${s.turn?`<div class="yUnlock">${ic('rocket')} New · ${newTools.join(' &amp; ')}</div>`:''}
   <details><summary>Goals &amp; city rules</summary><p>Cut exposed buildings by 35% and lost road hours by 40%. Keep the entries to every added floor dry without making any block worse. Earn one star per goal each round.</p>
   <p>Get 4 credits every five years plus any savings. Service drains, pumps, backup, vaults and drones after ten years for 1 credit each. Other upgrades last all game.</p>
   <p>${paths[s.path].story} ${e.period?'The return period describes the original local 24-hour rain alone. ':''}This is a fictional test. Teal rooftops add users of an existing entrance. Water flow and real building records stay unchanged.</p></details></section>
   <div id="yPin">${ic('pin')}<span></span></div>
   <article class="gDock surface" id="yearPanel"></article>
   <div class="gFoot surface gExplain">${ic('eye')} Unbuilt storm · ${two(now)} h <span>Teal roofs show added floors</span></div>`)
   panel();camera();frame(true)
 }
 function sites(){
   return `<div class="gSites">${d.map((q,i)=>btn('site-'+i,null,q.name+(cuts().some(a=>a.i===i)?' !':''),'',`aria-pressed="${focus===i}"`)).join('')}</div>`
 }
 function panel(keep=false){
   const dock=$('yearPanel'),prev=keep?dock.scrollTop:0,left=cash(s)
   const area=d[focus],before=area.area.measure(base),roof=additions(d,s),ops=projects(d,s)
   scene.projects(ops);scene.growth(roof.map(o=>o.j));$('yPin').lastChild.textContent=area.name
   const sample=roof.filter(o=>o.i===focus),risk=sample.filter(o=>base.finePeak[grid.homes[o.j]]>=.15).length
   const items=Object.keys(unlocked).filter(type=>unlocked[type]<=s.turn)
   const status=t=>s.assets.find(a=>a.i===focus&&a.type===t)
   const overdue=t=>status(t)&&due(s,status(t))
   const menu=items.sort((a,b)=>Number(!!overdue(b))-Number(!!overdue(a))).map(type=>{
     const asset=status(type),locked=asset&&!due(s,asset),chosen=s.orders.some(a=>a.i===focus&&a.type===type)
     const t=tools[type],price=cost(s,focus,type)
     const help=locked?(service.includes(type)?'Service in '+year(asset.stamp+2):'Lasts through 2060'):chosen?'Select again to refund':asset?'Offline · Service for ten years':hints[type]
     return btn('buy-'+type,t.icon,`<span>${!locked&&asset?'Service · ':''}${t.name}<small>${help}</small></span><b>${chosen?ic('check'):locked?'Built':price+' cr'}</b>`,'gBuy',`aria-pressed="${!!chosen}" title="${t.desc}" ${locked||(!chosen&&price>left)?'disabled':''}`)
   }).join('')
   dock.innerHTML=`<div class="gCost"><b>${left} of ${s.bank} credits left</b>${btn('reset','undo','Reset','',''+(s.orders.length?'':'disabled'))}</div>
   ${sites()}
   <div class="yArea">${area.place}<small>${before.exposed} exposed · ${before.cut} h cut on ${area.road.n}</small></div>
   <div class="yZone"><label for="yZone">3 new floors</label><select id="yZone">${d.map((a,i)=>`<option value="${i}" ${i===s.zone?'selected':''}>${a.name}</option>`).join('')}</select></div>
   <small class="yRisk">${area.name} · ${risk} of ${sample.length} added floors have wet entries before upgrades.</small>
   ${cuts().length?`<div class="yAlert">${cuts().length} offline · Check blocks marked !</div>`:''}
   <div class="gOptions">${menu}</div><div class="gSubmit">${btn('run','play','Run storm','primary')}</div>`
   dock.scrollTop=prev
 }
 function label(project){
   if(phase!=='plan')return
   const a=d[focus],p=project(a.x,a.z,13),el=$('yPin')
   el.hidden=!p.visible
   if(p.visible)el.style.transform=`translate3d(${p.x}px,${p.y}px,0) translate(-50%,-135%)`
 }
 function frame(force=false){
   const h=Math.floor(now),r=phase==='plan'?base:built
   scene.blend(now-h)
   if(h!==stamp||force){
     scene.display(r.frames[h],r,0,showRain(),base,cut?base.frames[h]:null);stamp=h
     if(phase==='watch'){
       const wet=q=>d[focus].buildings.reduce((n,j)=>n+Number(q.frames[h].depth[grid.homes[j]]-q.deck[grid.homes[j]]>=.15),0)
       $('yLive').textContent=`${d[focus].name} · ${wet(base)} → ${wet(r)} exposed`
       $('yRoad').textContent=d[focus].road.n+' · '+(r.frames[h].blocked[d[focus].road.link]?'Cut':'Open')
       $('yRoad').classList.toggle('cut',!!r.frames[h].blocked[d[focus].road.link])
     }
   }
   if($('yTime')){
     $('yTime').textContent=two(h)+':'+two(Math.floor(now*60)%60)
     $('yRange').value=now;$('yRange').style.setProperty('--fill',now*100/24+'%')
   }
 }
 function tick(dt){
   if(!['watch','plan','result'].includes(phase))return
   if(phase==='watch'&&!paused){
     now=Math.min(24,now+dt*2.1)
     if(now>=24)results();else frame()
   }
   return (phase==='plan'?base:built).frames[Math.floor(now)]
 }
 function track(result=false){
   return `<div class="gFoot surface gTrack">${btn(result?'replay':'pause',result?'replay':'pause',result?'Replay':'Pause')}<b id="yTime"></b>
    <input id="yRange" aria-label="Campaign storm hour" type="range" min="0" max="24" step=".01">
    ${result?btn('split','compare','Split view','',`aria-pressed="${cut}"`):btn('skip','right','Results')}</div>`
 }
 function watch(){
   paused=false;now=5;cut=false;scene.split(null);$('divider').hidden=true
   show('watch',header()+`<div class="gLive surface"><small>${event(s).label} · Unbuilt → Plan</small><b id="yLive"></b><div class="routeKey" id="yRoad"></div></div>`+track())
   camera();frame(true)
 }
 function results(){
   paused=true;cut=true;now=[14,19,14,19,15,14][s.turn]
   const count=sum(report.medals.map(([pass])=>+pass))
   cue([440,554,659,880].slice(0,count+1))
   const [e,f,c,h,n,k]=report.stats
   const rows=[['Buildings exposed',e,f],['Road hours lost',c,h],['New floors with wet entry',n,k]].map(([label,a,b])=>`<tr><td>${label}</td><td>${a}</td><td class="${b<a?'better':b>a?'worse':''}">${b}</td></tr>`).join('')
   const last=previous?`<small>Last try · ${previous[1]} exposed, ${previous[3]} lost hours</small>`:''
   show('result',header()+`<article class="gDock surface gScore">
   <div class="gScoreTop">${stars(count)}<small>Round ${s.turn+1} of 6</small></div>
   <h2>${['Rethink the plan','A first foothold','One more star','All three stars'][count]}</h2>
   <div class="gGoals">${report.medals.map(([pass,goal])=>`<div class="${pass?'passed':''}">${ic(pass?'check':'circle')}${goal}</div>`).join('')}</div>
   <table><thead><tr><th>Three blocks</th><th>Unbuilt</th><th>Plan</th></tr></thead><tbody>${rows}</tbody></table>${last}
   <p>${report.advice}</p>
   <div id="yCompare"></div>
   <details><summary>What counts?</summary><p>Three 220 m areas. Exposure starts at 15 cm over an entry at a five-minute check. A road hour is one local street link cut at an hourly check. Both sides include the same added floors. Growth is fictional.</p></details>
   <div class="gSubmit"><div class="gRepeat">${btn('retry','undo','Try again')}${btn('next','arrow',s.turn===5?'Finish 2060':'Commit '+year(s.turn+1),'primary')}</div>
   <small>${s.turn===5?'Review your 30-year record.':`Next · ${chapters[s.turn+1][1]} · ${cash(s)+4} credits`}</small></div></article>
   <div class="gSides surface">Unbuilt <span>↔</span> Your city</div>`+track(true))
   focus=report.next;compare();sync()
 }
 function compare(){
   const r=report.rows[focus]
   $('yCompare').innerHTML=sites()+`<small>${r.a.exposed} → ${r.b.exposed} exposed · ${d[focus].road.n} cut ${r.a.cut} → ${r.b.cut} h</small>`
   camera()
 }
 function sync(){
   $('divider').hidden=!cut
   root.querySelector('.gSides').hidden=!cut
   root.querySelector('[data-year=split]').setAttribute('aria-pressed',String(cut))
   if(cut)moveSplit(innerWidth<=760?50:39);else scene.split(null)
   frame(true)
 }
 function finish(){
   const count=sum(s.history.map(r=>sum(r.medals))),tot=n=>sum(s.history.map(r=>r.stats[n]))
   scene.growth(additions(d,s).map(o=>o.j))
   show('end',`<div class="gShade"><article class="surface gPanel yEnd gScore">
   <div class="gMenuTop"><h1>${location} in 2060</h1>${btn('exit','x','Sandbox','gExit')}</div>
   <p>${paths[s.path].name} · ${s.assets.length} projects built · 18 added floors</p>
   <div class="yFinal"><b>${ic('star')} ${count}/18</b><b>${tot(0)-tot(1)}<small>Net exposures avoided</small></b><b>${tot(2)-tot(3)}<small>Road hours regained</small></b></div>
   <table><thead><tr><th>Round</th><th>Growth</th><th>Wet</th><th>Cut h</th><th>Stars</th></tr></thead><tbody>
   ${s.history.map((r,i)=>`<tr><td>${year(i)} · ${chapters[i][1]}</td><td>${d[s.growth[i]].name}</td><td>${r.stats[0]}→${r.stats[1]}</td><td>${r.stats[2]}→${r.stats[3]}</td><td>${sum(r.medals)}/3</td></tr>`).join('')}</tbody></table>
   <small>Unbuilt → Plan · Totals count repeat exposures across six test storms. Each road is checked hourly. These are fictional outcomes.</small>
   <p>${count>=16?'You kept the city connected through most challenges.':'Which decision would you take back?'} Try another climate with the same investments. Compare the blackout year first.</p>
   <div class="gRepeat">${btn('home','replay','Play again','primary')}${btn('save','save','Save record')}</div></article></div>`)
   cue([330,440,554,660,880])
 }

 function choose(cmd){
   const [a,k]=cmd.split('-')
   if(a==='exit'){exit();return}
   if(a==='home'){home();return}
   if(a==='focus'){camera();return}
   if(a==='audio'){audio(true).then(()=>{const b=root.querySelector('[data-year=audio]');if(b){b.innerHTML=ic(audio()?'loud':'silent');b.setAttribute('aria-pressed',audio())}});return}
   if(a==='save'){saveJSON(saveYears(s),'Tideway-'+site+'-'+year(s.turn)+'.json');return}
   if(phase==='menu'){
     if(a==='path'){path=+k;root.querySelectorAll('.yPaths button').forEach((b,i)=>b.setAttribute('aria-pressed',path===i))}
     if(a==='load')$('yearFile').click()
     if(a==='switch'){exit();changeMap('campaign')}
     if(a==='start'&&(!s||confirm('Replace your saved '+location+' campaign? You can save a copy first.'))){s=begin(site,path);load()}
     if(a==='resume'&&s)load()
   }else if(phase==='plan'){
     if(a==='run'){request(false);return}
     if(a==='site'){focus=+k;panel();camera();return}
     if(a==='buy'){s=toggle(s,focus,k);cue([554]);persist();panel(true)}
     if(a==='reset'){s={...s,orders:[]};persist();panel()}
   }else if(phase==='watch'){
     if(a==='skip')results()
     if(a==='pause'){paused=!paused;root.querySelector('[data-year=pause]').innerHTML=ic(paused?'play':'pause')+(paused?'Play':'Pause')}
   }else if(phase==='result'){
     if(a==='site'){focus=+k;compare()}
     if(a==='split'){cut=!cut;sync()}
     if(a==='replay')watch()
     if(a==='retry'){previous=report.stats;plan()}
     if(a==='next'){s=advance(s,report);load()}
   }
 }
 root.onclick=e=>{const b=e.target.closest('[data-year]');if(b)choose(b.dataset.year)}
 root.onchange=async e=>{
   if(e.target.id==='yZone'){
     focus=+e.target.value;s={...s,zone:focus};persist();panel();camera()
   }
   if(e.target.id==='yearFile'){
     const file=e.target.files[0];if(!file)return
     e.target.value=''
     try{
       if(file.size>80000)throw Error()
       const value=restore(JSON.parse(await file.text()),site)
       if(phase!=='menu')return
       if(!value)throw Error()
       if(s&&!confirm('Load this campaign over the current '+location+' save?'))return
       s=value;load()
     }catch{if($('yStatus'))$('yStatus').textContent='Choose a valid campaign JSON for '+location+'. Your current save is unchanged.'}
   }
 }
 root.oninput=e=>{
   if(e.target.id!=='yRange')return
   now=+e.target.value;if(phase==='watch'&&!paused)choose('pause');frame(true)
 }
 return {home,receive,fallback,tick,label,active:()=>!!phase,split:()=>cut,escape:()=>phase==='menu'?exit():home()}
}
