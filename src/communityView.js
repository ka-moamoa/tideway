import {howToButton} from './howto.js'
import {advance,restore,saveYears,year,additions,projects} from './years.js'
import {opportunities,gifts,has,localRows,recovery,places,parkVolume} from './blocks.js'
import {neighbor,voice,milestone,memory} from './neighbors.js'
import {portrait} from './portraits.js'

const two=n=>String(n).padStart(2,'0')
export const face=(s,i,t=s.turn,concerned=false)=>`<span class="nFace">${portrait(s.site,i,t,concerned)}</span>`
const say=txt=>`<q>${txt}</q>`
export function quote(s,i,ic){
 const p=neighbor(s,i)
 return `<button data-year="story" class="nQuote">${face(s,i)}<span><b>${p.name} ${ic('right')}</b>${say(voice(s,i))}<small>${s.turn?milestone(s,i):'Meet the neighbors'}</small></span></button>`
}
export function busDialog(s,c,btn,ic){
 const short=c.options[0],long=c.options[1]
 return `<article class="nBus surface">
   <div class="gMini">${ic('bus')} ${two(c.hour)}:00 · Evacuation drill</div>
   <h2>${c.title}</h2><p>${c.brief}</p>
   <div class="nRides"><div>One extra bus</div><div>Shuttle <b>${two(short.start)}:00</b></div><div>Coach <b>${two(long.start)}:00</b></div>
   ${c.blocks.map(b=>`<div class="nStop">${face(s,b.i,s.turn,true)}<span>${b.name}<small>${b.need} requests${b.hub?' · +6 seats':''}</small></span></div>${c.options.filter(o=>o.i===b.i).map(o=>btn('ride-'+(o.i*2+o.mode),null,
     o.open?`<b>${o.served} riders</b><small>${o.urgentServed} urgent</small>${o.reopened?'<em>Route restored</em>':''}`:`<b>Route cut</b><small>${o.reason}</small>`,'',o.open?`aria-label="Send ${o.label} to ${b.name} for ${o.served} riders, ${o.urgentServed} urgent"`:'disabled')).join('')}`).join('')}</div>
   <small>Choose one trip. Counts include urgent riders. Each route must reach the map edge on open roads at both hourly checks. Fictional requests.</small>
   <div class="nBottom">${btn('nobus','play','Pass on the bus')}${btn('skip','right','Results')}</div>
 </article>`
}
export function rideResults(s,c,r,btn){
 if(!c)return ''
 const desc=r?`${r.served} picked up · ${r.urgentServed} urgent`:'Extra bus unused'
 return `<div class="nReceipt"><div><b>${desc}</b><small>${r?r.name+' · '+r.label+' · ':''}${c.need-(r?.served||0)} requests left · ${c.urgent-(r?.urgentServed||0)} urgent</small></div>${btn('rebus','bus','Reroute')}</div>`
}

export function yearbook({scene,d,grid,btn,ic,show}){
 let source,curr,report,reading,i=0,t=0,gift=null,works=false,target,selected,calm,anchor,playing=false,elapsed=0,example=false
 function quiet(){
   if(!calm){
     const depth=new Float32Array(grid.N),flow=new Float32Array(grid.N*2)
     const f={hour:0,depth,rain:0,tide:0,flow}
     calm={peak:depth,deck:depth,frames:[f,f]}
   }
   scene.display(calm.frames[0],calm,0,false,calm,null,undefined,12)
   scene.blend(0);scene.setTrips([]);scene.drive(-1);scene.projects([]);scene.split(null)
   document.getElementById('divider').hidden=true
 }
 function start(s,r,focus,demo=false){
   playing=false;anchor=null;reading=!r;source=s;report=r;i=focus;selected=null;t=s.turn+(reading?0:1);gift=null;works=false
   example=demo
   if(example){
     t=0
     const lots=scene.neighborhoods(places(source,d))
     anchor=lots[i]?.lots?.park||lots[i]
     playing=!matchMedia('(prefers-reduced-motion: reduce)').matches
     if(!playing)t=source.turn
     elapsed=0
   }
   if(!reading)select(i)
   quiet();draw()
 }
 function select(j){
   i=j;selected=null;anchor=null
   if(!reading){
     const g=opportunities(source,i,localRows(report.rows))[0]
     gift=g?{i,kind:g}:null
   }
 }
 function camera(){
   const {x,z}=target
   const close=target!==d[i],small=innerWidth<=760&&innerHeight>520
   const dist=close?(small?126:125):(small?366:328)
   const dx=small?dist*.183:Math.min(.31,224/innerWidth)*dist
   scene.fly([x+dx,z+(small?dist*.483:-dx*.38),dist,21,close?39:53],.65)
 }
 function here(){
   return restore({...saveYears(source),history:source.history.slice(0,t),growth:source.growth.slice(0,t),orders:[],zone:i},source.site)
 }
 function draw(){
   const s=source
   curr=reading?here():advance(s,{...report,grant:gift})
   const row=curr.history.at(-1),block=row?.blocks?.[i]
   const monthsDown=recovery(row,i)
   if(!monthsDown)works=false
   scene.projects(!works&&gift?.kind==='repair'?projects(d,curr).filter(p=>p.i===i&&p.type==='homes'):[])
   const stage=places(curr,d,works).map(a=>({...a,visit:true}))
   const lots=scene.neighborhoods(stage)
   const current=lots[i]
   const kind=works?'repair':reading?selected:gift?.kind
   if(reading&&!works&&current&&!anchor)anchor=current.lots?.[kind]||current
   target=current?.lots?.[kind]||anchor||current||d[i]
   scene.growth(additions(d,curr).map(o=>o.j),true)
   const person=neighbor(s,i)
   const local=stage.filter(p=>p.i===i&&p.kind!=='repair')
   const heading=reading?d[i].name+' in '+year(t):'One neighborhood grant'
   const tabs=`<div class="nPeople">${d.map(a=>btn('neighbor-'+a.i,null,face(s,a.i,t)+`<span>${a.name}<small>${neighbor(s,a.i).name.split(' ')[0]}</small></span>`,'',`aria-pressed="${a.i===i}"`)).join('')}</div>`
   const tag=example?'Sample city · Read only':reading?'Neighborhood album':'After the '+year(s.turn)+' storm'
   const changes=local.map(l=>btn('visit-'+l.kind,gifts[l.kind].icon,({market:'Market',park:'Park',canopy:'Grove',hub:'Stop'})[l.kind],'',`aria-label="${gifts[l.kind].name}" aria-pressed="${!works&&target.x===current?.lots?.[l.kind]?.x&&target.z===current?.lots?.[l.kind]?.z}"`)).join('')
   const title=`<div class="gMini">${ic(reading?'book':'sun')} ${tag}</div><h2>${heading}</h2>`
   const who=`<div class="nLetter">${face(s,i,t)}<div><b>${person.name} · ${person.age+t*5}</b><small>${person.role} · Fictional neighbor</small>${say(reading?person.life[t-1]||person.intro:gift?person[gift.kind]:voice(curr,i))}</div></div>`
   const damage=block?`<div class="nRecovery">${ic('hammer')}<span>${block.wet} wet · ${block.cut} h cut · ${monthsDown?monthsDown+' mo repairs':'No downtime'}</span></div>`:''
   const clock=`<div class="nVisit surface">
      ${monthsDown?btn('works','hammer','Repairs','',`aria-pressed="${works}"`):''}
      ${btn('clear','sun',String(year(t)),'',`aria-pressed="${!works}"`)}
      ${reading?changes:''}
    </div>`
   const top=`<div class="gTop">${btn('return','left',example?'Campaign':reading?(s.turn===6?'Review':'Planning'):'Results','surface')}<span class="surface nTown">${d[i].place}</span>${howToButton('campaign','surface')}${btn('wide','expand','Zoom out','surface')}</div>`
   const album=()=>{
     const old=t?voice(curr,i):''
     return `<div class="nYears">${s.turn?btn('lapse',playing?'pause':'play','','',`aria-label="${playing?'Pause':'Play'} neighborhood through the years"`):''}${Array.from({length:s.turn+1},(_,u)=>btn('year-'+u,null,String(year(u)),'',`aria-pressed="${u===t}"`)).join('')}</div>
      ${who}${damage}
      <p>${additions(d,curr).filter(x=>x.i===i).length} added floors${has(curr,i,'park')?' · '+parkVolume(curr,i)+' mm park storage':''}${has(curr,i,'hub')?' · +6 bus seats':''}</p>
      ${old&&old!==person.life[t-1]?`<p>${say(old)}</p>`:''}
      <div class="nRecord">${curr.history.map((h,y)=>`<p><b>${year(y)}</b> ${memory(curr,i,y)}</p>`).reverse().join('')||'<p>Choose a block and try a project. Return here to see how each neighborhood changes.</p>'}</div>`
   }
   const grants=()=>{
     const picks=opportunities(s,i,localRows(report.rows))
     const locked=['park','hub','market'].filter(k=>!picks.includes(k)&&!has(s,i,k))
     return `${who}${damage}<div class="nGifts">${picks.map(k=>btn('fund-'+k,gifts[k].icon,`<span><b>${gifts[k].name}</b><small>${gifts[k].benefit}</small></span>${ic(gift?.kind===k?'check':'circle')}`,'',`aria-pressed="${gift?.kind===k}"`)).join('')||'<p>No new project here yet. Try another block.</p>'}</div>
       ${locked.length?`<details><summary>Unlock more here</summary>${locked.map(k=>`<p>${gifts[k].name} · ${gifts[k].requires}</p>`).join('')}</details>`:''}`
   }
   const actions=reading?`<div class="gRepeat">${btn('return','left',example?'Play your own campaign':s.turn===6?'Back to review':'Back to planning','primary')}</div>`:`<div class="gRepeat">${btn('decline',null,'Skip grant')}${btn('accept','arrow','Fund for '+year(t),'primary',gift?'':'disabled')}</div><small>${gift?gifts[gift.kind].name+' · '+d[i].name+' · ':''}${curr.bank} credits next round${row.bonus?' (+'+row.bonus+' market)':''}</small>`
   show(reading?'story':'grant',top+clock+`<article class="nBook surface">
    <div class="nHead">${title}${reading?'':'<small>Choose one free project across all three blocks. Preview it on the map.</small>'}${tabs}</div>
    <div class="nPages">${reading?album():grants()}</div><div class="gSubmit">${actions}</div></article>`)
   camera()
 }
 function choose(cmd){
   const [a,k]=cmd.split('-')
   if(a==='lapse'){
     playing=!playing;elapsed=0
     if(playing&&t===source.turn){t=0;if(example)selected=null}
     works=false;draw();return
   }
   playing=false
   if(a==='neighbor'){select(+k);works=false}
   else if(a==='year'){t=+k;works=false}
   else if(a==='visit'){selected=k;anchor=null;works=false}
   else if(a==='works'||a==='clear')works=a==='works'
   else if(a==='fund'){gift={i,kind:k};works=false}
   else if(a==='wide'){draw();scene.fly([d[i].x,d[i].z,620,11,60],.6);return}
   else return
   draw()
 }
 function tick(dt){
   if(!playing)return
   elapsed+=dt
   if(elapsed<2.65)return
   elapsed=0;t++
   if(example&&!selected){
     const award=source.history[t-1]?.grant
     if(award?.i===i||t>=source.turn)anchor=null
     if(t>=source.turn&&i===0)selected='park'
   }
   if(t>=source.turn)playing=false
   draw()
 }
 return {start,choose,tick,grant:()=>gift}
}
