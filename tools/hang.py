"""Steilhänge an jeder Spur nach Exposition und Höhe, damit die App sie mit dem Bulletin des SLF vergleichen kann. Schreibt daten/hang.json
Aufruf: SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt uv run --no-project --with numpy,tifffile,imagecodecs,pyproj,shapely python tools/hang.py [regionen | spur ...]
Je Spur: r = Warnregionen des SLF, m = tiefster und höchster Punkt, e = Meter der Spur, die selbst über 30 Grad steil sind, je Hang ('4n' = Süd, 2300 bis 2400 m),
s = je 200 m Weg die Hänge von 30 bis 50 Grad, die daneben liegen (30 m) oder von oben hereinreichen können (Neigung zur Spur über 28 Grad, bis 400 m entfernt).
Ein Hang ist Exposition 0 bis 7 (N, NO, ... NW), dann tiefstes und höchstes Hundert Meter zur Basis 36."""
import json, math, pathlib, re, sys, urllib.request
import numpy as np
R = pathlib.Path(__file__).resolve().parent.parent; nur = sys.argv[1:]; sys.argv = sys.argv[:1]+['-']; sys.path.insert(0, str(R/'tools'))
from skitour import gelaende, hin
Z = R/'daten/hang.json'; B = '0123456789abcdefghijklmnopqrstuvwxyz'; r = 40; yy, xx = np.mgrid[-r:r+1, -r:r+1]; ab = np.hypot(yy, xx)*10+1e-6
def regionen(T):
    """Warnregionen des SLF, durch die eine Spur führt, ab 5 % der Punkte. Grenzen von EAWS, Kennungen wie im Bulletin"""
    from shapely.geometry import Point, shape
    G = [(f['properties']['id'], shape(f['geometry'])) for f in json.load(urllib.request.urlopen('https://regions.avalanches.org/micro-regions/CH_micro-regions.geojson.json', timeout=60))['features']]
    for k, w in T.items():
        c = {}
        for p in w: z = next((i for i, s in G if s.contains(Point(p[1], p[0]))), None); c[z] = c.get(z, 0)+1
        yield k, sorted((i for i, n in c.items() if i and n >= len(w)*.05), key=lambda i: -c[i])
def spuren():
    T = {k: v['w'] for k, v in json.load(open(R/'daten/touren.json')).items()}
    for f in (R/'daten/gpx').glob('*.gpx'): T.setdefault(f.stem, [(float(a), float(b)) for a, b in re.findall(r'<trkpt lat="([\d.]+)" lon="([\d.]+)"', f.read_text())])
    return T
def eins(P):
    E, N = map(np.array, hin.transform([p[1] for p in P], [p[0] for p in P])); s = np.r_[0, np.cumsum(np.hypot(np.diff(E), np.diff(N)))]; t = np.arange(0, s[-1], 20.)
    e, n = np.interp(t, s, E), np.interp(t, s, N); D, H, A, X, Y = gelaende(E, N); i, j = ((Y-n)/10).astype(int), ((e-X)/10).astype(int); ri = ((A+22.5)//45).astype(int) % 8 if not np.isnan(A).any() else (np.nan_to_num(A+22.5)//45).astype(int) % 8
    eigen, S = {}, []
    for von in range(0, len(t), 10):
        seg = {}
        for k in range(von, min(von+10, len(t))):
            if H[i[k], j[k]] >= 30: q = f'{ri[i[k], j[k]]}{B[int(D[i[k], j[k]]//100)]}'; eigen[q] = eigen.get(q, 0)+20
            a, b = np.clip(i[k]+yy, 0, D.shape[0]-1), np.clip(j[k]+xx, 0, D.shape[1]-1); q = D[a, b]-D[i[k], j[k]]
            m = (H[a, b] >= 30) & ((H[a, b] <= 50) & (q > 10) & (q/ab > math.tan(math.radians(28))) | (ab <= 30))
            if m.any():
                hh, rr = D[a, b][m], ri[a, b][m]
                for z in np.unique(rr): h = hh[rr == z]; l, o = seg.get(z, (9e9, 0)); seg[z] = (min(l, h.min()), max(o, h.max()))
        S.append(''.join(f'{z}{B[int(l//100)]}{B[int(o//100)]}' for z, (l, o) in sorted(seg.items())))
    return {'m': [round(float(np.nanmin(D[i, j]))), round(float(np.nanmax(D[i, j])))], 'e': eigen, 's': ','.join(S)}
if __name__ == '__main__':
    T = spuren(); O = json.loads(Z.read_text()) if Z.exists() else {}
    for k in [] if nur == ['regionen'] else nur or T:
        try: O[k] = eins(T[k])
        except Exception as x: print(k, repr(x)[:200])
    for k, x in regionen(T): O[k]['r'] = x
    Z.write_text(json.dumps({k: O[k] for k in sorted(O) if k in T}, separators=(',', ':'))); print(len(O), 'Spuren', Z.stat().st_size//1024, 'kB', 'fehlt', set(T)-set(O))
