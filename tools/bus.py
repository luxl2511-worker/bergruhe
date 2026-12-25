"""Fahrplan je Reisetag aus transport.opendata.ch. Aufruf: bus.py ziel.json"""
import json, sys, time, urllib.parse, urllib.request

DAYS = ['2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02']

def board(station, day, limit=45):
    q = urllib.parse.urlencode({'station': station, 'datetime': day + ' 05:00', 'limit': limit})
    for k in range(3):
        try:
            return json.load(urllib.request.urlopen('https://transport.opendata.ch/v1/stationboard?' + q, timeout=12))['stationboard']
        except Exception as e:
            err = e; time.sleep(1.5)
    raise err

out = {}
for day in DAYS:
    for key, st in (('inn', 'Ferrera, Innerferrera'), ('juf', 'Avers, Juf'), ('and', 'Andeer, posta')):
        rows = []
        for s in board(st, day, 120 if key == 'and' else 45):
            stops = [[p['station']['name'] or st, (p['departure'] or p['arrival'] or '')[:16]] for p in s['passList']]
            rows.append({'line': (s['category'] or '') + (s['number'] or ''), 'to': s['to'], 'dep': s['stop']['departure'][:16], 'stops': stops})
        out.setdefault(day, {})[key] = rows
json.dump(out, open(sys.argv[1], 'w'), ensure_ascii=False)
for day, v in out.items():
    print(day)
    for k, rows in v.items():
        print(' ', k, [f"{r['dep'][11:]} {r['line']} {r['to']}" for r in rows if r['dep'][:10] == day])
