"""Fetch the compact downtown extract from public OSM and USGS services."""
import json
import math
import subprocess
import urllib.parse
from pathlib import Path

RAW = Path(__file__).resolve().parent / 'raw'
RAW.mkdir(exist_ok=True)
lon,lat=-81.0912,32.0785
latr=math.radians(lat)
dx=111412.84*math.cos(latr)-93.5*math.cos(3*latr)+0.118*math.cos(5*latr)
dz=111132.92-559.82*math.cos(2*latr)+1.175*math.cos(4*latr)-.0023*math.cos(6*latr)
bounds=(-2400,-2000,2400,2400)
step=20

def envelope(extra=0):
    return ','.join(f'{v:.9f}' for v in (lon+(bounds[0]-extra)/dx,lat-(bounds[3]+extra)/dz,lon+(bounds[2]+extra)/dx,lat-(bounds[1]-extra)/dz))

def fetch(url, params, name):
    out=RAW/name
    if not out.exists():
        tmp=out.with_suffix('.tmp')
        subprocess.run(['curl','-fsSL','-A','SavannahCommunityFloodModel/0.1 research','--retry','2','--compressed','--max-time','70','-o',str(tmp),url+'?'+urllib.parse.urlencode(params)],check=True)
        if name.endswith('.json'):
            data=json.loads(tmp.read_text())
            if 'error' in data:
                raise RuntimeError(data['error'])
        elif tmp.read_bytes()[:2] not in [b'II',b'MM']:
            raise RuntimeError(tmp.read_bytes()[:500])
        tmp.replace(out)
    return out

def osm():
    query='[out:json][timeout:60][bbox:32.056,-81.119,32.098,-81.063];(way[highway];way[leisure=park];way[landuse=grass];way[natural=water];relation[natural=water];way[building];);out geom;'
    print(fetch('https://overpass-api.de/api/interpreter',{'data':query},'osm.json'))

def elevation():
    # Edges extend half a sample beyond the desired pixel centers.
    params=dict(bbox=envelope(step/2),bboxSR=4326,imageSR=4326,format='tiff',pixelType='F32',size='241,221',adjustAspectRatio='false',interpolation='RSP_BilinearInterpolation',renderingRule='{"rasterFunction":"None"}',f='image')
    print(fetch('https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage',params,'3dep.tif'),flush=True)

if __name__=='__main__':
    osm()
    elevation()
