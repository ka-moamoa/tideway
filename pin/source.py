"""Download only relief, roads, buildings, parks and surface waters for Pin Point."""
from fetch import fetch, elevation, envelope
import json
from concurrent.futures import ThreadPoolExecutor

def layer(args):
    name,i,out=args
    base=f'https://pub.sagis.org/arcgis/rest/services/OpenData/{name}/MapServer/{i}/query'
    params=dict(f='geojson',geometry=envelope(),inSR=4326,outSR=4326,geometryType='esriGeometryEnvelope',spatialRel='esriSpatialRelIntersects',where='1=1',outFields='*',returnGeometry='true')
    if name=='Hydrology':
        params['maxAllowableOffset']=.000010
    if name=='Community' and i==8:
        params.update(outFields='OBJECTID',orderByFields='OBJECTID',resultRecordCount=1000)
        for offset in range(0,5000,1000):
            params['resultOffset']=offset
            file=fetch(base, params, out+'-'+str(offset)+'.json')
            print(file)
            if not json.loads(file.read_text()).get('exceededTransferLimit'):break
        return
    print(fetch(base, params, out+'.json'),flush=True)
if __name__=='__main__':
    elevation()
    with ThreadPoolExecutor(3) as pool:
        list(pool.map(layer,[('Community',8,'buildings'),('Community',7,'parks'),('Transportation',1,'roads'),('Hydrology',8,'water8'),('Hydrology',7,'water7')]))
