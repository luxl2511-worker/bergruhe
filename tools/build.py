"""Baut index.html aus src/, daten/ und den Schriften. Aufruf: build.py [raw_bus.json]"""
import base64, json, pathlib, re, sys
R = pathlib.Path(__file__).resolve().parent.parent
if len(sys.argv) > 1:
    raw = json.load(open(sys.argv[1])); H = {'Andeer, posta':'and','Ferrera, Ausserferrera':'aus','Ferrera, Innerferrera':'inn','Avers, Cröt':'cro','Avers, Cresta':'cre','Avers, Pürt':'pue','Avers, Juppa':'jup','Avers, Juf':'juf'}
    def trips(day):
        up, down = {}, {}
        for key in ('inn','juf','and'):
            for r in raw[day][key]:
                if r['dep'][:10] != day: continue
                s = {H[n]: t[11:16] for n, t in r['stops'] if n in H and t}
                if 'inn' not in s or len(s) < 2: continue
                ks = sorted(s, key=lambda k: s[k]); O = list(H.values())
                tgt = up if O.index(ks[-1]) > O.index(ks[0]) else down
                e = tgt.setdefault(s['inn'], {'r': int('RUB' in r['line'])}); e.update(s)
        return {'up': [up[k] for k in sorted(up)], 'down': [down[k] for k in sorted(down)]}
    T = {d: trips(d) for d in raw}
    assert T['2026-12-28'] == T['2026-12-29'] == T['2026-12-30'] == T['2026-12-31'], 'Werktage verschieden'
    assert T['2026-12-27'] == T['2027-01-01'] == T['2027-01-02'], 'Feiertage verschieden'
    json.dump({'wk': T['2026-12-28'], 'so': T['2026-12-27']}, open(R/'daten/bus.json','w'))
gpx = {}
for f in sorted((R/'daten/gpx').glob('*.gpx')):
    if f.stem in ('cap','macsur'): continue  # stecken in touren.json
    p = [(float(a), float(b)) for a, b in re.findall(r'<trkpt lat="([\d.]+)" lon="([\d.]+)"', f.read_text())]
    st = max(1, len(p)//110); gpx[f.stem] = [[round(a,5), round(b,5)] for a, b in p[::st]+[p[-1]]]
b64 = lambda n: base64.b64encode((R/'src/fonts'/n).read_bytes()).decode()
face = lambda fam, w, n: f"@font-face{{font-family:{fam};font-weight:{w};font-display:swap;src:url(data:font/woff2;base64,{b64(n)}) format('woff2')}}"
h = (R/'src/app.html').read_text()
h = h.replace('/*FONTS*/', face('Mona','400 700;font-stretch:100% 125%','Mona.woff2'))
h = h.replace('/*CSS*/', (R/'src/app.css').read_text())
h = h.replace('/*DATA*/', 'const GPX=%s,BUS=%s,GEL=%s,TOUR=%s,ZIELE=%s,FOTO=%s,GIPFEL=%s,BLICK=%s,HANG=%s,AUTOZEIT=%s;' % tuple(json.dumps(x, separators=(',',':'), ensure_ascii=False) for x in (gpx, *(json.load(open(R/f'daten/{n}.json')) for n in ('bus','gelaende','touren','ziele','fotos','gipfel')), {f.stem: json.loads(f.read_text()) for f in sorted((R/'karte/blick').glob('*.json'))}, json.load(open(R/'daten/hang.json')), json.load(open(R/'daten/auto.json')))))
# Die Module in src/ werden zu einem einzigen Skript, damit index.html auch als einzelne Datei läuft. Reihenfolge wie im Browser: erst was ein Modul braucht, dann das Modul
IMPORT = re.compile(r"^import (?:(?:\{([^}]*)\}|\* as \w+) from )?'([^']+)';\n", re.M); NAME = re.compile(r'^(?:export )?(?:async )?(?:function\*?|const|let|class) (\w+)', re.M)
def ordne(datei, fertig):
    if datei in fertig: return
    fertig[datei] = None; t = datei.read_text()  # None: gerade in Arbeit, Module dürfen einander brauchen
    for m in IMPORT.finditer(t):
        n = (datei.parent/m[2]).resolve()
        if n.is_relative_to(R/'src'): ordne(n, fertig)
    del fertig[datei]; fertig[datei] = t
def klebe(start, schon=()):
    fertig = {d: None for d in schon}; ordne(start, fertig); T = {d: t for d, t in fertig.items() if d not in schon}; N = [n for t in T.values() for n in NAME.findall(t)]
    assert len(N) == len(set(N)), f'Name doppelt: {[n for n in N if N.count(n) > 1]}'
    if schon:  # Was die Karte von der Seite holt, darf in der Karte nicht noch einmal anders heissen
        von = {n.strip() for d, t in T.items() for m in IMPORT.finditer(t) if m[1] and (d.parent/m[2]).resolve() in schon for n in m[1].split(',')}
        assert not von & set(N), f'Name verdeckt: {von & set(N)}'
    return T, '\n'.join(re.sub(r'^export (?=async |function|const |let |class )', '', IMPORT.sub('', t), flags=re.M) if d != start or not schon else IMPORT.sub('', t) for d, t in T.items())
APP, js = klebe(R/'src/start.js'); h = h.replace('/*JS*/', js)
# Die 3D-Karte ist eine eigene Datei, die erst beim Öffnen lädt. Was sie von der Seite braucht, findet sie dort als globale Namen
_, js = klebe(R/'src/karte/karte.js', APP); (R/'karte/karte.js').write_text("// Gebaut von tools/build.py aus src/karte/, hier nichts ändern\nimport * as M from './maplibre-gl.mjs';\n"+js)
assert not set((R/'src').glob('*.js'))-set(APP), 'nicht eingebaut: '+str(set((R/'src').glob('*.js'))-set(APP))
(R/'index.html').write_text(h); print(len(h)//1024, 'kB')
# Wegenetz für die Karte. Ändert sich der Inhalt nach dem Veröffentlichen, bekommt die Datei eine neue Nummer, denn sw.js hält sie fest
n = json.load(open(R/'daten/netz.geojson'))
for i, f in enumerate(n['features']):
    q = f['properties']; q['i'] = i
    if q.get('n','').startswith('Keine Routeninfo'): del q['n']
    f['geometry']['coordinates'] = json.loads(json.dumps(f['geometry']['coordinates']), parse_float=lambda x: round(float(x), 5))
(R/'karte/netz-1.json').write_text(json.dumps({'type':'FeatureCollection','features':[{'type':'Feature','properties':f['properties'],'geometry':f['geometry']} for f in n['features']]}, separators=(',',':'), ensure_ascii=False))
