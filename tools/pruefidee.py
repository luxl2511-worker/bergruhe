"""Misst die Kandidaten aus tools/ideen.py fein nach: Hang, Steilhänge darüber, Abbrüche neben der Spur, Zonen.
Aufruf: SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt uv run --no-project --with numpy,tifffile,imagecodecs,pyproj python tools/pruefidee.py /tmp/ideen.json [kürzel ...]"""
import json, math, sys, urllib.parse, concurrent.futures as cf, pathlib
import numpy as np
sys.path.insert(0, str(pathlib.Path(__file__).parent)); datei, *nur = sys.argv[1:]; sys.argv = sys.argv[:1]+['-']
from skitour import miss, zone, hin, gelaende, hol
def abbruch(P):
    """Anteil der Spur, neben dem es innerhalb von 40 m mit mehr als 45 Grad abfällt, und Anteil mit Gefälle über 30 Grad auf beiden Seiten (schmaler Grat)"""
    E, N = map(np.array, hin.transform([p[1] for p in P], [p[0] for p in P])); s = np.r_[0, np.cumsum(np.hypot(np.diff(E), np.diff(N)))]; t = np.arange(0, s[-1], 10.); e, n = np.interp(t, s, E), np.interp(t, s, N)
    D, _, _, X, Y = gelaende(E, N); H = lambda x, y: D[((Y-y)/10).astype(int), ((x-X)/10).astype(int)]
    dx, dy = np.gradient(e), np.gradient(n); L = np.hypot(dx, dy)+1e-9; nx, ny = -dy/L, dx/L; g = lambda v: np.max([np.degrees(np.arctan((H(e+v*a*nx, n+v*a*ny)-H(e+v*(a+10)*nx, n+v*(a+10)*ny))/10)) for a in (0, 10, 20, 30)], axis=0)
    l, r = g(1), g(-1); m = (np.maximum(l, r) > 45); return round(float(m.mean()*100)), round(float(((l > 30) & (r > 30)).mean()*100)), round(float(np.nanmax([l, r]))), [round(float(x)/1000, 1) for x in t[m][::5]][:12]
def eins(k):
    P = A[k]; Q = [(b, a) for a, b in P]; m = miss(Q); return k, P[-1], {a: m[a] for a in ('km','auf','ab','tief','hoch','ueber30','ueber35','steilste','unterhang','richtung')}, 'Stücke', [(x['m'], x['hoehe'], x['max'], x['ri']) for x in m['steile_stuecke']], 'Abbruch', abbruch(P), 'Zonen', [' / '.join(str(json.loads(z).get(f)) for f in ('jb_name','wrz_name','wrz_status','bestimmung','best_de','schutzzeit') if json.loads(z).get(f)) for z in zone(Q)], 'Namen', name(P[-1])
A = json.load(open(datei))
if __name__ == '__main__':
    with cf.ThreadPoolExecutor(3) as ex:
        for r in ex.map(eins, nur or A): print(*r, flush=True); print()
