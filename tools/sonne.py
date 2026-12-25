"""Erste und letzte Sonne entlang der Wege aus dem Copernicus-Hoehenmodell (30 m).
Aufruf: uv run --no-project --with tifffile,imagecodecs,numpy python tools/sonne.py dem.tif wege.json [YYYY-MM-DD]
wege.json: Liste mit nr, name, g (GeoJSON-MultiLineString in WGS84)"""
import json, math, pathlib, sys
import numpy as np, tifffile
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))
from gelaende import altaz

with tifffile.TiffFile(sys.argv[1]) as r:
    s = r.pages[0]; D = s.asarray().astype("f4"); sx, sy = s.tags["ModelPixelScaleTag"].value[:2]; x0, y0 = s.tags["ModelTiepointTag"].value[3:5]
TAG = sys.argv[3] if len(sys.argv) > 3 else '2026-12-29'
def hoehe(la, lo):
    x = (np.asarray(lo)-x0)/sx-.5; y = (y0-np.asarray(la))/sy-.5
    x = np.clip(x, 0, D.shape[1]-2); y = np.clip(y, 0, D.shape[0]-2); i = x.astype(int); j = y.astype(int); u = x-i; v = y-j
    return D[j,i]*(1-u)*(1-v)+D[j,i+1]*u*(1-v)+D[j+1,i]*(1-u)*v+D[j+1,i+1]*u*v
S = np.concatenate([np.arange(50, 3000, 30), np.arange(3000, 35000, 90)])
AZ = np.arange(115, 246, 1.)
def horizont(la, lo):
    h = hoehe(la, lo)+2; a = np.radians(AZ)[:,None]
    q = hoehe(la+S*np.cos(a)/111195, lo+S*np.sin(a)/(111195*math.cos(math.radians(la))))
    return float(h-2), np.degrees(np.arctan2(q-h-S*S/(2*7.4e6), S)).max(1)
def fenster(la, lo):
    h, H = horizont(la, lo); v = []
    for m in range(7*60+30, 17*60+15, 2):
        al, az = altaz(TAG, m, la, lo)
        if al > -1 and AZ[0] <= az <= AZ[-1] and al+.25 > np.interp(az, AZ, H): v.append(m)
    return h, v
U = lambda m: f'{m//60:02}:{m%60:02}'
if __name__ == '__main__':
    for n, p in (('and',(46.6035,9.4262)),('inn',(46.5211,9.4429)),('jup',(46.4535,9.5482)),('juf',(46.4450,9.5795))):
        h, v = fenster(*p); print('Kontrolle', n, round(h), U(v[0]), U(v[-1]))
    for w in json.load(open(sys.argv[2])):
        P = [(b, a) for l in w['g']['coordinates'] for a, b, *_ in l]; km = 0; last = -1; R = []
        for i, p in enumerate(P):
            if i: km += math.hypot((p[0]-P[i-1][0])*111195, (p[1]-P[i-1][1])*76500)/1000
            if km-last < .25 and i < len(P)-1: continue
            last = km; h, v = fenster(*p); R.append((km, h, v, p))
        print(f"\n{w['nr']} {w['name']} {km:.1f} km")
        for km, h, v, p in R: print(f"  {km:5.2f} km {h:5.0f} m  {(U(v[0])+' bis '+U(v[-1])+' '+str(len(v)*2)+' min') if v else 'keine Sonne'}  {p[0]:.4f},{p[1]:.4f}")
