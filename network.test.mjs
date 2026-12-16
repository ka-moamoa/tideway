import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createNetwork} from './src/network.js';
const cell = (x,z)=>Math.round(x)+100*Math.round(z);
const h = new Float32Array(10000), lift = new Float32Array(10000);
const net = createNetwork([
  {p:[[0,50],[20,50],[40,50]],n:'Broad'},
  {p:[[20,50],[20,70]],n:'Main'},
  {p:[[20,70],[40,70]],n:'Bridge',b:true},
  {p:[[40,70],[100,70]],k:'footway'},
  {p:[[50,20],[70,20]],n:'Disconnected'},
  {p:[[100,40],[80,40]],o:true,n:'Inbound'},
  {p:[[80,90],[100,90]],o:true,n:'Outbound'}
],cell,[0,0,100,100]);
assert.equal(net.links.length,7); // split Broad, exclude the footway
assert.equal(net.total,5); // no credit for dry-disconnected nodes, exits or inbound-only stubs
assert.equal(net.assess(h,lift).isolated,0);
h[cell(32,70)] = 2; // ignore ground under a bridge
h[cell(12,50)] = .199;
assert.equal(net.assess(h,lift).closed,0);
h[cell(12,50)] = .2;
const result = net.assess(h,lift);
assert.deepEqual([...result.blocked],[1,0,0,0,0,0,0]);
assert.equal(result.isolated,4);
h[cell(92,90)] = .7;
lift[cell(92,90)] = .5;
assert.equal(net.assess(h,lift).isolated,5); // threshold after Float32 roundoff
lift[cell(12,50)] = .1;
assert.equal(net.assess(h,lift).isolated,1);
assert.equal(result.isolated,4);
assert.equal(result.blocked[0],1); // each snapshot owns its flags
const s = net.nearest(23,63);
assert.equal(s.n,'Main');
assert.equal(s.x,20);
assert.equal(s.z,63);
assert.equal(s.angle,Math.PI/2);
assert.equal(net.nearest(38,69).b,true);
assert.equal(net.nearest(38,69,false).b,false);
assert.equal(net.nearest(-1,50).x,0);
const detour = createNetwork([{p:[[0,20],[40,20]]},{p:[[40,20],[100,20]]}],cell,[0,0,100,100]);
h[cell(12,20)] = .4;
assert.equal(detour.assess(h,lift).isolated,0);
h[cell(48,20)] = .4;
assert.equal(detour.assess(h,lift).isolated,1);
console.log('Road graph tests passed.');
const file = process.argv[2] || new URL('./data/city.json',import.meta.url);
if (process.argv[2] || existsSync(file)) {
  const {roads} = JSON.parse(readFileSync(file,'utf8'));
  const index = (x,z)=>Math.max(0,Math.min(240,Math.round((x+2400)/20))) +
    Math.max(0,Math.min(220,Math.round((z+2000)/20)))*241;
  const graph = createNetwork(roads,index);
  const water = new Float32Array(241*221), deck = new Float32Array(water.length);
  assert(graph.total > 0);
  assert(graph.exits.length > 0);
  assert.equal(graph.assess(water,deck).isolated,0);
  for(let i=0;i<water.length;i++) water[i] = i%17===3 ? .35 : 0;
  const start = performance.now();
  let snap;
  for(let k=0;k<50;k++) snap=graph.assess(water,deck);
  assert(snap.closed>0 && snap.isolated>0 && snap.isolated<=snap.total);
  console.log({links:graph.links.length,exits:graph.exits.length,total:snap.total,
    isolated:snap.isolated,closed:snap.closed,msFor50:Math.round(performance.now()-start)});
}
