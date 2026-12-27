"""Sucht Aussichtspunkte auf Sommerwegen, die ab einer Haltestelle an einem Bustag reichen. Grobe Suche am 30-m-Modell, danach misst tools/skitour.py (miss, zone).
Aufruf: uv run --no-project --with numpy,scipy,tifffile,imagecodecs python tools/ideen.py dem.tif"""
import json, math, pathlib, sys
import numpy as np, tifffile
from scipy.ndimage import uniform_filter, maximum_filter
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import dijkstra
from scipy.spatial import cKDTree
R = pathlib.Path(__file__).resolve().parent.parent
D = tifffile.imread(sys.argv[1]).astype('f4'); H = lambda la, lo: D[np.clip(((47-la)*3600).astype(int), 0, 3599), np.clip(((lo-9)*3600).astype(int), 0, 3599)]
gy, gx = np.gradient(D, 30.9, 21.2); ST = np.degrees(np.arctan(np.hypot(gx, gy))); TPI = D-uniform_filter(D, (21, 31))  # rund 650 m im Quadrat
S = lambda G, la, lo: G[((47-la)*3600).astype(int), ((lo-9)*3600).astype(int)]
KX, KY = 76500, 111195
P, E = [], []
for f in json.load(open(R/'daten/netz.geojson'))['features']:
    if f['properties']['a'] not in 'swt' or f['properties'].get('k') == 'alpin': continue
    g = f['geometry']
    for l in ([g['coordinates']] if g['type'] == 'LineString' else g['coordinates']):
        if not any(9.2 < p[0] < 9.62 and 46.38 < p[1] < 46.82 for p in l): continue
        vor = None
        for a, b in zip(l, l[1:]):
            n = max(1, int(math.hypot((b[0]-a[0])*KX, (b[1]-a[1])*KY)//25))
            for i in range(n+1):
                q = (a[0]+(b[0]-a[0])*i/n, a[1]+(b[1]-a[1])*i/n); P.append(q)
                if vor is not None: E.append((vor, len(P)-1))
                vor = len(P)-1
P = np.array(P); T = cKDTree(P*[KX, KY]); E = np.array(E+[tuple(x) for x in T.query_pairs(14)])
la, lo = P[:, 1], P[:, 0]; h, st, tp = S(D, la, lo), S(ST, la, lo), S(TPI, la, lo)
d = np.hypot((P[E[:, 0], 0]-P[E[:, 1], 0])*KX, (P[E[:, 0], 1]-P[E[:, 1], 1])*KY)+.1; dh = h[E[:, 1]]-h[E[:, 0]]; steil = np.maximum(st[E[:, 0]], st[E[:, 1]]) >= 30
def kante(auf, a, b): return coo_matrix((d/12000*60+np.maximum(auf, 0)/5+np.maximum(-auf, 0)/10+steil*d/40, (a, b)), shape=(len(P),)*2)
G = (kante(dh, E[:, 0], E[:, 1])+kante(-dh, E[:, 1], E[:, 0])).tocsr()  # Minuten, Steiles kostet extra
T_ = json.load(open(R/'daten/touren.json')); w = lambda k, i=0: T_[k]['w'][i]
START = {'inn':[46.5211,9.4429],'aus':w('lavenzug'),'cro':w('bles'),'cre':w('cap'),'pue':w('grosshorn'),'jup':w('boedagrat'),'juf':w('faller'),'loh':w('rappalohn'),'mat':w('libi'),'dum':w('dumagns'),'suf':w('rhein'),'spl':w('panell'),'tan':w('tanatzfrueh'),'hin':w('rhein',-1),'sar':w('sarnrund'),'gla':w('glaser'),'fed':w('feldisrund')}
aus = {}
bekannt = np.array([p for k, v in T_.items() for p in v['w']])[:, ::-1]*[KX, KY]; B = cKDTree(bekannt)
for k, (a, b) in START.items():
    s = T.query([b*KX, a*KY])[1]; t, vor = dijkstra(G, indices=s, return_predecessors=True)
    K = np.flatnonzero((t < 200) & (tp > 25) & (h-h[s] > 100)); K = K[np.argsort(-(tp[K]+(h[K]-h[s])*.03))]; da = []
    for i in K:
        if any(math.hypot(*((P[i]-P[j])*[KX, KY])) < 900 for j in da): continue
        W = [i]
        while W[-1] != s: W.append(vor[W[-1]])
        W = np.array(W); fremd = B.query(P[W]*[KX, KY])[0] > 60; anteil = (st[W] >= 30).mean()
        if anteil > .2 or fremd.mean() < .3: continue
        da.append(i); aus[f'{k}{len(da)}'] = [[round(float(P[j][1]), 5), round(float(P[j][0]), 5)] for j in W[::-1]]; print(f'{k}{len(da)}', f'{la[i]:.5f},{lo[i]:.5f} {h[i]:.0f} m, +{h[i]-h[s]:.0f}, {t[i]:.0f} min, TPI {tp[i]:.0f}, steil {anteil*100:.0f} %, neu {fremd.mean()*100:.0f} %')
        if len(da) == 9: break
# feste Ziele, unabhängig von der Rangfolge
for n, k, a, b in [('vizan','dum',46.6055,9.3960),('vizanand','dum',46.6000,9.4000),('tschera','aus',46.5700,9.4700),('staetz','fed',46.7560,9.5130)]:
    g = min(json.load(open(R/'daten/gipfel.json')), key=lambda x: math.hypot(x[2]-a, x[3]-b)); z = T.query([g[3]*KX, g[2]*KY]) if n in ('vizan','tschera') else T.query([b*KX, a*KY]); s = T.query([START[k][1]*KX, START[k][0]*KY])[1]
    t, vor = dijkstra(G, indices=s, return_predecessors=True); i = z[1]
    if not np.isfinite(t[i]): print(n, 'nicht erreichbar'); continue
    W = [i]
    while W[-1] != s: W.append(vor[W[-1]])
    aus[n] = [[round(float(P[j][1]), 5), round(float(P[j][0]), 5)] for j in W[::-1]]; print(n, g[:2], f'Abstand {z[0]:.0f} m, {h[i]:.0f} m, {t[i]:.0f} min')
json.dump(aus, open('/tmp/ideen.json', 'w'))
