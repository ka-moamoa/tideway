"""Build the downtown teaching extract in projected local metres."""
from collections import Counter
import json
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from shapely import make_valid
from shapely.geometry import box, Polygon, LineString
from shapely.ops import polygonize, unary_union
from shapely.geometry.polygon import orient

from fetch import RAW, lon, lat, dx, dz, bounds, step

extent=box(*bounds)
data=json.loads((RAW/'osm.json').read_text())
assert 'remark' not in data, 'Overpass returned a partial extract'
elements=data['elements']

def xy(e):
    return [((p['lon']-lon)*dx,(lat-p['lat'])*dz) for p in e['geometry']]

def parts(geometry, type_name):
    if geometry.is_empty:
        return
    if geometry.geom_type == type_name:
        yield geometry
    elif hasattr(geometry,'geoms'):
        for group in geometry.geoms:
            yield from parts(group,type_name)

def coords(seq):
    result=[]
    for x,z in seq:
        xx,zz=round(x,1),round(z,1)
        point=[int(xx) if int(xx)==xx else xx,int(zz) if int(zz)==zz else zz]
        if not result or result[-1]!=point:
            result.append(point)
    return result

def ring(poly):
    if not poly.is_valid:
        poly=make_valid(poly)
    clipped=poly.intersection(extent)
    for sub in parts(clipped,'Polygon'):
        if sub.area < 12:
            continue
        simplified=orient(sub.simplify(0.6,preserve_topology=True),sign=1)
        p=coords(simplified.exterior.coords)[:-1]
        if len(p)>=3 and Polygon(p).is_valid:
            yield p

def h_value(t):
    for key,multiplier in [('height',1),('building:levels',3.5)]:
        try:
            value=multiplier*float(t.get(key,'').replace(' m',''))
            if 1<=value<=100 and (key!="building:levels" or value<=63):
                return round(value,1)
        except ValueError:
            pass
    return 0

augmented = '--heights' in sys.argv
estimates = json.loads((RAW/'overture-heights.json').read_text()) if augmented else {}
buildings=[]
roads=[]
parks=[]
water=[]
paths=[]
for el in elements:
    t=el.get('tags',{})
    n=t.get('name','')
    if el['type']=='relation' and t.get('water')=='river':
        groups={}
        for role in ['outer','inner']:
            lines=[LineString(xy(m)) for m in el['members'] if m['role']==role and 'geometry' in m]
            groups[role]=unary_union(list(polygonize(lines))).intersection(extent)
        body=groups['outer'].difference(groups['inner'])
        for p in ring(body):
            water.append(dict(p=p,n='Savannah River' if max(pt[1] for pt in p)>-100 else 'Back River',k='river'))
        continue
    if el['type']!='way' or not el.get('geometry'):
        continue
    points=xy(el)
    if 'highway' in t:
        k=t['highway']
        pedestrian=k in ('footway','path','pedestrian','cycleway','steps')
        if k not in ('motorway','motorway_link','trunk','trunk_link','primary','primary_link','secondary','secondary_link','tertiary','tertiary_link','residential','unclassified','service','living_street') and not pedestrian:
            continue
        if t.get('area')=='yes' or t.get('access') in ('private','no','customers','permit') or t.get('motor_vehicle') in ('private','no','permit'):
            continue
        if t.get('service') in ('parking_aisle','driveway','drive-through','slipway') or t.get('footway') in ('sidewalk','crossing','traffic_island','access_aisle'):
            continue
        if t.get('oneway')=='-1':
            points.reverse()
        oneway=t.get('oneway') in ('yes','1','true','-1') or (t.get('oneway')!='no' and (t.get('junction')=='roundabout' or k=='motorway'))
        for line in parts(LineString(points).intersection(extent),'LineString'):
            p=coords(line.coords)
            if len(p)>=2:
                (paths if pedestrian else roads).append(dict(p=p,n=n,k=k,b=t.get('bridge','no')!='no',o=oneway))
    if len(points)<4 or points[0]!=points[-1]:
        continue
    if 'building' in t and t['building'] not in ('no','roof','construction','carport') and t.get('tower:type')!='bridge':
        for p in ring(Polygon(points)):
            buildings.append(dict(p=p,h=h_value(t) or estimates.get(str(el["id"]),0),n=n,k=t['building']))
    elif t.get('leisure')=='park':
        for p in ring(Polygon(points)):
            parks.append(dict(p=p,n=n))
    elif t.get('natural')=='water':
        for p in ring(Polygon(points)):
            water.append(dict(p=p,n=n,k='pond'))
water.sort(key=lambda w:-Polygon(w['p']).area)
img=Image.open(RAW/'3dep.tif')
assert img.mode=='F' and img.size==(241,221)
heights=np.array(img)
assert np.isfinite(heights).all() and -50<heights.min()<heights.max()<100
dem=dict(x=bounds[0],z=bounds[1],step=step,w=img.width,h=img.height,v=[round(float(a),2) for a in heights.ravel()])
result=dict(origin=[lon,lat],bounds=bounds,buildings=buildings,roads=roads,parks=parks,water=water,paths=paths,dem=dem)
out=RAW.parent/('savannah-height.json' if augmented else 'savannah.json')
out.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')))
print(out,out.stat().st_size,{k:len(result[k]) for k in ['buildings','roads','parks','water','paths']})
print('height assigned',sum(bool(b['h']) for b in buildings))
print(Counter(r['k'] for r in roads))
print([(a['n'],[round(v) for v in Polygon(a['p']).bounds]) for a in water[:3]])
