"""Verbindungen Innerferrera <-> Ausgangsorte der Tagestouren, je Reisetag. Aufruf: ziele.py ziel.json [kürzel ...]
Mit Kürzeln werden nur diese Orte neu geholt und in die Datei gemischt."""
import concurrent.futures as cf, json, sys, time, urllib.parse, urllib.request
TAGE = ['2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02']
HEIM = 'Ferrera, Innerferrera'; ORT = {'mat':'Mathon, Dorf','suf':'Sufers, Dorf','hin':'Hinterrhein, Dorf','spl':'Splügen, Dorf',
  'sbe':'S. Bernardino, Villaggio','fed':'Feldis/Veulden, Sesselb. Mutta','loh':'Lohn GR, Dorf','sar':'Sarn, Lescha','bgn':'Bergün/Bravuogn','gla':'Tschappina, Glaspass','nuf':'Nufenen, Dorf','dal':'Präz, Dalin','tem':'Tenna, Mitte','thu':'Thusis, Bahnhof','zil':'Zillis, posta','prd':'Churwalden, Bergbahnen'}
UM = {'fed':5,'sar':3,'bgn':3,'gla':4,'dal':3,'tem':5,'prd':4}  # so viele Fahrten sind erlaubt, sonst zwei
def hol(a, b, d, t):
    q = urllib.parse.urlencode({'from':a,'to':b,'date':d,'time':t,'limit':6})
    for k in range(4):
        try: return json.load(urllib.request.urlopen('https://transport.opendata.ch/v1/connections?'+q, timeout=12))['connections']
        except Exception as e: err = e; time.sleep(1.5)
    raise err
def lauf(j):
    k, a, b, d = j; R = {}
    for t in ('06:30','10:00','13:00','16:00'):
        for c in hol(a, b, d, t):
            s = [x['journey'] for x in c['sections'] if x.get('journey')]
            if c['from']['departure'][:10] != d or len(s) > UM.get(k[:3], 2) or any((x['category'] or '').startswith('RUB') for x in s): continue
            ab, an = c['from']['departure'][11:16], c['to']['arrival'][11:16]
            if '06:30' <= ab < an and (ab not in R or an < R[ab]): R[ab] = an
    return k, d, sorted(R.items())
PAARE = {'hin_suf':('Hinterrhein, Dorf','Sufers, Dorf'),'loh_mat':('Lohn GR, Dorf','Mathon, Dorf')}  # zurück zum Auto nach einer Überschreitung
J = [(k, *v, d) for d in TAGE for k, v in PAARE.items() if not sys.argv[2:] or k in sys.argv[2:]] + [(z+r, *( (HEIM,n) if r == '_hin' else (n,HEIM) ), d) for d in TAGE for z, n in ORT.items() if not sys.argv[2:] or z in sys.argv[2:] for r in ('_hin','_rueck')]
out = json.load(open(sys.argv[1])) if sys.argv[2:] else {d: {} for d in TAGE}
with cf.ThreadPoolExecutor(6) as ex:
    for k, d, v in ex.map(lauf, J): out[d][k] = v
json.dump(out, open(sys.argv[1],'w'), separators=(',',':'))
g = {}
for d in TAGE: g.setdefault(json.dumps(out[d]), []).append(d[5:])
for v, t in g.items():
    print(t)
    for k, x in json.loads(v).items(): print('  ', k, ' '.join(a+'>'+b for a, b in x))
