"""Titelbilder: Blick aus dem Höhenmodell, je Bildpunkt Normale, Weite, Farbe und wann die Sonne hinkommt.
blick.py laden <cache>                       Gelände (Mapterhorn) und Luftbild (swisstopo) holen
blick.py probe <cache> <name> <bild.jpg>     schnelle Vorschau bei Mittagslicht
blick.py bauen <cache> <name>                karte/blick/<name>-*.webp und .json schreiben"""
import concurrent.futures as cf, io, json, math, pathlib, sys, urllib.request
import numpy as np
from PIL import Image, ImageFilter
from numba import njit, prange
R = pathlib.Path(__file__).resolve().parent.parent; Z = 13; N = 2**Z; K = 512
W0, S0, O0, N0 = 9.28, 46.36, 9.68, 46.62
G = math.pi/180
mx = lambda lo: (lo+180)/360*N*K
my = lambda la: (.5-math.log((1+math.sin(la*G))/(1-math.sin(la*G)))/(4*math.pi))*N*K
X0, X1, Y0, Y1 = int(mx(W0)//K), int(mx(O0)//K), int(my(N0)//K), int(my(S0)//K)
M = 40075016.7*math.cos(46.48*G)/N/K   # Meter je Rasterpunkt
# Standort, Höhe über Boden, Richtung, Neigung, Öffnung waagrecht
BLICK = json.loads((R/'daten/blick.json').read_text()) if (R/'daten/blick.json').exists() else {}

def hol(u, pfad):
    if not pfad.exists():
        for k in range(4):
            try: pfad.write_bytes(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent':'terrain-render'}), timeout=30).read()); break
            except Exception as e: err = e
        else: raise err
    return Image.open(pfad)
def laden(c):
    H = np.zeros(((Y1-Y0+1)*K, (X1-X0+1)*K), np.float32); F = np.zeros(H.shape+(3,), np.uint8)
    def eins(t):
        x, y = t; a = np.asarray(hol(f'https://tiles.mapterhorn.com/{Z}/{x}/{y}.webp', c/f'k/h{x}_{y}.webp').convert('RGB')).astype(np.float32)
        s = np.s_[(y-Y0)*K:(y-Y0+1)*K, (x-X0)*K:(x-X0+1)*K]; H[s] = a[...,0]*256+a[...,1]+a[...,2]/256-32768
        im = Image.new('RGB', (512,512))
        for i in (0,1):
            for j in (0,1): im.paste(hol(f'https://wmts.geo.admin.ch/1.0.0/ch.swisstopo.swissimage/default/current/3857/{Z+1}/{2*x+i}/{2*y+j}.jpeg', c/f'k/l{2*x+i}_{2*y+j}.jpg').convert('RGB'), (256*i,256*j))
        F[s] = np.asarray(im)
    with cf.ThreadPoolExecutor(8) as ex: list(ex.map(eins, [(x,y) for x in range(X0,X1+1) for y in range(Y0,Y1+1)]))
    np.save(c/'h.npy', H); np.save(c/'f.npy', F); print(H.shape, H.min(), H.max(), 'm je Punkt', M)

@njit(fastmath=True)
def bil(A, x, y):
    i = int(x); j = int(y); f = x-i; g = y-j
    return (A[j,i]*(1-f)+A[j,i+1]*f)*(1-g)+(A[j+1,i]*(1-f)+A[j+1,i+1]*f)*g
@njit(parallel=True, fastmath=True)
def strahl(H, px, py, pz, az, pitch, F, w, h, M, weit):
    """je Bildpunkt Rasterort und Entfernung, -1 = Himmel"""
    P = np.full((h, w, 3), -1., np.float32); sy, sx = H.shape
    ca, sa, cp, sp = math.cos(az), math.sin(az), math.cos(pitch), math.sin(pitch)
    for u in prange(w):
        a = (u+.5-w/2)/F; t = 3.; start = t
        for v in range(h-1, -1, -1):   # von unten nach oben, die Entfernung wächst
            b = -(v+.5-h/2)/F; fo = cp-b*sp; up = sp+b*cp; e = a*ca+fo*sa; n = -a*sa+fo*ca
            t = start; ok = False; lt = t
            while t < weit:
                x = px+e*t/M; y = py-n*t/M
                if x < 1 or y < 1 or x >= sx-2 or y >= sy-2: break
                d = pz+up*t-t*t/1.52e7-bil(H,x,y)   # Erdkrümmung mit Refraktion
                if d <= 0:
                    lo, hi = lt, t
                    for _ in range(14):
                        m = (lo+hi)/2
                        if pz+up*m-m*m/1.52e7-bil(H,px+e*m/M,py-n*m/M) <= 0: hi = m
                        else: lo = m
                    P[v,u,0] = px+e*hi/M; P[v,u,1] = py-n*hi/M; P[v,u,2] = hi; start = max(3., lo*.985); ok = True; break
                lt = t; t += max(1.5, min(d*.35, 60.)) if t < 4000 else max(6., min(d*.4, 120.))
            if not ok: break
    return P
def sonne(tag, minute, la=46.5, lo=9.48):
    d = (np.datetime64(tag)-np.datetime64('2000-01-01')).astype(int)-.5+(minute-60)/1440; g = (357.529+.98560028*d)*G; l = (280.459+.98564736*d+1.915*math.sin(g)+.02*math.sin(2*g))*G; e = 23.439*G
    ra = math.atan2(math.cos(e)*math.sin(l), math.cos(l)); de = math.asin(math.sin(e)*math.sin(l)); h = (280.46062+360.98564737*d+lo)*G-ra
    return math.asin(math.sin(la*G)*math.sin(de)+math.cos(la*G)*math.cos(de)*math.cos(h)), math.atan2(-math.sin(h), math.tan(de)*math.cos(la*G)-math.sin(la*G)*math.cos(h))
@njit(parallel=True, fastmath=True)
def licht(H, P, hoch, az, M):
    """Anteil Sonne je Bildpunkt, 1 = frei"""
    h, w, _ = P.shape; L = np.zeros((h, w), np.float32); sy, sx = H.shape; ex, ny, t0 = math.sin(az), math.cos(az), math.tan(hoch)
    if hoch <= 0: return L
    for v in prange(h):
        for u in range(w):
            if P[v,u,2] < 0: continue
            x0, y0 = P[v,u,0], P[v,u,1]; z0 = bil(H,x0,y0)+1.5; s = 8.; m = 1.
            while True:
                z = z0+t0*s
                if z > 3500: break
                x = x0+ex*s/M; y = y0-ny*s/M
                if x < 1 or y < 1 or x >= sx-2 or y >= sy-2: break
                k = (z-bil(H,x,y))/(s*.0093+2)+.5   # weicher Rand wie bei der echten Sonnenscheibe
                if k < m: m = k
                if m <= 0: m = 0; break
                s += max(7., min((z-bil(H,x,y))*.5, 150.))
            L[v,u] = m
    return L
def normalen(H, P, F):
    x, y, d = P[...,0], P[...,1], P[...,2]; r = np.clip(d/F/M*.9, .9, 14)
    def h(a, b):
        a = np.clip(a, 0, H.shape[1]-2); b = np.clip(b, 0, H.shape[0]-2); i = a.astype(int); j = b.astype(int); f = a-i; g = b-j
        return (H[j,i]*(1-f)+H[j,i+1]*f)*(1-g)+(H[j+1,i]*(1-f)+H[j+1,i+1]*f)*g
    dx = (h(x+r,y)-h(x-r,y))/(2*r*M); dy = -(h(x,y+r)-h(x,y-r))/(2*r*M); n = np.stack([-dx, -dy, np.ones_like(dx)], -1)
    return n/np.linalg.norm(n, axis=-1, keepdims=True)
def farbe(H, F, P, n, f):
    """Winterfarbe: Wald aus dem Luftbild, Fels wo es steil ist, sonst Schnee"""
    x = np.clip(P[...,0].astype(int), 0, F.shape[1]-1); y = np.clip(P[...,1].astype(int), 0, F.shape[0]-1); c = F[y,x].astype(np.float32)/255
    from scipy.ndimage import map_coordinates as mk
    r = np.stack([mk(F[...,i], [P[...,1], P[...,0]], order=1, mode='nearest') for i in range(3)], -1).astype(np.float32)/255; c = r
    hell = c.mean(-1); hoehe = H[y,x]; gruen = c[...,1]-(c[...,0]+c[...,2])/2
    wald = np.clip((.36-hell)/.13, 0, 1)*np.clip((2150-hoehe)/150, 0, 1)*np.clip((gruen+.03)/.05, 0, 1)
    fels = np.clip((.78-n[...,2])/.2, 0, 1)*np.clip((.72-hell)/.3, .25, 1)*(1-wald)
    sch = np.array([.93,.955,.985]); wa = np.array([.105,.15,.15])+np.clip(hell-.15, 0, .3)[...,None]*.9; fe = np.array([.34,.35,.38])*(.6+hell[...,None]*.9)
    a = sch*(1-(wald+fels).clip(0,1)[...,None])+wa*wald[...,None]+fe*fels[...,None]
    return a.astype(np.float32), wald
def szene(c, name, w, h):
    b = BLICK[name]; H = np.load(c/'h.npy', mmap_mode=None); px, py = mx(b['lo'])-X0*K, my(b['la'])-Y0*K; pz = float(bil(H,px,py))+b['ueber']; F = w/2/math.tan(b['fov']*G/2)
    P = strahl(H, px, py, pz, b['az']*G, b['neig']*G, F, w, h, M, 26000.); return b, H, P, F, (px, py, pz)
def zeichne(alb, n, P, L, tag, minute):
    hoch, az = sonne(tag, minute); s = np.array([math.sin(az)*math.cos(hoch), math.cos(az)*math.cos(hoch), math.sin(hoch)]); d = np.clip((n*s).sum(-1), 0, 1)*L
    him = np.array([.42,.56,.80]); warm = np.array([1.35,1.2,1.0]); c = alb*(him*(.35+.4*n[...,2:3])+warm*d[...,None]*1.25); f = 1-np.exp(-P[...,2:3]/26000); c = c*(1-f)+np.array([.66,.77,.9])*f
    g = np.linspace(0,1,P.shape[0])[:,None,None]; sky = np.array([.30,.50,.78])*(1-g)+np.array([.75,.86,.95])*g; return np.where(P[...,2:3]<0, sky, c)
def main():
    was, c = sys.argv[1], pathlib.Path(sys.argv[2]); (c/'k').mkdir(parents=True, exist_ok=True)
    if was == 'laden': return laden(c)
    name = sys.argv[3]
    if was == 'probe':
        b, H, P, F, _ = szene(c, name, 390, 640); n = normalen(H, P, F); alb, _ = farbe(H, np.load(c/'f.npy', mmap_mode='r'), P, n, F); mi = int(sys.argv[5]) if len(sys.argv) > 5 else 690
        L = licht(H, P, *sonne('2026-12-29', mi), M); im = zeichne(alb, n, P, L, '2026-12-29', mi); Image.fromarray((np.clip(im,0,1)**.8*255).astype(np.uint8)).save(sys.argv[4], quality=88)
    if was == 'bauen': bauen(c, name)
T0, T1 = 460, 1010   # Minuten, auf 0 bis 255 abgebildet
def bauen(c, name, w=1024, h=1152, ss=1.5):
    aus = R/'karte/blick'; aus.mkdir(exist_ok=True); W, Q = int(w*ss), int(h*ss); b, H, P, F, k = szene(c, name, W, Q); n = normalen(H, P, F); alb, wald = farbe(H, np.load(c/'f.npy', mmap_mode='r'), P, n, F); da = (P[...,2] > 0).astype(np.float32)
    # längstes Stück Sonne am Tag: Anfang und Ende auf die Minute zwischen den Rechenschritten
    ZT = list(range(T0, T1+1, 11)); auf = np.full(da.shape, T1, np.float32); zu = np.full(da.shape, T0, np.float32); a0 = auf.copy(); alt = np.zeros(da.shape, np.float32)
    for i, t in enumerate(ZT):
        L = licht(H, P, *sonne('2026-12-29', t), M); an = (L >= .5)&(alt < .5); ab = (L < .5)&(alt >= .5); f = np.where(abs(L-alt) > 1e-3, (.5-alt)/np.where(abs(L-alt) > 1e-3, L-alt, 1), 0); z = t-11+11*f
        a0 = np.where(an, z if i else t, a0); ende = np.where(ab, z, np.where((i == len(ZT)-1)&(L >= .5), T1, 0)); besser = (ende > 0)&(ende-a0 > zu-auf); auf = np.where(besser, a0, auf); zu = np.where(besser, ende, zu); alt = L
    q = lambda v: ((v-T0)/(T1-T0)).clip(0, 1); tief = np.where(da > 0, np.log(np.maximum(P[...,2], 300)/300)/math.log(26000/300), 1)
    def raus(a, art, g):
        # Farbe über den Grat hinaus ziehen, damit am Himmel kein dunkler Saum entsteht
        g0 = Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).resize((w,h), Image.BOX); g0.save(aus/f'{name}-{art}.webp', quality=g, method=6); return g0
    oben = np.argmax(da > 0, 0); 
    for A in (n, alb):
        for u in range(W): A[:oben[u],u] = A[min(oben[u]+1, Q-1),u]
    for A in (auf, zu, tief):
        for u in range(W): A[:oben[u],u] = A[min(oben[u]+1, Q-1),u]
    raus(np.stack([n[...,0]*.5+.5, n[...,1]*.5+.5, tief], -1), 'n', 88); raus(alb, 'f', 82); 
    klein = lambda a: np.asarray(Image.fromarray((np.clip(a,0,1)*255+.5).astype(np.uint8)).resize((w,h), Image.BOX))
    Image.fromarray(np.concatenate([klein(q(auf)), klein(da), klein(q(zu))], 1)).convert('RGB').save(aus/f'{name}-s.webp', quality=86, method=6)  # grau nebeneinander, damit Schattenkanten scharf bleiben
    # Gipfel mit Lage im Bild
    G0 = []; px, py, pz = k; fo = F/ss
    for hoehe, nam, la, lo in json.loads((R/'daten/gipfel.json').read_text()):
        e, no = (mx(lo)-X0*K-px)*M, -(my(la)-Y0*K-py)*M; d = math.hypot(e, no); a = b['az']*G; vor = e*math.sin(a)+no*math.cos(a); sei = e*math.cos(a)-no*math.sin(a); dz = hoehe+15-pz-d*d/1.52e7; cp, sp = math.cos(b['neig']*G), math.sin(b['neig']*G); f = vor*cp+dz*sp; o = dz*cp-vor*sp
        if f < 800 or d > 24000: continue
        u, v = w/2+fo*sei/f, h/2-fo*o/f
        if not (20 < u < w-20 and 0 < v < h): continue
        i, j = int(u*ss), int(v*ss); fern = P[min(Q-1,j+6):min(Q-1,j+22), max(0,i-6):i+6, 2]
        if fern.size and fern.max() > d*.93 : G0.append([nam, hoehe, round(u/w,4), round(v/h,4), round(d/1000,1)])
    (aus/f'{name}.json').write_text(json.dumps({'gipfel':G0,'t':[T0,T1]}, ensure_ascii=False))
    L = np.clip(np.minimum(660-auf, zu-660)/6+.5, 0, 1)*da; im = zeichne(alb, n, P, L, '2026-12-29', 660); Image.fromarray((np.clip(im,0,1)**.8*255).astype(np.uint8)).resize((w,h), Image.LANCZOS).save(c/f'{name}.png')
    print(name, G0, {p.name: p.stat().st_size//1024 for p in aus.glob(name+'*')})
if __name__ == '__main__': main()
