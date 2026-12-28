"""Offizielle SAC-Routen von swisstopo holen und am Höhenmodell messen, schreibt daten/skitouren.json.
Aufruf: SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt uv run --no-project --with numpy,tifffile,imagecodecs,pyproj python tools/skitour.py [kürzel ...]
Hang: swissALTI3D auf 10 m gemittelt. Oben drüber: Hang von 30 bis 50 Grad, von dem die gerade Linie zur Spur steiler als 28 Grad ist, mindestens 60 m höher."""
import io, json, math, pathlib, re, sys, urllib.parse, urllib.request, concurrent.futures as cf
import numpy as np, tifffile
from pyproj import Transformer
R = pathlib.Path(__file__).resolve().parent.parent; Z = R/'daten/skitouren.json'; LAG = pathlib.Path('/tmp/alti'); LAG.mkdir(exist_ok=True)
# Kürzel: (Lage zum Suchen, Ende der SAC-Adresse, Ebene)
SAC = {'grosshorn':'5972/skitouren/2450','grimsla':'6029/skitouren/5207','huereli':'5985/skitouren/5208','boedagrat':'5095/skitouren/5209','hoejabuel':'9480/skitouren/5823','wengahorn':'2198/skitouren/5830',
       'zwoelfi':'6180/skitouren/2564','rappalohn':'7563/skitouren/5047','guggernuell':'869/skitouren/2560','praezer':'1449/skitouren/2562','tguma':'6232/skitouren/5043','fulhorn':'7676/skitouren/3560','chlin':'9438/skitouren/5704',
       'sascel':'4223/schneeschuhtouren/4359','wissberg':'5075/skitouren/5824','maerc':'1113/skitouren/5817','tscheisch':'2046/skitouren/5822','juferhorn':'5084/skitouren/5833','mittlerwiss':'9476/skitouren/5796','surpare':'5035/skitouren/5839','piot':'1396/skitouren/5835','chamuotsch':'5059/skitouren/5924','suvretta':'436/skitouren/5923','surgonda':'1914/skitouren/5917','chilchalp':'374/skitouren/2559',
       'wannagrat':'8637/skitouren/3193','valserberg':'3065/skitouren/4870','wenglis':'5933/skitouren/5660','safierberg':'3038/skitouren/4876','mittaghorn':'9342/skitouren/5668','schluechtli':'6179/skitouren/3575'}
# Signalisierte Wege des Bundes: Kürzel -> (Ebene, Nummer). Die Linie bleibt, wie sie ist
ASTRA = {'feldisrund':('winterwanderwege','373'),'sarnrund':('winterwanderwege','GR-W_705'),'glaserrund':('winterwanderwege','GR-W_707'),'tschappina':('winterwanderwege','372'),'darlux':('schneeschuhwanderwege','527'),'juferalp':('winterwanderwege','GR-W_732'),'dorfwald':('winterwanderwege','GR-W_723'),'sufersee':('winterwanderwege','GR-W_724'),
         'pradasch':('schneeschuhwanderwege','533',(9.52020,46.78301),(9.49735,46.80090))}  # mit Anfang und Ende: nur dieses Stück, hin und zurück
# Überschreitungen: Kürzel -> (Aufstieg aus SAC, Nummer der Tour bei Outdooractive für den Abstieg ab dem höchsten Punkt). Beide Linien bleiben, wie sie veröffentlicht sind
UEBER = {'piotue':('piot','24504597')}
A = json.load(open(Z)) if Z.exists() else {}; NUR = sys.argv[1:] or [k for k in [*SAC, *ASTRA, *UEBER] if k not in A]
hin = Transformer.from_crs(4326, 2056, always_xy=True)
def hol(u, n=4):
    for i in range(n):
        try: return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'wegdaten/1.0'}), timeout=40).read()
        except Exception as e: err = e
    raise err
def suche(lay, b):
    q = urllib.parse.urlencode({'geometry':b,'geometryType':'esriGeometryEnvelope','layers':'all:'+lay,'tolerance':0,'mapExtent':b,'imageDisplay':'1000,1000,96','geometryFormat':'geojson','sr':4326,'limit':200})
    return json.loads(hol('https://api3.geo.admin.ch/rest/services/all/MapServer/identify?'+q))['results']
def spur(g):
    """Kürzester Weg vom tiefsten zum höchsten Ende, SAC-Routen haben oft Äste und Varianten"""
    import heapq; L = [[tuple(p[:2]) for p in l] for l in (g['coordinates'] if g['type'] == 'MultiLineString' else [g['coordinates']])]
    k = lambda p: (round(p[0], 5), round(p[1], 5)); G = {}
    for l in L:
        for a, b in zip(l, l[1:]): d = math.hypot((a[0]-b[0])*76500, (a[1]-b[1])*111195); G.setdefault(k(a), {})[k(b)] = d; G.setdefault(k(b), {})[k(a)] = d
    E = [p for p in G if len(G[p]) == 1]; H = [float(json.loads(hol('https://api3.geo.admin.ch/rest/services/height?sr=2056&easting=%.1f&northing=%.1f' % hin.transform(*p)))['height']) for p in E]
    a, z = E[H.index(min(H))], E[H.index(max(H))]; D, V, Q = {a: 0}, {}, [(0, a)]; print('  Enden', sorted(map(round, H)))
    while Q:
        d, p = heapq.heappop(Q)
        if d > D[p]: continue
        for q, w in G[p].items():
            if d+w < D.get(q, 1e9): D[q] = d+w; V[q] = p; heapq.heappush(Q, (d+w, q))
    P = [z]
    while P[-1] != a: P.append(V[P[-1]])
    return P[::-1]
def lade(x, y):
    f = LAG/f'{x}_{y}.npy'
    if not f.exists():
        from_ = Transformer.from_crs(2056, 4326, always_xy=True); lo, la = from_.transform(x*1000+500, y*1000+500)
        it = json.loads(hol(f'https://data.geo.admin.ch/api/stac/v1/collections/ch.swisstopo.swissalti3d/items?bbox={lo-1e-4},{la-1e-4},{lo+1e-4},{la+1e-4}'))['features']
        u = sorted(a['href'] for i in it for n, a in i['assets'].items() if '_2_2056_' in n and n.endswith('.tif'))[-1:]
        if not u: return np.full((100, 100), np.nan, 'f4')  # jenseits der Grenze
        d = tifffile.imread(io.BytesIO(hol(u[0]))).astype('f4'); d[d < 0] = np.nan; np.save(f, d.reshape(100, 5, 100, 5).mean((1, 3)))
    return np.load(f)
def gelaende(E, N, rand=700):
    x0, x1, y0, y1 = int((min(E)-rand)//1000), int((max(E)+rand)//1000), int((min(N)-rand)//1000), int((max(N)+rand)//1000)
    K = [(x, y) for y in range(y1, y0-1, -1) for x in range(x0, x1+1)]
    with cf.ThreadPoolExecutor(6) as ex: T = dict(zip(K, ex.map(lambda k: lade(*k), K)))
    D = np.vstack([np.hstack([T[x, y] for x in range(x0, x1+1)]) for y in range(y1, y0-1, -1)]); gy, gx = np.gradient(D, 10.)
    return D, np.degrees(np.arctan(np.hypot(gx, gy))), np.degrees(np.arctan2(-gx, gy)) % 360, x0*1000, (y1+1)*1000
def miss(P):
    E, N = map(np.array, hin.transform([p[0] for p in P], [p[1] for p in P])); s = np.r_[0, np.cumsum(np.hypot(np.diff(E), np.diff(N)))]
    t = np.arange(0, s[-1], 10.); e, n = np.interp(t, s, E), np.interp(t, s, N); D, H, A_, X, Y = gelaende(E, N); i, j = ((Y-n)/10).astype(int), ((e-X)/10).astype(int)
    h, st, ri = D[i, j], H[i, j], A_[i, j]; hg = np.convolve(np.pad(h, 2, 'edge'), np.ones(5)/5, 'valid'); d = np.diff(hg); ueber = np.zeros(len(t), bool); r = 40; yy, xx = np.mgrid[-r:r+1, -r:r+1]; ab = np.hypot(yy, xx)*10+1e-6
    for k in range(len(t)):
        a, b = np.clip(i[k]+yy, 0, D.shape[0]-1), np.clip(j[k]+xx, 0, D.shape[1]-1); q = D[a, b]-h[k]
        ueber[k] = ((H[a, b] >= 30) & (H[a, b] <= 50) & (q > 60) & (q/ab > math.tan(math.radians(28)))).any()
    RI = ['N','NO','O','SO','S','SW','W','NW']; w = lambda m: {x: round(float((((ri[m]+22.5)//45).astype(int) % 8 == z).mean()*100)) for z, x in enumerate(RI)} if m.any() else {}
    lauf = []
    for k in np.flatnonzero(st >= 30): # steile Stücke
        if lauf and k-lauf[-1][1] <= 3: lauf[-1][1] = k
        else: lauf.append([k, k])
    return {'km': round(float(s[-1])/1000, 1), 'auf': round(float(d[d > 0].sum())), 'ab': round(float(-d[d < 0].sum())), 'tief': round(float(np.nanmin(h))), 'hoch': round(float(np.nanmax(h))), 'ueber30': round(float((st >= 30).mean()*100), 1), 'ueber35': round(float((st >= 35).mean()*100), 1),
      'steilste': round(float(np.nanmax(st))), 'unterhang': round(float(ueber.mean()*100)), 'richtung': w(st >= 15), 'steil_richtung': w(st >= 30),
      'steile_stuecke': [{'m': int((b-a+1)*10), 'hoehe': [round(float(h[a])), round(float(h[b]))], 'max': round(float(st[a:b+1].max())), 'ri': RI[int((ri[(a+b)//2]+22.5)//45) % 8]} for a, b in lauf if b-a >= 1]}
def zone(P):
    def frag(a):
        b = f'{a[1][0]},{a[1][1]}'; q = urllib.parse.urlencode({'geometry':b,'geometryType':'esriGeometryPoint','layers':'all:'+a[0],'tolerance':0,'mapExtent':'9,46,10,47','imageDisplay':'1000,1000,96','returnGeometry':'false','sr':4326})
        return [json.dumps(x.get('attributes') or x.get('properties') or {}, ensure_ascii=False) for x in json.loads(hol('https://api3.geo.admin.ch/rest/services/all/MapServer/identify?'+q))['results']]
    J = [(l, p) for l in ('ch.bafu.wrz-wildruhezonen_portal','ch.bafu.wrz-jagdbanngebiete_select') for p in P[::max(1, len(P)//50)]]
    with cf.ThreadPoolExecutor(8) as ex: r = {t: 0 for x in ex.map(frag, J) for t in x}
    return list(r)
if __name__ == '__main__':
    alle = {}
    for b in ('9.44,46.36,9.62,46.53','9.14,46.50,9.26,46.60','9.24,46.50,9.48,46.62','9.28,46.60,9.48,46.76','9.44,46.76,9.52,46.82','9.68,46.44,9.82,46.56'):
        for lay in ('ch.swisstopo-karto.skitouren','ch.swisstopo-karto.schneeschuhrouten'):
            for x in suche(lay, b) if set(NUR)&set(SAC) else []: alle[(x['properties'].get('url_sac_de') or '').split('tourenportal/')[-1]] = x
    for k in [k for k in NUR if k in ASTRA]:
        lay, nr, *teil = ASTRA[k]; x = next(x for b in ('9.24,46.60,9.50,46.82','9.68,46.60,9.80,46.68','9.50,46.40,9.66,46.49','9.24,46.52,9.44,46.60') for x in suche('ch.astra.'+lay, b) if x['properties']['nrr'] == nr); v = x['properties']; g = x['geometry']['coordinates']; assert len(g) == 1; P = [tuple(p[:2]) for p in g[0]]
        if teil: i, j = (min(range(len(P)), key=lambda n: math.hypot((P[n][0]-q[0])*.69, P[n][1]-q[1])) for q in teil); P = P[i:j+1] if i < j else P[j:i+1][::-1]
        m = miss(P)
        A[k] = {'name': v['namer'], 'nr': nr, **({'teil': 1} if teil else {}), 'astra': [v['laenger'], v['hoeheaufr'], v['hoeheabr'], v['zeitstzir']], **m, 'zonen': zone(P), 'w': [[round(b, 5), round(a, 5)] for a, b in P]}
        print(k, json.dumps({a: b for a, b in A[k].items() if a != 'w'}, ensure_ascii=False), 'Start', A[k]['w'][0], 'Ziel', A[k]['w'][-1])
    for k in [k for k in NUR if k in SAC]:
        x = alle.get(SAC[k])
        if not x: print(k, 'fehlt'); continue
        v = x['properties']; P = spur(x['geometry']); m = miss(P)
        if m['ab'] > m['auf']: P = P[::-1]; m = miss(P)
        A[k] = {'name': v['target_name'], 'von': v['name'], 'hoehe': v['target_altitude'], 'sac': v['difficulty_de'], 'zeit': v['ascent_time_label'], 'auf_sac': v['ascent_altitude'], 'url': v['url_sac_de'], **m, 'zonen': zone(P), 'w': [[round(b, 5), round(a, 5)] for a, b in P]}
        print(k, json.dumps({a: b for a, b in A[k].items() if a not in ('w','url')}, ensure_ascii=False), 'Start', A[k]['w'][0])
    for k in [k for k in NUR if k in UEBER]:
        auf, nr = UEBER[k]; u = f'https://www.outdooractive.com/de/download.tour.gpx?i={nr}&project=outdooractive'; X = [(float(b), float(a), float(h)) for a, b, h in re.findall(r'<trkpt lat="([\d.]+)" lon="([\d.]+)">\s*<ele>([\d.]+)', hol(u).decode())]
        g = max(range(len(X)), key=lambda i: X[i][2]); O = [(b, a) for a, b in A[auf]['w']]; P = O+[p[:2] for p in X[g:]]
        A[k] = {'name': A[auf]['name'], 'rund': 1, 'auf': auf, 'ab_quelle': f'https://www.outdooractive.com/r/{nr}', **miss(P), 'zonen': zone(P), 'w': [[round(b, 5), round(a, 5)] for a, b in P]}
        print(k, json.dumps({a: b for a, b in A[k].items() if a != 'w'}, ensure_ascii=False), 'Naht am Gipfel', round(math.dist(hin.transform(*O[-1]), hin.transform(*X[g][:2]))), 'm, Ende zum Start', round(math.dist(hin.transform(*O[0]), hin.transform(*X[-1][:2]))), 'm')
    json.dump(A, open(Z, 'w'), separators=(',', ':'), ensure_ascii=False)
