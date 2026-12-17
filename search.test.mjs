import assert from 'node:assert/strict'
import {searchIndex} from './src/search.js'
import geo from './data/city.json' with {type:'json'}
import places from './data/places.json' with {type:'json'}
import addresses from './data/addresses.json' with {type:'json'}
const index=searchIndex(places,addresses,geo.roads)
assert.ok(index.count>8000)
for(const [q,expected] of [
 ['2 East Bay Street, Savannah GA 31401','2 E Bay St'],['222 E Harris St','222 E Harris St'],
 ['chatham sq','Chatham Square'],['city hall','Savannah City Hall'],['Drayton','Drayton Street'],
 ['123 west gordon street, savannah, georgia','123 W Gordon St'],['Forsyth','Forsyth Park'],
 ['Forsyth fountain','Forsyth Park Fountain']
])assert.equal(index.find(q)[0].name,expected)
assert.equal(index.find('9999999 Bull St').length,0)
for(const [name,x,z] of addresses){
 assert.ok(x>=-2400&&x<=2400&&z>=-2000&&z<=2400)
 assert.ok(index.find(name).some(p=>p.name===name),name)
}
for(const [name,kind,x,z] of places){
 assert.ok(x>=-2400&&x<=2400&&z>=-2000&&z<=2400)
 assert.ok(index.find(name).some(p=>p.name===name),name)
}
assert.equal(index.find('','Square').length,22)
console.log('Verified',addresses.length,'addresses and',places.length,'navigation anchors.')
