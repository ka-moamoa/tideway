"""Build offline approximate address pins from public 2025 tax parcel centroids.

No owner, mailing address, unit or assessed value columns are requested.
"""
import json
import math
import re
import statistics
from concurrent.futures import ThreadPoolExecutor
import subprocess
import urllib.parse
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SOURCE = 'https://pub.sagis.org/arcgis/rest/services/OpenData/Parcels/FeatureServer/27/query'
FIELDS = ['PropAddress_' + k for k in ['Num', 'PreDir', 'StreetName', 'StreetType', 'PostDir']]
LON, LAT = -81.0902, 31.9560
phi = math.radians(LAT)
DX = 111412.84*math.cos(phi) - 93.5*math.cos(3*phi) + 0.118*math.cos(5*phi)
DZ = 111132.92 - 559.82*math.cos(2*phi) + 1.175*math.cos(4*phi) - .0023*math.cos(6*phi)
BBOX = ','.join(f'{n:.9f}' for n in [LON - 2400/DX, LAT - 2400/DZ, LON + 2400/DX, LAT + 2000/DZ])


def query(**options):
    params = dict(f='json')
    if 'objectIds' not in options:
        params.update(where='1=1', geometry=BBOX, inSR=4326,
                      geometryType='esriGeometryEnvelope', spatialRel='esriSpatialRelIntersects')
    params.update(options)
    cmd = ['curl','-fsSL','--retry','2','--compressed','--max-time','45',
           '-A','TidewaySavannah/1.0 offline map build', SOURCE+'?'+urllib.parse.urlencode(params)]
    response = json.loads(subprocess.check_output(cmd))
    if 'error' in response:
        raise ValueError(response['error'])
    return response


def fetch_batch(ids):
    result = query(objectIds=','.join(str(i) for i in ids),
        outFields=','.join(['OBJECTID',*FIELDS]), returnGeometry='false',
        returnCentroid='true', outSR=4326)
    if set(ids) != {feature['attributes']['OBJECTID'] for feature in result['features']}:
        raise ValueError('Missing parcel in data page')
    return result['features']


def fetch():
    ids = sorted(set(query(returnIdsOnly='true')['objectIds']))
    print(len(ids), 'parcels', flush=True)
    chunks = [ids[j:j+450] for j in range(0,len(ids),450)]
    with ThreadPoolExecutor(max_workers=3) as pool:
        for i,rows in enumerate(pool.map(fetch_batch,chunks)):
            yield from rows
            print('Page', i+1, 'of', len(chunks), flush=True)


def label(attrs):
    num, pre, street, kind, post = [' '.join((attrs.get(f) or '').split()).strip() for f in FIELDS]
    if not street or not re.fullmatch(r'[1-9][0-9]{0,4}[A-Za-z]?', num):
        return
    street = re.sub(r'(\d+)(St|Nd|Rd|Th)\b',lambda m:m[0].lower(),street.title())
    street = re.sub(r'\bMc([a-z])', lambda m: 'Mc'+m[1].upper(),street)
    street = street.replace("'S","'s").replace(" Of "," of ")
    if post in ('E','W','N','S') and pre in ('',post):
        pre, post = post, ''
    if street.startswith(pre+' '):
        street = street[len(pre)+1:]
    if street.endswith(' '+kind.title()):
        kind = ''
    return ' '.join(v for v in [num,pre,street,kind.title(),post] if v)


def build(rows):
    points = defaultdict(list)
    for row in rows:
        address = label(row['attributes'])
        p = row.get('centroid')
        if not address or not p:
            continue
        x, z = (p['x']-LON)*DX, (LAT-p['y'])*DZ
        if -2400<=x<=2400 and -2000<=z<=2400:
            points[address].append((x,z))
    results = []
    for address,coords in sorted(points.items()):
        # Use the actual parcel centroid nearest the median rather than inventing an address pin.
        center = tuple(map(statistics.median,zip(*coords)))
        x,z = min(coords, key=lambda point: math.dist(point,center))
        results.append([address,round(x),round(z)])
    return results


if __name__=='__main__':
    output = build(fetch())
    if len(output)<100:
        raise ValueError('Unexpectedly few address points')
    (Path(__file__).parent/'addresses.json').write_text(json.dumps(output,separators=(',',':'))+'\n')
    print(len(output), 'street addresses')
