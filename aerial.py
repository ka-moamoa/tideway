"""Request six local USDA NAIP texture tiles by geographic bounds."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import urllib.request
import subprocess
def tile(pair):
    i,j=pair
    z0,z1=[-2000,-200,(32.0785-32.0625)*110888.3,2400][j:j+2]
    x0,x1=[-2400,0,2400][i:i+2]
    bbox=','.join(f'{v:.9f}' for v in (-81.0912+x0/94437.9,32.0785-z1/110888.3,-81.0912+x1/94437.9,32.0785-z0/110888.3))
    item='ga_m_3208164_'+('nw' if j<2 else 'sw')+'_17_030_20250726'
    url=f'https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/{bbox}/2048x{round((z1-z0)*2048/2400)}.jpeg?collection=naip&item={item}&assets=image&asset_bidx=image%7C1%2C2%2C3'
    out=Path(__file__).parent/'data'/f'{i}{j}.jpg'
    subprocess.run(['curl','-fsSL','--max-time','90','--retry','2',url,'-o',str(out)],check=True)
    print(out,out.stat().st_size)
with ThreadPoolExecutor(3) as pool: list(pool.map(tile,[(i,j) for i in range(2) for j in range(3)]))
