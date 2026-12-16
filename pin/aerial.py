"""Reassemble 2025 USDA NAIP imagery in eight image requests per map."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import subprocess
from PIL import Image
from fetch import RAW,lon,lat,dx,dz
def tile(pair):
    i,j=pair
    x0,x1=[-2400,0,2400][i:i+2]
    z0,z1=[-2000,-200,1680,2400][j:j+2]
    cuts=[z0,z1] if j<2 else [z0,(lat-31.9375)*dz,z1]
    target=Image.new('RGB',(2048,round((z1-z0)*2048/2400)))
    offset=0
    for k,(a,b) in enumerate(zip(cuts,cuts[1:])):
        bbox=','.join(f'{v:.9f}' for v in (lon+x0/dx,lat-b/dz,lon+x1/dx,lat-a/dz))
        item='ga_m_3108108_'+('nw' if k==0 else 'sw')+'_17_030_20250726'
        n=round((b-z0)*2048/2400)-offset
        url=f'https://planetarycomputer.microsoft.com/api/data/v1/item/bbox/{bbox}/2048x{n}.jpeg?collection=naip&item={item}&assets=image&asset_bidx=image%7C1%2C2%2C3'
        out=RAW/f'{i}{j}{k}.jpg'
        if not out.exists():
            subprocess.run(['curl','-fsSL','--max-time','90','--retry','2',url,'-o',str(out)],check=True)
        im=Image.open(out)
        assert im.size==(2048,n),im.size
        target.paste(im,(0,offset))
        offset+=n
    dest=RAW.parent/f'{i}{j}.jpg'
    target.save(dest,quality=87,optimize=True)
    print(dest,dest.stat().st_size,flush=True)
with ThreadPoolExecutor(3) as pool: list(pool.map(tile,[(i,j) for i in range(2) for j in range(3)]))
