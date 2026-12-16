"""Collect only public Microsoft ML heights keyed to OpenStreetMap way IDs."""
import gzip
import json
import subprocess
import mapbox_vector_tile
from fetch import RAW
from pmtiles.reader import Reader
from functools import lru_cache
URL='https://overturemaps-extras-us-west-2.s3.us-west-2.amazonaws.com/tiles/2026-11-18.0/buildings.pmtiles'
@lru_cache(maxsize=100)
def get_bytes(offset,length):
 out=RAW/f'pm_{offset}_{length}'
 if not out.exists():
  subprocess.run(['curl','-fsS','--retry','2','--range',f'{offset}-{offset+length-1}','--max-filesize','12000000','--max-time','30',URL,'-o',str(out)],check=True)
  assert out.stat().st_size==length
 return out.read_bytes()
reader=Reader(get_bytes)
def tile(x,y):
 raw=reader.get(14,x,y)
 if not raw: return {}
 return mapbox_vector_tile.decode(gzip.decompress(raw),default_options={'y_coord_down':True})

def collect():
    estimates={}
    for x in range(4500,4503):
        for y in range(6648,6651):
            features=tile(x,y).get('building',{}).get('features',[])
            print(x,y,len(features),flush=True)
            for feature in features:
                f=feature['properties']
                if not 2<=f.get('height',0)<=80:
                    continue
                sources=json.loads(f['sources'])
                if not any(s.get('provider')=='microsoft' and s.get('dataset')=='Microsoft ML Buildings' and s.get('property')=='/properties/height' for s in sources):
                    continue
                ids=[s.get('record_id','').split('@')[0] for s in sources if s.get('provider')=='osm' and not s.get('property')]
                if len(ids)==1 and ids[0].startswith('w'):
                    estimates[ids[0][1:]]=round(f['height'],1)
    (RAW/'overture-heights.json').write_text(json.dumps(estimates,sort_keys=True,separators=(',',':')))
    print(len(estimates),'heights by OSM way id')
if __name__=='__main__':
    collect()
