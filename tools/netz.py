"""Wegnetz und Größe des Offline-Pakets. Aufruf: uv run --no-project --with shapely --with pyproj --with pillow python tools/netz.py [wege|kacheln|pruefen]
wege: lädt die offenen Daten von data.geo.admin.ch (rund 230 MB nach /tmp/netz) und schreibt daten/netz.geojson
kacheln: zählt die Kacheln je Paket und misst Stichproben, Ergebnis in /tmp/netz/kacheln.json
pruefen: prüft daten/netz.geojson gegen die Rohdaten"""
import collections, gzip, hashlib, json, math, os, pathlib, random, sqlite3, statistics, struct, sys, time, urllib.error, urllib.request, zipfile
from concurrent.futures import ThreadPoolExecutor
if os.path.exists('/etc/ssl/certs/ca-certificates.crt'): os.environ.setdefault('SSL_CERT_FILE', '/etc/ssl/certs/ca-certificates.crt')
import shapely
from pyproj import Transformer
from shapely.geometry import LineString, box
from shapely.ops import linemerge, unary_union
R = pathlib.Path(__file__).resolve().parent.parent; ZIEL = R/'daten/netz.geojson'; TMP = pathlib.Path('/tmp/netz'); ROH = TMP/'daten'
BOX = (9.14, 46.38, 9.68, 46.84)  # West, Süd, Ost, Nord
TOL = 6  # Meter, mit 5 bleibt die Datei über 1,5 MB
UA = {'User-Agent': 'wegdaten/1.0'}
zu84 = Transformer.from_crs(2056, 4326, always_xy=True); zu95 = Transformer.from_crs(4326, 2056, always_xy=True)
STAC = 'https://data.geo.admin.ch/api/stac/v1/collections/'

def _t(t, a):
    import numpy as np; return np.column_stack(t.transform(a[:, 0], a[:, 1]))

gebiet95 = None
def gebiet():
    global gebiet95
    if gebiet95 is None: gebiet95 = shapely.transform(box(*BOX).segmentize(.02), lambda a: _t(zu95, a))
    return gebiet95

def hole(samml, passt='.gpkg'):
    """Neueste Datei einer Sammlung über STAC, liegt danach in ROH. Gibt den Pfad der GeoPackages zurück."""
    ziel = ROH/samml; ziel.mkdir(parents=True, exist_ok=True)
    if not list(ziel.glob('*.gpkg')):
        it = json.load(urllib.request.urlopen(urllib.request.Request(STAC+samml+'/items', headers=UA), timeout=60))['features'][0]
        url = next(a['href'] for n, a in it['assets'].items() if passt in n); dat = ziel/url.rsplit('/', 1)[1]; print('lade', url)
        with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=600) as r, open(dat, 'wb') as f:
            while b := r.read(1 << 20): f.write(b)
        if dat.suffix == '.zip':
            with zipfile.ZipFile(dat) as z: z.extractall(ziel)
            dat.unlink()
    return sorted(ziel.glob('*.gpkg'))

def geom(b):
    """GeoPackage-Kopf abschneiden, 2D"""
    n = {0: 0, 1: 32, 2: 48, 3: 48, 4: 64}[(b[3] >> 1) & 7]; return shapely.force_2d(shapely.from_wkb(bytes(b[8+n:])))

def lies(datei, tab):
    c = sqlite3.connect(f'file:{datei}?mode=ro', uri=True); c.row_factory = sqlite3.Row; W, S, O, N = gebiet().bounds
    pk = next(r['name'] for r in c.execute(f'pragma table_info("{tab}")') if r['pk'])
    for r in c.execute(f'select a.* from "{tab}" a join "rtree_{tab}_geom" r on a."{pk}"=r.id where r.maxx>=? and r.minx<=? and r.maxy>=? and r.miny<=?', (W, O, S, N)):
        g = geom(r['geom'])
        if g.intersects(gebiet()): yield r, g

def teile(g): return [t for t in (g.geoms if hasattr(g, 'geoms') else [g]) if t.geom_type == 'LineString' and t.length > 0]
def verbinde(gs):
    """Zusammenhängende Stücke verbinden. An Kreuzungen geht der geradeste Ast weiter, das spart viele kurze Linien."""
    m = linemerge([t for g in gs for t in teile(g)]); L = [list(t.coords) for t in teile(m)]; k = lambda p: (round(p[0], 1), round(p[1], 1))
    ende = collections.defaultdict(list)
    for i, l in enumerate(L):
        for s in (0, -1): ende[k(l[s])].append((i, s))
    def ri(l, s):
        a = l[s]; b = next((q for q in (l if s == 0 else l[::-1])[1:] if math.dist(a, q) > 10), l[-1] if s == 0 else l[0]); return math.atan2(b[1]-a[1], b[0]-a[0])
    paar = {}
    for es in ende.values():
        frei = set(es); w = sorted((abs(abs((ri(L[a[0]], a[1])-ri(L[b[0]], b[1])+math.pi) % (2*math.pi)-math.pi)-math.pi), a, b) for i, a in enumerate(es) for b in es[i+1:] if a[0] != b[0])
        for _, a, b in w:
            if a in frei and b in frei: paar[a] = b; paar[b] = a; frei -= {a, b}
    weg, aus = set(), []
    for start in [(i, s) for i in range(len(L)) for s in (0, -1) if (i, s) not in paar]+[(i, 0) for i in range(len(L))]:
        i, s = start
        if i in weg: continue
        p = []
        while i not in weg:
            weg.add(i); l = L[i] if s == 0 else L[i][::-1]; p += l if not p else l[1:]; n = paar.get((i, -1 if s == 0 else 0))
            if not n: break
            i, s = n
        aus.append(LineString(p))
    return aus

def linie(g):
    g = g.simplify(TOL, preserve_topology=False); aus = []
    for p in _t(zu84, shapely.get_coordinates(g)).tolist():
        q = [round(p[0], 5), round(p[1], 5)]
        if not aus or q != aus[-1]: aus.append(q)
    return aus if len(aus) > 1 else None

def zahl(x): x = round(x, 1); return int(x) if x == int(x) else x

def wege():
    F = []; roh = collections.Counter()
    def rein(a, gs, **p):
        for g in gs:
            c = linie(g)
            if not c: continue
            q = {'a': a, **{k: v for k, v in p.items() if v not in (None, '')}}; q.setdefault('km', max(.1, zahl(g.length/1000)) if g.length >= 50 else round(g.length/1000, 2))
            F.append({'type': 'Feature', 'properties': q, 'geometry': {'type': 'LineString', 'coordinates': c}})
    for s, tab, a in (('ch.astra.winterwanderwege', 'Winterwanderwege', 'w'), ('ch.astra.schneeschuhwanderwege', 'Schneeschuhwanderwege', 't')):
        for r, g in lies(hole(s)[0], tab):
            roh[a] += g.length; rein(a, verbinde([g]), n=r['NameR'], nr=r['NrR'], km=zahl(r['LaengeR']), hm=r['HoeheAufR'], min=r['ZeitStZiR'], k=r['TechnikR'] if a == 't' else None)
    for r, g in lies(next(d for d in hole('ch.swisstopo-karto.schneeschuhrouten') if 'routes' in d.name), 'snowshoe_routes_2056'):
        if r['discipline'] != 'snowshoe_tour': print('andere Disziplin:', r['discipline'])
        roh['r'] += g.length; rein('r', verbinde([g]), n=None if (r['name'] or '').startswith('Keine Routeninfo') else r['name'], nr=r['route_nr'], km=zahl(g.length/1000), hm=r['ascent_altitude'], min=r['ascent_time'], k=r['difficulty_de'])
    kl = collections.defaultdict(list)
    for r, g in lies(hole('ch.swisstopo.swisstlm3d-wanderwege')[0], 'tlm_strassen_strasse'): kl[r['wanderwege']].append(g); roh['s'] += g.length
    for k, v in kl.items(): rein('s', verbinde(v), k={'Wanderweg': 'wander', 'Bergwanderweg': 'berg', 'Alpinwanderweg': 'alpin'}[k])
    F.sort(key=lambda f: 'srtw'.index(f['properties']['a']))
    t = '{"type":"FeatureCollection","features":[\n'+',\n'.join(json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f in F)+'\n]}\n'
    ZIEL.write_text(t, encoding='utf8'); TMP.mkdir(exist_ok=True); (TMP/'roh.json').write_text(json.dumps(roh)); pruefen()

def pruefen():
    b = ZIEL.read_bytes(); F = json.loads(b)['features']; roh = json.loads((TMP/'roh.json').read_text())
    print(f'{len(b)/1e6:.2f} MB roh, {len(gzip.compress(b, 9))/1e6:.2f} MB gzip, {len(F)} Linien')
    lg = lambda f: LineString(_t(zu95, shapely.get_coordinates(LineString(f['geometry']['coordinates'])))).length/1000
    for a in 'swtr':
        x = [f for f in F if f['properties']['a'] == a]; print(a, len(x), 'Linien', len({(f['properties'].get('nr'), f['properties'].get('n')) for f in x}), 'Wege', f"{sum(map(lg, x)):.0f} km, roh {roh[a]/1000:.0f} km")
    P = [c for f in F for c in f['geometry']['coordinates']]; print('Rahmen', min(p[0] for p in P), min(p[1] for p in P), max(p[0] for p in P), max(p[1] for p in P), len(P), 'Punkte')
    s = collections.defaultdict(float); so = {}
    for f in F:
        p = f['properties']
        if p['a'] in 'wt': s[p['a'], p.get('nr'), p.get('n')] += lg(f); so[p['a'], p.get('nr'), p.get('n')] = p['km']
    for k in s:
        if k[1] in ('370', '371', '375', '376', '377', '591', '556', '557') or (k[0] != 'r' and abs(s[k]-so[k]) > .15*so[k]+.2): print('  ', *k, f'{s[k]:.1f} km gezeichnet, {so[k]} km angegeben')
    fehlt = [k for k in (('w', '370'), ('w', '371'), ('w', '375'), ('w', '376'), ('w', '377'), ('t', '591')) if not any(q[:2] == k for q in s)]; print('fehlt:', fehlt or 'nichts')

# ---------- Kacheln ----------
G = 'https://wmts.geo.admin.ch/1.0.0/'
LAGEN = {'karte': (G+'ch.swisstopo.pixelkarte-farbe-winter/default/current/3857/{}/{}/{}.jpeg'), 'hang': (G+'ch.swisstopo.hangneigung-ueber_30/default/current/3857/{}/{}/{}.png'),
         'wild': (G+'ch.bafu.wrz-wildruhezonen_portal/default/current/3857/{}/{}/{}.png'), 'dem': 'https://tiles.mapterhorn.com/{}/{}/{}.webp'}
# West, Süd, Ost, Nord: Avers und Val Ferrera, Rheinwald, San Bernardino, Schams, Dreibündenstein mit Feldis und Brambrüesch
KAESTEN = [(9.38, 46.38, 9.67, 46.57), (9.15, 46.49, 9.42, 46.61), (9.14, 46.43, 9.25, 46.55), (9.34, 46.55, 9.53, 46.69), (9.42, 46.76, 9.57, 46.84)]
NAH = 400  # Meter neben einem Weg

def xy(lon, lat, z): n = 2**z; return int((lon+180)/360*n), int((1-math.asinh(math.tan(math.radians(lat)))/math.pi)/2*n)
def rand(z, x, y): n = 2**z; b = lambda j: math.degrees(math.atan(math.sinh(math.pi*(1-2*j/n)))); return box(x/n*360-180, b(y+1), (x+1)/n*360-180, b(y))
def menge(g, z):
    shapely.prepare(g); W, S, O, N = g.bounds; a, b = xy(W, N, z); c, d = xy(O, S, z)
    return {(z, i, j) for i in range(a, c+1) for j in range(b, d+1) if g.intersects(rand(z, i, j))}
def nah(arten):
    L = [LineString(_t(zu95, shapely.get_coordinates(LineString(f['geometry']['coordinates'])))) for f in json.loads(ZIEL.read_text())['features'] if f['properties']['a'] in arten]
    return shapely.transform(unary_union([l.buffer(NAH) for l in L]).segmentize(500), lambda a: _t(zu84, a))

def eine(job):
    """Eine Kachel laden, Antwort in (Status, Bytes, leer)"""
    lage, k = job; from PIL import Image; import io
    for v in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(LAGEN[lage].format(*k), headers=UA), timeout=60) as r: b = r.read(); s = r.status
            time.sleep(.25); leer = s != 200 or (lage in ('hang', 'wild') and Image.open(io.BytesIO(b)).convert('RGBA').getextrema()[3][1] == 0); return s, len(b), leer
        except urllib.error.HTTPError as e:
            if e.code == 403: raise
            if e.code != 429 and e.code < 500: return e.code, 0, True
        except (urllib.error.URLError, TimeoutError): pass
        time.sleep(2**v)
    return 0, 0, None

def kacheln():
    random.seed(7); g = unary_union([box(*k) for k in KAESTEN]); ganz = {z: menge(g, z) for z in range(10, 16)}
    n1, n2 = nah('swtr').intersection(g), nah('wtr').intersection(g); weg15, win15 = menge(n1, 15), menge(n2, 15)
    ROHD = TMP/'proben.json'; P = json.loads(ROHD.read_text()) if ROHD.exists() else {}
    def probe(lage, m, n):
        """n None: alle Kacheln, sonst eine Stichprobe"""
        m = sorted(m); w = m if n is None else random.sample(m, min(n, len(m))); neu = [k for k in w if f'{lage}/{k}' not in P]
        with ThreadPoolExecutor(4) as ex:
            for k, e in zip(neu, ex.map(eine, [(lage, k) for k in neu])): P[f'{lage}/{k}'] = e
        ROHD.write_text(json.dumps(P)); e = [P[f'{lage}/{k}'] for k in w]; b = [q[1] for q in e]
        return {'zahl': len(m), 'n': len(w), 'mittel': statistics.mean(b), 'streu': statistics.pstdev(b), 'leer': sum(bool(q[2]) for q in e), 'fehlt': sum(q[0] != 200 for q in e), 'mb': statistics.mean(b)*len(m)/1e6}
    E = {}
    for lage in LAGEN:
        for z, m in ganz.items(): E[f'{lage} {z}'] = probe(lage, m, None if lage in ('hang', 'wild') and z < 15 else 25)
    E['karte 15 Wege'] = probe('karte', weg15, 60); E['karte 15 Winterwege'] = probe('karte', win15, 60); E['hang 15 Wege'] = probe('hang', weg15, 25); E['wild 15 Wege'] = probe('wild', weg15, 25)
    for k, e in E.items(): print(f"{k:22} {e['zahl']:5} Kacheln, n={e['n']:4}, {e['mittel']/1000:6.1f} kB ± {e['streu']/1000:5.1f}, leer {e['leer']}, nicht 200: {e['fehlt']}, {e['mb']:6.1f} MB")
    basis = [f'karte {z}' for z in range(10, 15)]+[f'{l} {z}' for l in ('hang', 'wild') for z in range(10, 15)]+[f'dem {z}' for z in range(10, 14)]
    for name, l in {'A alles bis 15': basis+['karte 15'], 'B bis 14, Karte 15 an allen Wegen': basis+['karte 15 Wege'], 'C bis 14, Karte 15 an Winterwegen': basis+['karte 15 Winterwege'], 'D nur bis 14': basis, 'Z wirklich alles in jeder Lage bis 15': [f'{l} {z}' for l in LAGEN for z in range(10, 16)]}.items():
        print(f"{name:40} {sum(E[k]['zahl'] for k in l):6} Kacheln {sum(E[k]['mb'] for k in l):6.0f} MB, davon geo.admin {sum(E[k]['zahl'] for k in l if k[:3] != 'dem')}, ± {1.96*math.sqrt(sum((0 if E[k]['n']==E[k]['zahl'] else E[k]['zahl']*E[k]['streu']/math.sqrt(E[k]['n']))**2 for k in l))/1e6:.0f} MB")
    (TMP/'kacheln.json').write_text(json.dumps(E, indent=1))

if __name__ == '__main__':
    {'wege': wege, 'kacheln': kacheln, 'pruefen': pruefen}[sys.argv[1] if len(sys.argv) > 1 else 'wege']()
