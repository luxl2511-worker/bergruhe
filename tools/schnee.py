"""Satellitenbild mit Schnee als Kacheln: schnee.py [szene]. Quelle: Copernicus Sentinel-2 über Earth Search (AWS).
Aufruf mit uv run --no-project --with rasterio --with pillow --with numpy; rasterio braucht libexpat im LD_LIBRARY_PATH."""
import math, pathlib, sys
import numpy as np, rasterio
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from rasterio.transform import from_origin
from rasterio.warp import Resampling, reproject, transform_bounds
from rasterio.windows import from_bounds
R = pathlib.Path(__file__).resolve().parent.parent
WEIT = 'weit' in sys.argv  # grober Rand um das Gebiet, nur bis Zoom 11
if WEIT: sys.argv.remove('weit')
S = sys.argv[1] if len(sys.argv) > 1 else 'S2C_32TNS_20261216_0_L2A'; D = S.split('_')[2]
BASIS = f'https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/32/T/NS/{D[:4]}/{int(D[4:6])}/{S}/'
W, SU, O, N, ZMAX = (9.05, 46.15, 10.0, 46.90, 11) if WEIT else (9.16, 46.38, 9.66, 46.84, 13)
def xy(lon, lat, z): n = 2**z; return int((lon+180)/360*n), int((1-math.log(math.tan(math.radians(lat))+1/math.cos(math.radians(lat)))/math.pi)/2*n)
x0, y0 = xy(W, N, 10); x1, y1 = xy(O, SU, 10); f = 2**(ZMAX-10); K = 40075016.68557849/2**10
b, h = (x1-x0+1)*f*256, (y1-y0+1)*f*256; T = from_origin(x0*K-20037508.342789244, 20037508.342789244-y0*K, K/f/256, K/f/256)
def band(n):
    with rasterio.Env(GDAL_DISABLE_READDIR_ON_OPEN='EMPTY_DIR'), rasterio.open(BASIS+n+'.tif') as s:
        g = rasterio.transform.array_bounds(h, b, T); bb = transform_bounds('EPSG:3857', s.crs, *g)
        w = from_bounds(*bb, s.transform).intersection(rasterio.windows.Window(0, 0, s.width, s.height)).round_offsets().round_lengths()
        o = np.zeros((h, b), 'f4'); reproject(s.read(1, window=w).astype('f4'), o, src_transform=s.window_transform(w), src_crs=s.crs, dst_transform=T, dst_crs='EPSG:3857', resampling=Resampling.cubic); return o
with ThreadPoolExecutor(3) as ex: a = np.stack(list(ex.map(band, ['B04', 'B03', 'B02'])), -1)/10000
# Schatten aufhellen, sonnigen Schnee nicht ausbrennen lassen, Blau der Schattenhänge dämpfen
a = np.clip(a, 0, 1.6); lum = a.mean(-1, keepdims=True); ton = np.clip(lum/1.12, 0, 1)**.47; far = np.clip(a/np.maximum(lum, 1e-3), .4, 1.8)**.55
bild = np.clip(far*ton, 0, 1); bild = (bild*np.array([1.0, 1.0, 1.0])*255).astype('u1'); bild[a.sum(-1) <= 0] = (225, 232, 236); im = Image.fromarray(bild); print(im.size)
z_ = R/('karte/weit' if WEIT else 'karte/schnee'); n = 0
for z in range(10, ZMAX+1):
    s = 2**(z-10); j = im.resize(((x1-x0+1)*s*256, (y1-y0+1)*s*256), Image.LANCZOS) if z < ZMAX else im
    for i in range(j.width//256):
        for k in range(j.height//256):
            kx, ky = x0*s+i, y0*s+k; u, v = xy(W, N, z), xy(O, SU, z)
            if not (u[0] <= kx <= v[0] and u[1] <= ky <= v[1]) : continue
            p = z_/str(z)/str(kx); p.mkdir(parents=True, exist_ok=True); j.crop((i*256, k*256, i*256+256, k*256+256)).save(p/f'{ky}.jpg', quality=76, optimize=True); n += 1
print(n, 'Kacheln', sum(q.stat().st_size for q in z_.rglob('*.jpg'))//1024, 'kB'); im.resize((900, 900*im.height//im.width)).save('/tmp/spike/schnee.jpg')
