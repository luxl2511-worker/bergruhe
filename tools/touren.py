"""Verkettet Wegspuren zu Touren, mit Profil und Sonnenfenstern.
Aufruf: uv run --no-project --with tifffile,imagecodecs,numpy python tools/touren.py dem.tif
dem.tif: https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N46_00_E009_00_DEM/Copernicus_DSM_COG_10_N46_00_E009_00_DEM.tif"""
import json, math, pathlib, re, sys
import sonne
R = pathlib.Path(__file__).resolve().parent.parent
W = {str(w['nr']): [(b, a) for l in w['g']['coordinates'] for a, b, *_ in l] for w in json.load(open(R/'daten/wege.json'))}
for k in ('cap','macsur'): W[k] = [(float(a), float(b)) for a, b in re.findall(r'<trkpt lat="([\d.]+)" lon="([\d.]+)"', (R/f'daten/gpx/{k}.gpx').read_text())]
RW = {r['id']: [tuple(p) for p in r['w']] for r in json.load(open(R/'daten/rundwege.json'))}
i = min(range(len(RW['niemet'])//2), key=lambda i: math.dist(RW['niemet'][i], (46.5190, 9.4335))); RW['kehren'] = RW.get('kehren') or RW['niemet'][:i+1]+RW['niemet'][:i][::-1]  # kurze Variante, Umkehr an den Kehren
SS = {r['id']: [tuple(p) for p in r['w']] for r in json.load(open(R/'daten/schneeschuh.json'))}; W.update(SS)
SK = {k: [tuple(p) for p in v['w']] for k, v in json.load(open(R/'daten/skitouren.json')).items()}; W.update(SK)  # Aufstieg, zurück denselben Weg
ID = json.load(open(R/'daten/ideen.json')); W.update({k: [tuple(p) for p in v['w']] for k, v in ID.items()})  # nicht bestätigte Ideen (tools/ideen.py)
W.update(RW); NUR = sys.argv[4:]  # Aufruf: dem.tif wege 2026-12-29 id ..., mit Kuerzeln nur diese Touren rechnen, der Rest bleibt
# '-' davor: Weg rueckwaerts
T = {'obergada':['GR-W_730'],'avers':['GR-W_730','375','GR-W_732'],'rhein':['-376','377'],'libi':['370'],'tanatzfrueh':['GR-W_728','GR-W_727'],'panell':['591'],'schams':['GR-W_719','-GR-W_718'],
     'bles':['SAC-bles','-SAC-bles'],'flue':['SAC-flue','-SAC-flue'],'cap':['cap'],'macsur':['macsur'],
     'dreib':['GR-S_101'],'sanb':['556'],'rappa':['SAC-rappa'],'suretta':['SAC-suretta','SAC-surettasee','-SAC-suretta'],'faller':['SAC-faller','-SAC-faller']}
m = lambda a, b: math.hypot((a[0]-b[0])*111195, (a[1]-b[1])*111195*math.cos(math.radians(a[0])))
def dp(P, tol=7):
    if len(P) < 3: return P
    a, b = P[0], P[-1]; k = math.cos(math.radians(a[0])); bx, by = (b[1]-a[1])*k*111195, (b[0]-a[0])*111195; L = math.hypot(bx, by); best = (0, 0)
    for i in range(1, len(P)-1):
        x, y = (P[i][1]-a[1])*k*111195, (P[i][0]-a[0])*111195
        d = abs(x*by-y*bx)/L if L > 1 else math.hypot(x, y)
        if d > best[0]: best = (d, i)
    return dp(P[:best[1]+1], tol)[:-1]+dp(P[best[1]:], tol) if best[0] > tol else [a, b]
def laeufe(v):
    r = []
    for t in v:
        if r and t-r[-1][1] <= 4: r[-1][1] = t
        else: r.append([t, t])
    return [x for x in r if x[1]-x[0] >= 10]
T.update({k: [k] for k in [*RW, *SS]}); AST = {k for k, v in json.load(open(R/'daten/skitouren.json')).items() if 'astra' in v and not v.get('teil') or v.get('rund')}; T.update({k: [k] if k in AST else [k, '-'+k] for k in SK if k != 'tschappina'}); T.update({k: [k] if v['rund'] else [k, '-'+k] for k, v in ID.items()})
out = json.load(open(R/'daten/touren.json')) if NUR else {}
for k, teile in T.items():
    if NUR and k not in NUR: continue
    P = []
    for t in teile:
        q = W[t.lstrip('-')]; q = q[::-1] if t[0] == '-' else q
        if P and m(P[-1], q[0]) > 120: print(k, 'Luecke', round(m(P[-1], q[0])), 'm vor', t)
        P += q
    km = 0; last = -9; prof = []
    for i, p in enumerate(P):
        if i: km += m(P[i-1], p)/1000
        if km-last >= .2 or i == len(P)-1:
            last = km; h, v = sonne.fenster(*p); prof.append([round(km, 2), round(h)]+[x for l in laeufe(v) for x in l])
    d = dp(P); out[k] = {'w': [[round(a, 5), round(b, 5)] for a, b in d], 'p': prof}
    first = min((x[2], x[0], x[1]) for x in prof if len(x) > 2)
    print(k, f'{km:.1f} km', len(P), '->', len(d), 'Punkte, Hoehe', min(x[1] for x in prof), max(x[1] for x in prof), 'erste Sonne', sonne.U(first[0]), first[1:])
json.dump(out, open(R/'daten/touren.json', 'w'), separators=(',', ':'))
