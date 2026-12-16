// Fictional civic projects. Every unlock is reconstructed from the local
// campaign log. None of these rules assigns values to real people or land.
export const gifts={
 canopy:{name:'Pocket grove',icon:'sprout',benefit:'Plant a rain garden. Hold up to 52 mm and unlock a park.',requires:'Start a garden here'},
 park:{name:'Rain park',icon:'trees',benefit:'Expand garden storage to 90 mm, then 115 mm after five more years.',requires:'Plant a garden or build a plaza'},
 hub:{name:'Solar shuttle stop',icon:'bus',benefit:'Add six seats when the extra bus picks up here, even in a blackout.',requires:'Raise a road or power a pump microgrid'},
 market:{name:'Saturday market',icon:'park',benefit:'Earn 1 credit on opening and another after each storm with ≤6 road hours lost here.',requires:'Open a rain park or raise entries'},
 repair:{name:'Rebuild together',icon:'home',benefit:'Cut repairs by up to six months and raise entries for future storms.',requires:'After flooding, before raising entries'}
}
export const awarded=(s,i,kind)=>s.history.findIndex(h=>h.grant?.i===i&&h.grant.kind===kind)
export const has=(s,i,kind)=>awarded(s,i,kind)>=0
export const hubs=s=>[0,1,2].filter(i=>has(s,i,'hub'))
export function localRows(rows){
 return rows.map(({b})=>({wet:b.exposed,cut:b.cut,entries:b.newWet,...(b.stored?{stored:b.stored}:{})}))
}
export function opportunities(s,i,blocks){
 const built=type=>[...s.assets,...s.orders].some(a=>a.i===i&&a.type===type)
 const park=has(s,i,'park'),raised=built('homes')||built('float')
 const picks=[]
 if(!park&&(built('garden')||built('plaza')))picks.push('park')
 if(!has(s,i,'hub')&&(built('road')||built('backup')))picks.push('hub')
 if(!has(s,i,'market')&&(raised||park))picks.push('market')
 if(!raised&&blocks?.[i]?.wet>0)picks.push('repair')
 if(!built('garden')&&!park)picks.push('canopy')
 return s.turn>=5?[]:picks
}
export function afterGrant(s,assets,grant){
 if(!grant)return assets
 const {i,kind}=grant
 const type=kind==='repair'?'homes':['canopy','park'].includes(kind)?'garden':null
 return type&&!assets.some(a=>a.i===i&&a.type===type)?assets.concat({i,type,stamp:s.turn}):assets
}
export function proceeds(s,blocks,grant){
 if(!blocks||s.turn>=5)return 0
 return Number(grant?.kind==='market')+blocks.filter((b,i)=>has(s,i,'market')&&b.cut<=6).length
}
// A game clock for showing downtime. No household recovery estimates.
export function months(b,repair=false){
 if(!b)return 0
 return Math.max(0,(b.wet?2+Math.min(8,Math.ceil(b.wet/5)):0)+Math.ceil(b.cut/4)+Math.min(6,b.entries)-(repair?6:0))
}
export function recovery(row,i){
 return months(row?.blocks?.[i],row?.grant?.kind==='repair'&&row.grant.i===i)
}
export function places(s,d,works=false){
 return d.flatMap(({x,z,i})=>{
   const lot=(kind,t)=>({i,x,z,kind,age:Math.max(0,s.turn-1-t)})
   const result=[]
   const garden=s.assets.find(a=>a.i===i&&a.type==='garden')
   if(garden&&!has(s,i,'park'))result.push(lot('canopy',garden.stamp))
   s.history.forEach((h,t)=>{
     const g=h.grant
     if(g?.i===i&&['market','park','hub'].includes(g.kind))result.push(lot(g.kind,t))
   })
   if(works&&recovery(s.history.at(-1),i)>0)result.push(lot('repair',s.turn-1))
   return result
 })
}
export function parkVolume(s,i){
 const t=awarded(s,i,'park')
 return t<0?52:s.turn===t+1?90:115
}
export function validBlocks(list,stats,s){
 const growth=s.growth.concat(s.zone)
 if(!Array.isArray(list)||list.length!==3)return false
 if(list.some(b=>b?.stored!==undefined&&(!Number.isInteger(b.stored)||b.stored<=0||b.stored>100000)))return false
 return ['wet','cut','entries'].every((k,n)=>list.every((b,i)=>b&&b.entries<=b.wet&&b.entries<=3*growth.filter(j=>j===i).length&&Number.isInteger(b[k])&&b[k]>=0&&b[k]<=[10000,24,3*growth.length][n])&&
  list.reduce((a,b)=>a+b[k],0)===stats[n*2+1])
}
