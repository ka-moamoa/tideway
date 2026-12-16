// Exercise campaign progression with compact, deterministic local reports.
// The hydraulic and transport suites cover the production maps separately.
import assert from 'node:assert/strict'
import {advance,begin,projects,restore,rewind,saveYears,toggle} from './src/years.js'
import {gifts,hubs,months,opportunities,places,recovery} from './src/blocks.js'
import {memory,milestone,neighbor,voice} from './src/neighbors.js'
import {lattice,measures} from './src/model.js'

const blocks=[0,1,2].map(i=>({i,x:i*400,z:0,road:{x:i*400,z:0,angle:0}}))
const grid=lattice({dem:{x:-100,z:-100,w:51,h:11,step:20,v:Array(561).fill(4)},water:[],roads:[],buildings:[]})
const cell=i=>grid.cell(blocks[i].x,0)
const layers=s=>measures(grid,projects(blocks,s))
const capacity=(s,i=0)=>Math.round(1000*layers(s).garden[cell(i)])
const block=(wet=0,cut=0,entries=0)=>({wet,cut,entries})
const dry=()=>[block(),block(),block()]
const grant=(i,kind)=>({i,kind})
function report({local=dry(),...other}={}){
  const count=k=>local.reduce((n,b)=>n+b[k],0)
  return {stats:['wet','cut','entries'].flatMap(k=>[count(k),count(k)]),
    rows:local.map(({wet,cut,entries})=>({b:{exposed:wet,cut,newWet:entries}})),
    medals:[[false],[false],[true]],...other}
}
const next=(s,options)=>advance(s,report(options))
const wire=s=>JSON.parse(JSON.stringify(saveYears(s)))
function reload(s){
  const data=wire(s),copy=restore(data,s.site)
  assert.deepEqual(copy,s)
  assert.deepEqual(wire(copy),data)
  return copy
}
function rejects(s,mutate){
  const data=wire(s)
  mutate(data.history)
  assert.equal(restore(data,s.site),null)
}

const start=begin('savannah')
const open=(s,i=0,local=dry())=>new Set(opportunities(s,i,local))
assert.deepEqual(open(start),new Set(['canopy']))
assert.deepEqual(open(start,0,[block(1),block(),block()]),new Set(['canopy','repair']))
for(const kind of ['park','market','hub','repair']){
  assert.throws(()=>next(start,{grant:grant(0,kind)}),/Unavailable/)
}
assert.equal(months(block(1),true),0)
assert.equal(months(block(10,6,2)),8)

// Paying for gardens protects this storm and allows an immediate park.
// A granted grove costs nothing and starts at the next storm.
const paid=toggle(start,0,'garden')
assert.equal(capacity(start),0)
assert.equal(capacity(paid),52)
assert.equal(capacity(paid,1),0)
assert.deepEqual(open(paid),new Set(['park']))
const grove=reload(next(start,{grant:grant(0,'canopy')}))
assert.equal(grove.history[0].spent,0)
assert.equal(grove.bank,9)
assert.equal(capacity(grove),52)
assert.equal(toggle(grove,0,'garden'),grove)
assert.deepEqual(open(grove),new Set(['park']))
assert.equal(places(grove,blocks)[0].kind,'canopy')
const park=reload(next(grove,{grant:grant(0,'park')}))
assert.equal(capacity(park),90)
assert.equal(capacity(next(park)),115)
assert.equal(park.assets.filter(a=>a.type==='garden').length,1)
assert.deepEqual(places(park,blocks).map(x=>x.kind),['park'])
assert.equal(places(next(park),blocks)[0].age,1)
assert.deepEqual(open(park),new Set(['market']))
const plaza=toggle(next(start),0,'plaza')
assert.ok(open(plaza).has('park'))
const withPark=reload(next(plaza,{grant:grant(0,'park')}))
assert.equal(capacity(withPark),90)
assert.equal(Math.round(1000*layers(withPark).store[cell(0)]),140)
assert.ok(open(toggle(park,0,'backup')).has('hub'))
const floating=toggle(next(park),2,'float')
assert.ok(open(floating,2).has('market'))
assert.ok(!open(floating,2,[block(),block(),block(2)]).has('repair'))
assert.ok(open(toggle(start,0,'homes')).has('market'))

// Legacy saves keep their original scores and carry usable investments.
// They have no local block breakdown, grants or emergency ride records.
const legacy={schema:'tideway-campaign/1',site:'pin',path:1,zone:1,growth:[0],
  history:[{stats:[4,1,24,1,1,0],medals:[1,1,1],spent:3,orders:[{i:1,type:'road'}]}],orders:[]}
const old=restore(legacy,'pin')
assert.deepEqual(wire(old),legacy)
assert.equal(old.bank,6)
assert.equal(recovery(old.history[0],0),0)
assert.equal(places(old,blocks,true).length,0)
assert.equal(memory(old,1,0),'Raised road')
assert.equal(memory(old,2,0),'No local record')
assert.ok(voice(old,1))
assert.deepEqual(hubs(reload(next(old,{grant:grant(1,'hub')}))),[1])

for(const site of ['savannah','pin']){
  const first=begin(site)
  const drafts=[]
  function commit(s,zone,options){
    const draft={...s,zone}
    drafts.push(wire(draft))
    return reload(next(draft,options))
  }
  const two=toggle(toggle(first,0,'garden'),1,'road')
  const a=commit(two,0,{grant:grant(0,'park')})
  assert.equal(a.history[0].spent,5)
  assert.equal(a.bank,4)
  assert.equal(capacity(a),90)
  assert.equal(voice(a,0),neighbor(a,0).park)
  assert.ok(milestone(a,0).includes(gifts.park.name))
  assert.ok(!open(a,0).has('hub'))
  assert.ok(open(a,1).has('hub'))
  const b=commit(a,1,{grant:grant(0,'market'),local:[block(3,9),block(),block()],
    ride:{i:1,mode:0,served:12,urgentServed:4,need:72}})
  assert.equal(b.history[1].bonus,1) // Opening credit even after more than six hours cut.
  assert.equal(b.bank,9)
  assert.equal(capacity(b),115)
  assert.ok(!open(b).has('market'))
  assert.ok(voice(b,1).includes('12'))
  const c=commit(b,1,{grant:grant(1,'hub'),crew:2,local:[block(1,6),block(),block()]})
  assert.equal(c.history[2].bonus,1)
  assert.equal(c.bank,14)
  assert.deepEqual(hubs(c),[1])
  assert.ok(!open(c,1).has('hub'))
  assert.match(memory(c,0,2),/Market \+1 credit/)
  assert.match(memory(c,2,2),/Mobile pump/)
  const wet=[block(2,7),block(),block(10,6,2)]
  const d=commit(c,2,{grant:grant(2,'repair'),local:wet,
    ride:{i:1,mode:0,served:16,urgentServed:10,need:78}})
  assert.equal(d.bank,18)
  assert.match(memory(d,0,3),/Market closed/)
  assert.equal(recovery(d.history[3],2),2)
  assert.equal(recovery(d.history[3],0),months(wet[0]))
  assert.equal(layers(c).deck[cell(2)],0)
  assert.equal(Math.round(1000*layers(d).deck[cell(2)]),915)
  assert.ok(!open(d,2,wet).has('repair'))
  assert.ok(open(d,2).has('market'))
  assert.ok(places(d,blocks,true).some(p=>p.i===2&&p.kind==='repair'))
  assert.ok(places(d,blocks).every(p=>p.kind!=='repair'))
  const e=commit(d,0,{grant:grant(2,'market'),local:[block(0,6),block(),block()],
    ride:{i:0,mode:1,served:24,urgentServed:0,need:96}})
  assert.equal(e.history[4].bonus,2)
  assert.equal(e.bank,24)
  assert.equal(open(e,1).size,0)
  const end=commit(e,2,{ride:{i:-1,mode:0,served:0,urgentServed:0,need:105},crew:0})
  assert.equal(end.bank,24)
  assert.equal(end.history[5].bonus,undefined)
  assert.equal(places(end,blocks).filter(p=>p.kind==='market').length,2)
  for(let t=0;t<6;t++)assert.deepEqual(wire(rewind(end,t)),drafts[t])
  const alternate=next(rewind(end,0),{grant:grant(1,'hub')})
  assert.equal(capacity(alternate),52)
  assert.equal(alternate.bank,4)
  assert.deepEqual(hubs(alternate),[1])
  assert.equal(places(alternate,blocks).some(p=>p.kind==='market'),false)
  assert.equal(capacity(end),115) // Rewinding never mutates the saved ending.
  for(const t of [-1,.5,6])assert.equal(rewind(end,t),null)

  // Only purchases and local outcomes are inputs. Discard edited bonus
  // amounts and any unrecognized fields on grants or local reports.
  const edited=wire(end)
  edited.history[1].bonus=999
  edited.history[0].grant.capacity=1000
  edited.history[3].blocks[2].months=-8
  edited.history[2].grant.seats=300
  assert.deepEqual(restore(edited,site),end)
  rejects(end,h=>h[1].blocks.pop())
  rejects(end,h=>h[1].blocks[0].cut=25)
  rejects(end,h=>h[1].stats[3]++)
  rejects(end,h=>h[1].blocks[1].wet=-1)
  rejects(end,h=>h[1].blocks[2]=null)
  rejects(end,h=>delete h[1].blocks)
  rejects(end,h=>h[0].grant.kind='unknown')
  rejects(end,h=>h[0].grant.i=1)
  rejects(end,h=>h[2].grant.i=3)
  rejects(end,h=>h[3].grant=grant(1,'hub'))
  rejects(end,h=>h[5].grant=grant(1,'canopy'))
  rejects(end,h=>h[1].ride.i=4)
  rejects(end,h=>h[1].ride.mode=2)
  rejects(end,h=>h[1].ride.served=73)
  rejects(end,h=>h[1].ride.urgentServed=13)
  rejects(end,h=>h[1].ride.need='72')
  rejects(end,h=>h[4].ride.urgentServed=1)
  rejects(end,h=>h[1].ride.served=25)
  rejects(end,h=>h[1].ride.need++)
  rejects(end,h=>{h[0].blocks[2].entries=1;h[0].stats[5]=1})
  rejects(end,h=>h[5].ride.served=3)
  rejects(end,h=>h[2].ride=h[1].ride)
  console.log(site,'verified six rounds of grants, recovery, resident records, imports and rewinds')
}
