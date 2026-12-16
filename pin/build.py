"""Clip public SAGIS features into Pin Point game coordinates. See DATA.md."""
from fetch import RAW, lon, lat, dx, dz, bounds, step
from shapely.geometry import shape, box, Polygon, LineString
from shapely.affinity import affine_transform
from shapely.geometry.polygon import orient
from shapely import make_valid
from shapely.ops import substring
from pathlib import Path
from PIL import Image
import numpy as np, math, json
extent=box(*bounds)
def features(name):
    d=json.load(open(RAW/(name+'.json')))
    for f in d['features']:
        geom=affine_transform(shape(f['geometry']), [dx,0,0,-dz,-lon*dx,lat*dz])
        yield f['properties'],make_valid(geom).intersection(extent)
def parts(geom,k):
    if geom.is_empty:return
    if geom.geom_type==k:
        yield geom
    elif hasattr(geom,'geoms'):
        for g in geom.geoms:yield from parts(g,k)
def rr(x):
    y=round(x,1)
    return int(y) if y==int(y) else y
def coords(seq):
    p=[]
    for x,z in seq:
        u=[rr(x),rr(z)]
        if not p or p[-1]!=u:p.append(u)
    return p
def rings(geom,minimum=12,simplify=.42):
    for poly in parts(geom,'Polygon'):
        if poly.area<minimum:continue
        if poly.interiors:
            # The viewer consumes exterior rings. Split across a hole so islands
            # inside NHD waterways remain dry instead of being filled with water.
            x=Polygon(poly.interiors[0]).representative_point().x
            for sub in [box(-2401,-2001,x,2401),box(x,-2001,2401,2401)]:
                yield from rings(poly.intersection(sub),minimum,simplify)
            continue
        reduced=orient(poly.simplify(simplify,preserve_topology=True),1)
        p=coords(reduced.exterior.coords)[:-1]
        if len(p)>=3 and Polygon(p).is_valid:
            yield p
        elif simplify>.08:
            yield from rings(poly,minimum,.075)
        else:
            p=[[round(v,3) for v in c] for c in reduced.exterior.coords[:-1]]
            if len(p)>=3 and Polygon(p).is_valid:yield p
image=np.array(Image.open(RAW/'3dep.tif'))
assert image.shape==(221,241) and np.isfinite(image).all() and -50<image.min()<image.max()<100
dem=dict(x=-2400,z=-2000,step=step,w=241,h=221,v=[round(float(v),2) for v in image.ravel()])
buildings=[]
ids=set()
for offset in range(0,5000,1000):
    fname='buildings-'+str(offset)
    for row,geometry in features(fname):
        key=row['OBJECTID']
        assert key not in ids
        ids.add(key)
        for p in rings(geometry):
            area=Polygon(p).area
            # Explicit illustrative low-rise heights prevent downtown defaults.
            h=3.2 if area<55 else 4.5 if area<185 else 5.5 if area<380 else 7.5
            buildings.append(dict(p=p,h=h,n='',k='yes'))
    if not json.load(open(RAW/(fname+'.json'))).get('exceededTransferLimit'):break
else:raise RuntimeError('More buildings than expected')
roads=[];bridges=[]
def road(p,bridge=False):
    points=coords(p.coords)
    if len(points)>1:roads.append(dict(p=points,n=name,k=k,b=bridge,o=row['OneWayCode']=='F'))
for row,geometry in features('roads'):
    if row['RSTATUS']=='INCOMPLETE':continue
    name=row['FULLNAME'].title()
    if name=='Diamond Cswy':name='Diamond Causeway'
    if name=='Pin Point Ave':name='Pin Point Avenue'
    k={'A10':'motorway','A31':'primary','A35':'primary','A63':'motorway_link','A61':'service'}.get(row['RD_CLASS'],'residential')
    for line in parts(geometry,'LineString'):
        if name=='Diamond Causeway' and (line.length>1200 or line.bounds[0]>1600):
            big=line.length>1200
            a,b=(450,900) if big else (120,line.length)
            sub=substring(line,a,b)
            road(substring(line,0,a));road(sub,True)
            if b<line.length:road(substring(line,b,line.length))
            count=math.ceil(sub.length/25)
            deck=[]
            for i in range(count+1):
                t=i/count
                x,z=sub.interpolate(t,normalized=True).coords[0]
                h=(5.2-.44*t+6.3*math.sin(math.pi*t)) if big else (10.8+9.8*math.sin(math.pi*t*.5))
                deck.append([rr(x),rr(h),rr(z)])
            bridges.append(dict(name='Moon River' if big else 'Skidaway River',deck=deck))
        else:road(line)
parks=[]
for row,geometry in features('parks'):
    for p in rings(geometry,20,.8):
        parks.append(dict(n=row['NAME'],p=p))
water=[]
for name in ['water8','water7']:
    for row,geometry in features(name):
        t=row['FType']
        if t not in (390,460):continue
        for p in rings(geometry,20,.65):
            water.append(dict(p=p,k='river' if t==460 else 'pond',n=''))
water.sort(key=lambda w:-Polygon(w['p']).area)
out=dict(origin=[lon,lat],bounds=bounds,buildings=buildings,roads=roads,parks=parks,water=water,paths=[],dem=dem,bridges=bridges)
(RAW.parent/'city.json').write_text(json.dumps(out,separators=(',',':')))
print({k:len(v) for k,v in out.items()})
print('Structures in study',len(ids))
print('water area',sum(Polygon(w['p']).area for w in water if w['k']=='river')/1e6)
print('bridges',[(b['name'],b['deck'][0],b['deck'][-1]) for b in bridges])
