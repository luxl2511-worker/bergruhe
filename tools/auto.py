"""Fahrzeit mit dem Auto von der Alpenrose in Innerferrera zu jedem Startort, schreibt daten/auto.json. Einfache Fahrt, Minuten aus Valhalla, Gegenprobe mit OSRM.
Beide rechnen dieselben Strecken. OSRM ist auf Bergstrassen zu schnell (Juf 18 Minuten, das Postauto braucht 33), darum zählt Valhalla (30).
Aufruf: SSL_CERT_FILE=/etc/ssl/certs/ca-certificates.crt uv run --no-project python tools/auto.py [kürzel ...]"""
import concurrent.futures as cf, datetime, json, pathlib, re, sys, time, urllib.parse, urllib.request
R = pathlib.Path(__file__).resolve().parent.parent
HALT = dict(re.findall(r"'(\w+)':'([^']+)'", re.search(r"ORT = \{.*?\}", (R/'tools/ziele.py').read_text(), re.S)[0]))
HALT |= {'and':'Andeer, posta','aus':'Ferrera, Ausserferrera','cro':'Avers, Cröt','cre':'Avers, Cresta','pue':'Avers, Pürt','jup':'Avers, Juppa','juf':'Avers, Juf'}
HALT |= {'era':'Lenzerheide/Lai, Rothornbahn','spo':'Lenzerheide/Lai, Val Sporz','rog':'Parsonz, vischnanca','ten':'Tenna, Mitte','dum':'Wergenstein, Dorf','fur':'S. Bernardino, Du Lagh','mel':'Lantsch/Lenz, Barbatschauns'}
HALT |= {'gug':'Silvaplana, Alp Güglia'}  # Start am Julier, nur mit dem Auto
HALT |= {'thu':'Thusis, Bahnhof','zil':'Zillis, posta','spu':'Chur, Brambrüeschbahn'}  # das Auto bleibt unten
BAHN = {'spu':16}  # Minuten der Bergbahn laut Fahrplan, kommen zur Autofahrt dazu
AR = re.search(r"\binn:\{[^}]*?p:\[([\d.]+),([\d.]+)\]", (R/'src/orte.js').read_text()); START = (float(AR[1]), float(AR[2]))
def hol(u, d=None):
    for n in range(5):
        try: return json.load(urllib.request.urlopen(urllib.request.Request(u, data=d and json.dumps(d).encode(), headers={'User-Agent':'wegdaten/1.0','Content-Type':'application/json'}), timeout=20))
        except OSError:
            if n == 4: raise
            time.sleep(1+2*n)
def eins(k):
    s = next(x for x in hol('https://transport.opendata.ch/v1/locations?'+urllib.parse.urlencode({'query':HALT[k],'type':'station'}))['stations'] if x['coordinate']['x']); z = (s['coordinate']['x'], s['coordinate']['y'])
    r = hol(f'https://router.project-osrm.org/route/v1/driving/{START[1]},{START[0]};{z[1]},{z[0]}?overview=false&steps=true'); w = r['routes'][0]
    v = hol('https://valhalla1.openstreetmap.de/route', {'locations':[{'lat':START[0],'lon':START[1]},{'lat':z[0],'lon':z[1]}],'costing':'auto'})['trip']['summary']
    st = [t.get('ref') or t.get('name') for t in w['legs'][0]['steps'] if t['distance'] > 1500]
    return k, round(w['duration']/60), round(v['time']/60), round(w['distance']/1000, 1), round(v['length'], 1), s['name'], z, round(r['waypoints'][1]['distance']), list(dict.fromkeys(filter(None, st)))
if __name__ == '__main__':
    NUR = sys.argv[1:]; Z = R/'daten/auto.json'; print('Start', START); O = json.loads(Z.read_text())['min'] if NUR else {}  # mit Kürzeln nur diese Orte, der Rest bleibt
    with cf.ThreadPoolExecutor(2) as ex:
        for x in ex.map(eins, NUR or HALT): print(*x, flush=True); O[x[0]] = x[2]+BAHN.get(x[0], 0)
    Z.write_text(json.dumps({'stand': datetime.date.today().isoformat(), 'min': O}, separators=(',', ':')))
