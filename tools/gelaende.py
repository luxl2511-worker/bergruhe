"""Talprofil, Grate und Sonnenfenster aus dem swisstopo-Hoehenmodell. Aufruf: gelaende.py raw_bus.json ziel.json"""
import concurrent.futures as cf, datetime as dt, json, math, sys, time, urllib.parse, urllib.request

def lv95(lat, lon):
    p = (lat*3600-169028.66)/10000; l = (lon*3600-26782.5)/10000
    e = 2600072.37+211455.93*l-10938.51*l*p-0.36*l*p*p-44.54*l**3
    n = 1200147.07+308807.95*p+3745.25*l*l+76.63*p*p-194.56*l*l*p+119.79*p**3
    return e, n

def profile(pts, n):
    body = urllib.parse.urlencode({'geom': json.dumps({'type':'LineString','coordinates':[[round(a,1),round(b,1)] for a,b in pts]}),'sr':2056,'nb_points':n,'distinct_points':'true'}).encode()
    for k in range(4):
        try:
            r = json.load(urllib.request.urlopen(urllib.request.Request('https://api3.geo.admin.ch/rest/services/profile.json', body), timeout=12))
            return [(x['dist'], x['alts']['COMB']) for x in r]
        except Exception as e: err = e; time.sleep(1+k)
    raise err

def sun(day, minute):
    """Azimut, Hoehe in Grad (NOAA), minute = lokale Zeit MEZ."""
    d = (dt.date.fromisoformat(day)-dt.date(2000,1,1)).days - .5 + (minute-60)/1440
    g = math.radians((357.529+.98560028*d)%360); q = (280.459+.98564736*d)%360
    L = math.radians(q+1.915*math.sin(g)+.02*math.sin(2*g)); e = math.radians(23.439)
    ra = math.atan2(math.cos(e)*math.sin(L), math.cos(L)); de = math.asin(math.sin(e)*math.sin(L))
    return d, ra, de

def altaz(day, minute, lat, lon):
    d, ra, de = sun(day, minute); la = math.radians(lat)
    lst = math.radians((280.46062+360.98564737*d+lon)%360); h = lst-ra
    alt = math.asin(math.sin(la)*math.sin(de)+math.cos(la)*math.cos(de)*math.cos(h))
    az = math.atan2(-math.sin(h), math.tan(de)*math.cos(la)-math.sin(la)*math.cos(h))
    return math.degrees(alt), math.degrees(az)%360

ORTE = {'and':(46.6035,9.4262),'inn':(46.5211,9.4429),'cro':(46.4790,9.4875),'jup':(46.4535,9.5482),'juf':(46.4450,9.5795)}
WEG = [(46.6035,9.4262),(46.5848,9.4275),(46.5700,9.4370),(46.5584,9.4393),(46.5400,9.4390),(46.5211,9.4429),(46.5050,9.4560),(46.4880,9.4760),(46.4790,9.4875),(46.4680,9.5130),(46.4656,9.5251),(46.4535,9.5482),(46.4450,9.5795)]
if __name__ == '__main__':
    ex = cf.ThreadPoolExecutor(6); out = {}
    path = [lv95(*p) for p in WEG]
    seg = [math.dist(a,b) for a,b in zip(path,path[1:])]; tot = sum(seg)
    def at(s):
        for (a,b),l in zip(zip(path,path[1:]),seg):
            if s <= l: return a[0]+(b[0]-a[0])*s/l, a[1]+(b[1]-a[1])*s/l
            s -= l
        return path[-1]
    N = 44; mids = [at(tot*i/(N-1)) for i in range(N)]
    def trans(i, sg):
        x, y = mids[i]; p = profile([(x,y),(x+sg*5000,y+sg*1500)], 60); return max(a for _,a in p)
    def low(i):
        x, y = mids[i]; return min(a for _,a in profile([(x-350,y),(x+350,y)], 30))
    out['tal'] = [round(v) for v in ex.map(low, range(N))]
    out['ost'] = [round(v) for v in ex.map(lambda i: trans(i,1), range(N))]
    out['west'] = [round(v) for v in ex.map(lambda i: trans(i,-1), range(N))]
    out['ort'] = {}
    for k,p in ORTE.items():
        q = lv95(*p); i = min(range(N), key=lambda i: math.dist(q, mids[i])); out['ort'][k] = round(i/(N-1),3)
    out['sonne'] = {}
    AZ = list(range(120,246,5))
    for k,p in ORTE.items():
        x, y = lv95(*p)
        def hor(az):
            r = math.radians(az-(p[1]-7.4386)*math.sin(math.radians(p[0])))  # Meridiankonvergenz: LV95-Nord ist nicht Geografisch-Nord
            q = profile([(x,y),(x+14000*math.sin(r), y+14000*math.cos(r))], 280)
            h0 = q[0][1]+2
            return max(math.degrees(math.atan2(a-h0-(d*d)/(2*7.4e6), d)) for d,a in q if d > 60)
        H = list(ex.map(hor, AZ)); vis = []
        for m in range(8*60, 17*60, 5):
            alt, az = altaz('2026-12-30', m, *p)
            if alt > 0 and AZ[0] <= az <= AZ[-1]:
                j = min(int((az-AZ[0])//5), len(AZ)-2); f = (az-AZ[j])/5
                if alt > H[j]*(1-f)+H[j+1]*f: vis.append(m)
        runs = []
        for m in vis:
            if runs and m-runs[-1][1] <= 5: runs[-1][1] = m
            else: runs.append([m,m])
        out['sonne'][k] = [[a,b] for a,b in runs if b-a >= 10]
        print(k, [f'{a//60}:{a%60:02}-{b//60}:{b%60:02}' for a,b in out['sonne'][k]], [round(h) for h in H])
    print('check', altaz('2026-12-28', 12*60+24, 46.52, 9.44))
    json.dump(out, open(sys.argv[1],'w')); print(out['tal'], out['ost'], out['west'], out['ort'])
