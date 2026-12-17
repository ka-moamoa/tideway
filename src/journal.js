import {lessons,discover} from './discovery.js'
import {archiveNames,stormFor,isEdited} from './storms.js'
import {historyPanel} from './history.js'

// Both maps share the same lesson IDs. Independent keys keep a save in
// another tab from overwriting the whole collection.
const key=id=>'tideway.discovery.v1.'+id
const storms=new Map([
  ...Object.entries(archiveNames),['experiment','Storm experiment'],
  ['coastal','Coastal storm'],['burst','Cloudburst'],['tide','King tide'],
  ['extreme','Major hurricane'],['debby','Debby'],['import','Imported rain'],
  ['adjusted','Adjusted rainfall']
])
function eventLabel(event){
  if(storms.has(event))return storms.get(event)
  const period=/^freq(2|5|10|25|50|100|200|500|1000)$/.exec(event)?.[1]
  return period?Number(period).toLocaleString('en-US')+'-year rain':''
}
function eventName(state){
  const name=state?.preset
  if(typeof name!=='string'||!eventLabel(name))return ''
  if(stormFor(name)&&isEdited(state))return 'experiment'
  if(name.startsWith('freq')&&((state.bound||'inches')!=='inches'||(state.rain??100)!==100))return 'adjusted'
  return name
}
const entities={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}
const escape=text=>text.replace(/[&<>"']/g,c=>entities[c])
function clean(text){
  if(typeof text!=='string'||text.length>400)return ''
  return text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim()
}
function readEntry(id){
  try{
    const raw=globalThis.localStorage?.getItem(key(id))
    if(!raw||raw.length>2500)return
    const data=JSON.parse(raw)
    if(data?.id!==id||!['savannah','pin'].includes(data.site))return
    const why=clean(data.why),tryNext=clean(data.tryNext)
    if(!why||!tryNext)return
    const event=typeof data.event==='string'&&eventLabel(data.event)?data.event:''
    return {id,why,tryNext,site:data.site,event,at:Number.isSafeInteger(data.at)?data.at:0}
  }catch{
    // Some browsers disallow storage for local files. Play still works.
  }
}
const check='<svg aria-hidden="true" viewBox="0 0 20 20" fill="none"><path d="m4 10 4 4 8-8" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const book='<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M10 5C8 3 5 3 2 4v12c3-1 6-1 8 1 2-2 5-2 8-1V4c-3-1-6-1-8 1Zm0 0v12"/></svg>'
function card(lesson,record){
  const {id,title,clue}=lesson
  const location=record?[record.site==='pin'?'Pin Point':'Savannah',eventLabel(record.event)].filter(Boolean).join(' · '):''
  return `<article class="journal-item${record?' earned':''}" data-discovery="${id}">
    <span class="journal-stamp" aria-hidden="true">${record?check:String(lessons.indexOf(lesson)+1).padStart(2,'0')}</span>
    <div><h4>${escape(title)}</h4>
    ${record?`<small>${escape(location)}</small>
      <p>${escape(record.why)}</p>
      <p class="journal-next"><b>Try next</b> ${escape(record.tryNext)}</p>
      <details class="journal-clue"><summary>Original clue</summary><p>${escape(clue)}</p></details>`:`<p>${escape(clue)}</p>`}
    </div></article>`
}

export function newJournal(){
  const entries=new Map()
  let temporary=false
  function load(){
    for(const {id} of lessons){
      if(entries.has(id))continue
      const item=readEntry(id)
      if(item)entries.set(id,item)
    }
  }
  load()
  function record(grid,centers,base,plan,actions,state){
    if(entries.size===lessons.length||!actions?.length)return ''
    const results=discover(grid,centers,base,plan,actions,state)
    if(!results.length)return ''
    load()
    const at=Date.now()
    const site=state?.site==='pin'||grid.pin?'pin':'savannah'
    let first=''
    for(const {id,title,why,tryNext} of results){
      if(entries.has(id))continue
      const item={id,why,tryNext,site,event:eventName(state),at}
      entries.set(id,item)
      first ||= title
      try{globalThis.localStorage.setItem(key(id),JSON.stringify(item))}
      catch{temporary=true}
    }
    return first
  }
  function count(){return entries.size}
  function panel(){
    load()
    const total=lessons.length,n=count()
    const earned=lessons.filter(l=>entries.has(l.id)).sort((a,b)=>entries.get(b.id).at-entries.get(a.id).at)
    const pending=lessons.filter(l=>!entries.has(l.id))
    return `<div class="journal">
      <div class="journal-progress">
        <div><strong>${n} of ${total} found</strong><small>Both maps</small></div>
        <div class="journal-meter" aria-hidden="true">${lessons.map((_,i)=>i<n?'<i class="lit"></i>':'<i></i>').join('')}</div>
        <p>${n===total?'Every discovery is yours. Pick a result and see if it holds in a different storm.':'Try a clue in free build. A discovery appears when the simulation shows the effect.'}</p>
      </div>
      <div class="journal-actions">
        <button class="wide" type="button" data-act="build">Build plan</button>
        <button class="wide" type="button" data-act="history">${book}Local history</button>
      </div>
      ${temporary?'<small class="journal-warning">Storage unavailable. New discoveries will last only until this page reloads.</small>':''}
      ${n?`<h3>What you found</h3>${earned.map(l=>card(l,entries.get(l.id))).join('')}`:''}
      ${pending.length?`<h3>Clues to try</h3>${pending.map(l=>card(l)).join('')}`:''}
      <small class="journal-end">Results describe your first qualifying simulation for each discovery. Local history gives accounts of real events.</small>
    </div>`
  }
  function history(){
    load()
    return `<div class="journal-history">
      <button class="wide" type="button" data-act="journal">${book}Discoveries · ${count()} of ${lessons.length}</button>
      <p>These seven accounts describe real places and events. See how neighbors responded, then ask whose experience is missing from the simulation.</p>
      <button class="wide" type="button" data-act="contextGuide">${book}Climate and community</button>
      ${historyPanel()}
    </div>`
  }
  return {record,panel,history,count}
}
