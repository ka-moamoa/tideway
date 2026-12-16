# Community context in Tideway

A workshop can begin at a familiar gathering place. Ask participants which trips, homes, businesses, cultural resources or services they want a plan to protect. Test the plan under the same rainfall, tide, maintenance and power assumptions at several places. Check where water gets deeper or road access changes for the worse. Invite residents to flag missing drains, unmodeled barriers and map errors. Write down disagreements and the information needed to test them.

Historical lending grades and income estimates describe different places and times. Neither is a flood observation, a measure of infrastructure condition, a causal estimate of harm, or an attribute of a particular resident. Do not use these data to set evacuation priorities, infer occupancy, rank residents or score how much a human life is worth.

## Follow a plan through a failure

1. Open **Community** and choose a focus. Take a note under **Resident priorities**. Keep the note anonymous and choose **Save plan & note** before switching maps.
2. Select **Redlining** downtown or **Income** on either map. The figures beside the focus describe its location. The **Who benefits** table covers the entire active map. It counts footprints exposed in the baseline, those spared by the plan, and those newly exposed at any five-minute step. The two groups can overlap. A blank area does not establish that residents there need less help.
3. Open **Stress test**. Select **No power**, **Clogged**, **Both** or **Bridges** and choose **Run failure test**. The Failure column applies the selected changes to your plan. Compare it to the Plan column. One building exposed for four hours adds four building-hours. Four buildings exposed for an hour each give the same total. Check both the number of buildings and how long they were exposed.
4. Ask which service failed first. The local counts cover 300 m around the focus. Road hours cut and longest cut describe just the nearest mapped link. A zero change might mean a link was already lost, or there was no powered project here. Look for an unassessed bridge or a missing connection before interpreting the result.

## Where the workshop starts

[The Harambee House / Citizens for Environmental Justice](https://theharambeehouse.net/contact/) lists 1115 Habersham Street, Savannah. The marker uses the approximate [SAGIS parcel location](ADDRESSES.md). Other anchors use [public place and neighborhood viewpoints](PLACES.md). The questions attached to these places were written for this exercise. Selecting an organization or a site does not imply it endorses these scenarios or operates an emergency facility.

| Public viewpoint | Historical HOLC area at the point | HUD block group at the point | Low- and moderate-income share | Published margin |
| --- | --- | --- | ---: | ---: |
| The Harambee House | C14 | 130510113002 | 58.3% | ±15.0 points |
| Yamacraw Village | D16 | 130510117003 | 94.9% | ±6.9 points |
| Beach Institute African American Cultural Center | D20 | 130510011001 | 59.1% | ±12.4 points |
| Pin Point Heritage Museum | Outside this HOLC extract | 130510110071 | 41.1% | ±33.8 points |

An anchor is one point inside a larger census block group. The figures refer to the **whole block group in 2016–2020**. They do not describe an institution, an entire neighborhood, today's population, a set of flooded houses or people within a project circle. In particular, the wide margin around the Pin Point estimate makes a simple above-or-below threshold especially misleading. Groups crossing the map edge retain their published percentages. A route that leaves the study area can remain flooded beyond its boundary.

## Historical lending geography

The Home Owners’ Loan Corporation (HOLC) map of Savannah recorded racialized mortgage classifications. Grade D indicates a redlined area. Other grades do not rule out discriminatory lending or disinvestment. Historian [Todd Michney’s discussion of Savannah and Carver Heights](https://www.hnn.us/article/the-odd-place-of-one-savannah-neighborhood-in-the-) and the [City of Savannah’s cultural landscape analysis](https://www.savannahga.gov/DocumentCenter/View/30329/Cultural-Landscape-Analysis-for-the-Civic-Legacy-Project?bidId=) identify the map as 1936. The archive filename itself leaves the year unspecified.

**Spatial data credit and reuse.** Robert K. Nelson, LaDale Winling, Richard Marciano, Nathan Connolly and collaborators, [Mapping Inequality — Redlining in New Deal America](https://dsl.richmond.edu/panorama/redlining/data), Digital Scholarship Lab, University of Richmond. The [digitized Savannah polygons](https://dsl.richmond.edu/panorama/redlining/static/citiesData/GASavannah19XX/geojson.json) are adapted here under [CC BY-NC 2.5](https://creativecommons.org/licenses/by-nc/2.5/). They were reprojected, clipped, rounded and filtered for this educational exercise. Keep this attribution and license with the adapted layer. Before commercial use, obtain separate permission or replace the layer and its derived anchor grades. The historical scans are a distinct public-domain source. The overlay here uses the researchers’ digitized data.

There are 17 residential zones across 19 clipped polygons, including seven grade-D zones, in the downtown extract. Commercial class E and areas without residential grades are omitted. Pin Point lies outside these historical polygons. An uncolored location means that this layer supplies no residential grade there. Street alignments and land uses can change substantially over nine decades. Overlay boundaries are approximate.

## Income context and uncertainty

The [HUD low- and moderate-income block group dataset](https://www.arcgis.com/home/item.html?id=09eceb08d95d429dae9f88fe39826bf1) credits the US Department of Housing and Urban Development and US Census Bureau. These estimates use the 2016–2020 American Community Survey special tabulations. All queried records report the vintage as `ACS 2020-2016`, consistent with the [HUD item metadata](https://www.arcgis.com/sharing/rest/content/items/09eceb08d95d429dae9f88fe39826bf1?f=pjson). The generic [service description](https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/LOW_MOD_INCOME_BY_BG/FeatureServer/0) still mentions 2011–2015. Check the record-level vintage before refreshing the extract.

- `pct` is 100 times the published `Lowmod_pct`, the share of people in HUD’s estimation universe who meet low- or moderate-income criteria. `moe` is the published `MOE_LOWMOD_PCT` in percentage points. Show the margin wherever the percentage is discussed.
- `lowPct` is 100 times `Low` divided by `Lowmoduniv`, rounded to one decimal place. This narrower low-income share has no separate margin in the extract. Do not transfer the combined margin to that share. The [HUD program](https://www.hudexchange.info/programs/acs-low-mod-summary-data/) uses income limits related to local median income and household size.
- A 51% combined-share screen can help identify places for a discussion about community development. It does not establish grant eligibility, validate a project or identify the economic circumstances of any individual. Margins may span that screen.
- The downtown footprint intersects 38 block groups. One has zero people in the estimation universe and is encoded as missing. Pin Point intersects 11 groups in 12 polygon parts. Count each unique geographic identifier once. No counts are allocated to buildings, partial polygons or project areas.

## Reproduction

The independent layer collections are in `data/community.json`. Each `p` is an exterior ring in game metres east and south, with the closing edge implied. A multipart area repeats the source identifier across its pieces. Anchor questions are editable workshop prompts. The underlying geographic data remain with their original providers. Neighborhood and landmark coordinates retain the [map credits](PLACES.md).

The snapshot was retrieved on December 15, 2026. The following script can run from the app source root with Python 3, curl and Shapely 2.0.7. Use a fresh working copy or compare its output before replacing the bundled file. The services can change.

```python
"""Extract the downtown and Pin Point public context layers. No flood parameters."""
from pathlib import Path
import json,re
from shapely.geometry import Point, Polygon, shape,box
from shapely.affinity import affine_transform
from shapely import make_valid
from collections import Counter
import subprocess
from tempfile import TemporaryDirectory
tmp=TemporaryDirectory()
outdir=Path(tmp.name)
def get(filename,url,params=None):
    args=['curl','-fsSLG',url,'-o',str(outdir/filename)]
    for k,v in (params or {}).items():
        args.extend(['--data-urlencode',k+'='+v])
    subprocess.run(args,check=True)
get('holc.json','https://dsl.richmond.edu/panorama/redlining/static/citiesData/GASavannah19XX/geojson.json')
url='https://services.arcgis.com/VTyQ9soqVukalItT/arcgis/rest/services/LOW_MOD_INCOME_BY_BG/FeatureServer/0/query'
for file,bounds in [('areas.geojson','-81.119,32.055,-81.064,32.098'),('pin.geojson','-81.118,31.932,-81.063,31.976')]:
    get(file,url,dict(geometry=bounds,geometryType='esriGeometryEnvelope',inSR='4326',where='1=1',outSR='4326',returnGeometry='true',outFields='*',f='geojson'))
from shapely.ops import unary_union
root=Path('data')
extent=box(-2400,-2000,2400,2400)
sav=(-81.0912,32.0785,94412.51,110888.16)
pin=(-81.0902,31.956,94538.20673315838,110886.02024894585)
def polys(g):
 if g.is_empty or g.area<1:return
 if g.geom_type=='Polygon':
  assert not g.interiors
  yield g
 else:
  for f in g.geoms:yield from polys(f)
def layer(file,proj,is_holc=False):
 lon,lat,dx,dz=proj
 out=[]
 for row in json.load(open(outdir/file))['features']:
  p=row['properties']
  if is_holc:
   if not p['residential'] or p['grade'] not in ('A','B','C','D'): continue
   rec=dict(id=p['label'],name='HOLC area '+p['label'],grade=p['grade'])
  else:
   assert p['Source']=='ACS 2020-2016'
   n=lambda key:int(p[key].replace(',',''))
   total=n('Lowmoduniv')
   assert n('Low')<=n('Lowmod')<=total
   moe=re.search(r'(\d+(?:\.\d+)?)%',p['MOE_LOWMOD_PCT'])
   rec=dict(id=p['GEOID'],name=p['geoname'].split(', Chatham')[0],pct=round(100*p['Lowmod_pct'],1) if total else None,
      moe=float(moe[1]) if total and moe else None,lowPct=round(100*n('Low')/total,1) if total else None)
  g=affine_transform(shape(row['geometry']),[dx,0,0,-dz,-lon*dx,lat*dz])
  geom=make_valid(g).intersection(extent)
  for part in polys(geom):
   points=[]
   for x,z in list(part.exterior.coords)[:-1]:
    pt=(round(x,2),round(z,2))
    if not points or pt!=points[-1]:points.append(pt)
   if points[-1]==points[0]:points.pop()
   assert len(points)>=3
   if not Polygon(points).is_valid:
    points=list(part.exterior.coords)[:-1]
   assert Polygon(points).is_valid
   out.append(dict(**rec,p=points))
 out.sort(key=lambda f:f['id'])
 return out
holc=layer('holc.json',sav,True)
income=layer('areas.geojson',sav)
pinIncome=layer('pin.geojson',pin)
places={r[0]:tuple(r[2:4]) for r in json.load(open(root/'places.json'))}
places['The Harambee House']=next(tuple(r[1:]) for r in json.load(open(root/'addresses.json')) if r[0]=='1115 Habersham St')
questions={
 'The Harambee House':'1115 Habersham St · Citizens for Environmental Justice. Which connections would neighbors want to keep open?',
 'Yamacraw Village':'Which routes or gathering places would residents prioritize when a street closes?',
 'Beach Institute African American Cultural Center':'How would a long closure affect access to cultural collections and programs?',
 'Eastside':'Which blocks need routine drain clearing, and who could check the maintenance schedule?',
 'Cuyler/Brownville':'Where could drainage improvements move water toward another block?',
 'Fred Wessels Park':'Could a park store runoff while retaining a usable play area?',
 'Carver Heights':'What barriers to recovery would a historic lending map miss?',
 'Kayton/Frazier Area':'Which pickups need a backup option if a nearby crossing closes?',
 'West Savannah':'This map includes only part of West Savannah. Which essential trips continue beyond the edge?',
 'Hudson Hill/Bayview':'This view ends near the neighborhood. What upstream and downstream conditions need a larger map?'
}
anchors=[]
for name,question in questions.items():
 x,z=places[name]
 pt=Point(x,z)
 def hit(layer):
  found=[f for f in layer if Polygon(f['p']).contains(pt)]
  assert len(found)<=1
  return found[0] if found else {}
 h=hit(holc)
 i=hit(income)
 a=dict(name=name,x=x,z=z,description=question,id=i['id'],grade=h.get('grade'),holcId=h.get('id'),pct=i['pct'],moe=i['moe'],lowPct=i['lowPct'])
 print(name,a['grade'],a['holcId'],a['id'],a['pct'],a['moe'])
 anchors.append(a)
for layer in (holc,income,pinIncome):
 print(len(layer),'parts',len(set(f['id'] for f in layer)),'geographies',Counter(f.get('grade') for f in layer),round(unary_union([Polygon(f['p']) for f in layer]).area))
data=dict(anchors=anchors,holc=holc,income=income,pinIncome=pinIncome,
 holcSource='1936 HOLC · Mapping Inequality, University of Richmond · CC BY-NC 2.5',
 incomeSource='HUD · ACS 2016–2020 · Low- and moderate-income persons by block group')
(root/'community.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')

```
