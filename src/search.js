// All lookups stay within the bundled study area. Never estimate a house
// number by treating an entire street as an address match.
const abbreviations = {
 north:'n',south:'s',east:'e',west:'w',street:'st',streets:'st',avenue:'ave',
 boulevard:'blvd',drive:'dr',road:'rd',place:'pl',lane:'ln',court:'ct',
 parkway:'pkwy',highway:'hwy',terrace:'ter',circle:'cir',square:'sq',
 saint:'st',junior:'jr',mlk:'martin luther king',first:'1st',second:'2nd',third:'3rd'
}
export function normalize(text){
 return text.normalize('NFD').toLowerCase().replace(/[’']/g,'').replace(/[.]/g,'')
  .replace(/[^a-z0-9]+/g,' ').trim().split(' ').map(w=>abbreviations[w]||w).join(' ')
}
const locationSuffix=/\s+(?:savannah(?: (?:georgia|ga))?|ga|georgia)(?: \d{5}(?: \d{4})?)?(?: usa)?$/
const score=(key,query,tokens)=>{
 if(query===key)return 0
 if(key.startsWith(query+' '))return 1
 if(key.startsWith(query))return 2
 if((' '+key).includes(' '+query))return 3
 return tokens.every(w=>(' '+key).includes(' '+w))?4:Infinity
}
function dataset(rows){
 return rows.map(([name,kind,x,z,d,alias=''])=>({name,kind,x,z,d,key:normalize(name),alias:normalize(alias)}))
}
export function searchIndex(places,addresses,roads){
 const poi=dataset(places)
 const byName=new Map()
 for(const road of roads){
   if(!road.n||road.p.length<2)continue
   if(!byName.has(road.n))byName.set(road.n,[])
   byName.get(road.n).push(...road.p)
 }
 const streets=dataset(Array.from(byName,([name,pts])=>{
   const [cx,cz]=pts.reduce(([x,z],[a,b])=>[x+a/pts.length,z+b/pts.length],[0,0])
   const delta=([x,z])=>(x-cx)**2+(z-cz)**2
   const [x,z]=pts.reduce((p,q)=>delta(p)<delta(q)?p:q)
   return [name,'Street',x,z,725]
 })).filter(st=>!poi.some(place=>place.key===st.key))
 const houses=dataset(addresses.map(([name,x,z])=>[name,'Address',x,z,320]))
 const byNumber=new Map()
 for(const h of houses){
   let k=h.key.split(' ')[0]
   if(!byNumber.has(k))byNumber.set(k,[])
   byNumber.get(k).push(h)
 }
 function find(value,filter='All'){
   let q=normalize(value)
   const numeric=/^\d/.test(q)&&!/^\d+(?:st|nd|rd|th)\b/.test(q)
   if(numeric)q=q.replace(locationSuffix,'').replace(/ \d{5}( \d{4})?$/,'').replace(/ (unit|apt|ste|suite|floor) .*/,'')
   if(!q){
     const list=filter==='All'?poi:poi.filter(p=>p.kind===filter)
     return filter==='All'?list:list.slice().sort((a,b)=>a.name.localeCompare(b.name))
   }
   const tokens=q.split(' '),matches=[]
   function collect(list,bias){
     for(const item of list){
       let rank=score(item.key,q,tokens)
       if(item.alias)rank=Math.min(rank,score(item.alias,q,tokens)+.4)
       if(Number.isFinite(rank))matches.push([item,rank+bias])
     }
   }
   if(numeric){
     const numberRows=tokens.length>1?byNumber.get(tokens[0])||[]:houses.filter(h=>h.key.startsWith(tokens[0]))
     collect(numberRows,0)
   }else{
     collect(poi,0)
     collect(streets,.5)
   }
   return matches.sort(([a,i],[b,j])=>i-j||a.name.length-b.name.length||a.name.localeCompare(b.name)).slice(0,40).map(p=>p[0])
 }
 return {find,count:houses.length}
}
