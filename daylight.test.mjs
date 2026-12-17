import assert from 'node:assert/strict'
import {daylight,dial,localHour,wrapHour} from './src/daylight.js'
import {streetRhythm} from './src/rhythm.js'
import {archive,localClock} from './src/storms.js'

for(const storm of archive)for(let h=0;h<=24;h+=.25){
 assert.equal(dial(localHour(storm.initUtc,h)),localClock(storm,h))
}
assert.equal(localHour('2024-03-10T06:00:00Z',1),3) // skips 02:00
assert.equal(localHour('2024-11-03T05:00:00Z',1),1) // repeats 01:00
assert.equal(localHour('2024-08-05T12:00:00Z',0),8)
assert.equal(localHour('2024-12-05T12:00:00Z',0),7)
assert.equal(wrapHour(-2),22)
assert.equal(dial(24),'00:00')
assert.equal(dial(19.25),'19:15')
assert.equal(localHour(null,3.5),3.5)
assert.equal(daylight(13).sun,1)
assert.equal(daylight(13).lamps,0)
assert.equal(daylight(23).lamps,1)
assert.ok(daylight(21).home>daylight(3).home)
assert.ok(daylight(6.5).rim>.9&&daylight(19.5).rim>.9)
assert.deepEqual(daylight(0),daylight(24))
for(let minute=0;minute<1440;minute++){
 const h=minute/60,now=daylight(h),next=daylight(h+1/60)
 for(const [k,v] of Object.entries(now)){
   assert.ok(v>=0&&v<=1)
   assert.ok(Math.abs(v-next[k])<.03)
 }
}
assert.ok(streetRhythm(8).cars>streetRhythm(3).cars*5)
console.log('Savannah clock, archive timestamps, daylight transitions and midnight wrap passed.')
