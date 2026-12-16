// All positions, depths and deck lifts are in metres. No rendering dependencies.
const ROAD_LIMIT = 0.20;
const OTHER_MODES = new Set(['footway', 'steps', 'path', 'cycleway', 'pedestrian',
  'bridleway', 'construction', 'proposed', 'corridor', 'platform', 'track']);
const key = ([x,z]) => x + ',' + z;

// The Savannah road excerpt is clipped to this rectangle. Supplying the actual
// crop is essential: the northernmost street needn't reach the north edge.
export function createNetwork(roads, cell, bounds = [-2400, -2000, 2400, 2400]) {
  const [west,north,east,south] = bounds;
  const paths = roads.filter(r => r.p?.length >= 2 && !OTHER_MODES.has(r.k));
  const encountered = new Set(), junction = new Set();
  for (const {p} of paths) {
    for (let i = 0; i < p.length; i++) {
      const s = key(p[i]);
      if (!i || i === p.length - 1 || encountered.has(s)) junction.add(s);
      encountered.add(s);
    }
  }

  const ids = new Map(), nodes = [], links = [], incoming = [], exits = [];
  function node(point) {
    const s = key(point);
    if (ids.has(s)) return ids.get(s);
    const id = nodes.length;
    const [x,z] = point;
    const exit = x <= west + 0.1 || x >= east - 0.1 || z <= north + 0.1 || z >= south - 0.1;
    nodes.push({x,z,exit});
    ids.set(s,id);
    if (exit) exits.push(id);
    incoming.push([]);
    return id;
  }

  // Record each distinct grid cell visited by a link only once. Segments
  // shorter than 4 m still include both endpoints and every bend.
  function sample(p) {
    const indices = new Set([cell(...p[0])]);
    for (let i=1; i<p.length; i++) {
      const [x,z] = p[i-1], dx = p[i][0]-x, dz = p[i][1]-z;
      const steps = Math.max(1, Math.ceil(Math.hypot(dx,dz)/4));
      for (let j=1; j<=steps; j++) indices.add(cell(x+dx*j/steps,z+dz*j/steps));
    }
    return Uint32Array.from(indices);
  }

  for (const road of paths) {
    const {p, b, o} = road;
    let start = 0;
    for (let end=1; end<p.length; end++) {
      if (!junction.has(key(p[end]))) continue;
      const line = p.slice(start, end+1);
      start = end;
      const a = node(line[0]), d = node(line[line.length-1]);
      if (a===d && line.length===2) continue;
      const id = links.length;
      links.push({...road, p:line, n:road.n || 'Unnamed road', b:!!b,
                  from:a, to:d, cells:b ? null : sample(line)});
      // Reverse search from the perimeter computes all possible origins.
      incoming[d].push(id,a);
      if (!o) incoming[a].push(id,d);
    }
  }

  const queue = new Uint32Array(nodes.length);
  function reachable(blocked) {
    const seen = new Uint8Array(nodes.length);
    let count = 0;
    for (const node of exits) { seen[node] = 1; queue[count++] = node; }
    for (let head = 0; head < count; head++) {
      const list = incoming[queue[head]];
      for (let i=0; i<list.length; i+=2) {
        const candidate = list[i+1];
        if (!blocked[list[i]] && !seen[candidate]) {
          seen[candidate] = 1;
          queue[count++] = candidate;
        }
      }
    }
    return seen;
  }

  const dry = reachable(new Uint8Array(links.length));
  const total = dry.reduce((sum,value)=>sum+value,0) - exits.length;
  function assess(depth, lift, noBridges=false, debris) {
    const blocked = new Uint8Array(links.length);
    let closed = 0;
    for (let i = 0; i < links.length; i++) {
      const cells = links[i].cells;
      if (!cells) {
        // Unmeasured deck height. Only block for an explicit sensitivity test.
        if (noBridges) {blocked[i]=1; closed++}
        continue
      }
      for (let j=0; j<cells.length; j++) {
        const index = cells[j];
        if (depth[index] - (lift ? lift[index] : 0) >= ROAD_LIMIT - 1e-7) {
          blocked[i] = 1;
          closed++;
          break;
        }
      }
    }
    // Combine closures before testing routes. Keep the mask binary for the
    // renderer. If water and a tree share a link it still counts only once.
    const floodClosed=closed;
    const trees=debris?.map(tree=>({...tree,flooded:!!blocked[tree.link]}));
    if (trees) for (const {link} of trees) {
      if(!blocked[link]){blocked[link]=1;closed++}
    }
    const open = closed ? reachable(blocked) : dry;
    const lost = [];
    for (let i=0; i<nodes.length; i++) if (dry[i]&&!open[i]) lost.push(i);
    return {blocked, isolated:lost.length, lost:Uint32Array.from(lost), total, closed,
      ...(trees?{trees,floodClosed}:{})};
  }

  // Exact nearest point on the polyline, including the clamped segment ends.
  function nearest(x,z,includeBridges=true) {
    let best = Infinity, result = null;
    for (let i=0; i<links.length; i++) {
      const {p,n,b} = links[i];
      if (b && !includeBridges) continue;
      for (let j=1; j<p.length; j++) {
        const x0=p[j-1][0], z0=p[j-1][1], dx=p[j][0]-x0, dz=p[j][1]-z0;
        const len2 = dx*dx + dz*dz;
        if (!len2) continue;
        const t = Math.max(0,Math.min(1,((x-x0)*dx+(z-z0)*dz)/len2));
        const u = x0+t*dx, v = z0+t*dz, dist2 = (u-x)**2 + (v-z)**2;
        if (dist2 < best) {
          best = dist2;
          result = {x:u, z:v, n, b, link:i, angle:Math.atan2(dz,dx), distance:Math.sqrt(best)};
        }
      }
    }
    return result;
  }
  return {links,nodes,exits,assess,nearest,total,dry,threshold:ROAD_LIMIT};
}
