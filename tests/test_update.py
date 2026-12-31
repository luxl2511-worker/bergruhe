"""Update von einer alten Version auf diese: test_update.py <chromium> <url, hier ohne Wirkung> <bildordner> [alter Stand in git]
Ein eigener Server liefert erst den alten Stand, dann diesen. So bleiben Adresse, Service Worker und Speicher gleich wie auf dem Handy.
Geprüft: gespeicherte Daten und geladene Karten bleiben, eine noch offene alte Seite kommt beim Tipp auf 3D auf den neuen Stand, alles geht danach ohne Netz."""
import asyncio, functools, http.server, io, pathlib, re, subprocess, sys, tarfile, tempfile, threading
from playwright.async_api import async_playwright
CH, OUT = sys.argv[1], sys.argv[3]; ALT = sys.argv[4] if len(sys.argv) > 4 else 'c2f34b0'; R = pathlib.Path(__file__).resolve().parent.parent; fehl = []
def pruef(n, ok, info=''): print(('gut    ' if ok else 'FEHLER ')+n, '' if ok else info, flush=True); ok or fehl.append(n)
DATEN = {'eigen':[{'id':'d1','t':'2026-12-28T09:00:00','typ':'Datei','km':3,'hm':100,'min':60}], 'spur.d1':{'w':[[46.5,9.4],[46.51,9.41]],'h':None}, 'buch':{'2026-12-28':'Still & schön'}, 'schuhe':True, 'auto':True, 'fruehT':{'2026-12-29':True},
         'pass':{'sarn':True}, 'steht':{'2026-12-30':['feldis']}, 'termin':{'2026-12-29':'18:00'}, 'sort':{'k':'hm','ab':1}, 'atemmin':10, 'klang':'bach'}
class Server(http.server.ThreadingHTTPServer): baum = None; aus = False
class Antwort(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.server.aus: self.connection.close(); return
        self.directory = self.server.baum; super().do_GET()
    def end_headers(self): self.send_header('Cache-Control', 'no-cache'); super().end_headers()
    def log_message(self, *a): pass
# Welche Version die offene Seite wirklich ausführt, zeigt die Länge ihrer Skripte
LAEUFT = "n=>{try{return !!S&&[...document.scripts].reduce((a,x)=>a+x.textContent.length,0)==n}catch{return false}}"
def laenge(p): return sum(len(x.encode('utf-16-le'))//2 for x in re.findall(r'<script[^>]*>(.*?)</script>', (pathlib.Path(p)/'index.html').read_text(), re.S))
async def main():
    with tempfile.TemporaryDirectory() as t:
        tarfile.open(fileobj=io.BytesIO(subprocess.run(['git','archive',ALT], cwd=R, capture_output=True, check=True).stdout)).extractall(t, filter='data')
        s = Server(('127.0.0.1', 0), Antwort); threading.Thread(target=s.serve_forever, daemon=True).start(); URL = f'http://127.0.0.1:{s.server_address[1]}/'
        V = lambda p: (pathlib.Path(p)/'sw.js').read_text().split("V='")[1].split("'")[0]; alt, neu = V(t), V(R); pruef(f'Version zählt hoch: {alt} auf {neu}', alt != neu)
        async with async_playwright() as p:
            b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
            for fall in ('neu geladen','offen, mit Netz','offen, ohne Netz'):
                s.baum, s.aus = t, False; c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', reduced_motion='reduce'); g = await c.new_page(); g.set_default_timeout(90000); er = []; J = g.evaluate
                g.on('pageerror', lambda e: er.append(str(e)[:300])); await g.route(lambda u: not u.startswith(URL), lambda r: r.abort())
                await g.goto(URL+'?date=2026-12-28&time=10:00#raus'); await J("navigator.serviceWorker.ready.then(()=>1)"); await J("async v=>{for(;;){const c=await caches.open(v);if((await c.keys()).length>20&&navigator.serviceWorker.controller)return;await new Promise(r=>setTimeout(r,100))}}", alt)
                await J("async D=>{for(const k in D)localStorage.setItem('br.'+k,JSON.stringify(D[k]));const c=await caches.open('bergruhe-karten-1');await c.put('https://wmts.geo.admin.ch/probe.jpeg',new Response('kachel'))}", DATEN)
                pruef(f'{fall}: alte Version läuft', await J(LAEUFT, laenge(t))); s.baum = str(R)
                if fall == 'neu geladen': await g.reload()
                else:
                    await J("navigator.serviceWorker.getRegistration().then(r=>r.update())"); await J("async([a,n])=>{for(;;){const k=await caches.keys();if(k.includes(n)&&!k.includes(a))return;await new Promise(r=>setTimeout(r,100))}}", [alt, neu])
                    if fall == 'offen, ohne Netz': s.aus = True
                    if 'karte/karte.js' not in (pathlib.Path(t)/'sw.js').read_text():  # karte/berg.js lädt die Seite neu
                        async with g.expect_navigation(timeout=60000): await J("()=>{berg('tour:libi')}")
                    else:  # Ab 32 heisst die Karte gleich: die neue muss in der alten Seite aufgehen und sich schliessen lassen
                        await J("()=>{berg('tour:libi')}"); await g.wait_for_function("()=>document.querySelector('#berg[open] h2')?.textContent==weg('libi').name&&document.querySelectorAll('#berg .mk').length>1", polling=100); await J("zuAlles()"); await g.wait_for_timeout(500)
                        pruef(f'{fall}: neue Karte geht in der alten Seite auf und zu', await J("!document.querySelector('dialog[open]')") and not er, er); s.aus = False; await g.reload()
                await g.wait_for_function(LAEUFT, arg=laenge(R), polling=100); pruef(f'{fall}: neue Version läuft', True)
                x = await J("D=>Object.keys(D).filter(k=>localStorage.getItem('br.'+k)!=JSON.stringify(D[k]))", DATEN); pruef(f'{fall}: gespeicherte Daten unverändert', not x, x)
                await J("async([a,n])=>{for(let i=0;i<300;i++){const k=await caches.keys();if(k.includes(n)&&!k.includes(a))return;await new Promise(r=>setTimeout(r,100))}}", [alt, neu]); k = await J('caches.keys()'); pruef(f'{fall}: alter Zwischenspeicher weg, neuer da', neu in k and alt not in k, k)
                pruef(f'{fall}: geladene Karten noch da', await J("caches.match('https://wmts.geo.admin.ch/probe.jpeg').then(r=>r?.text())") == 'kachel')
                x = await J("()=>{S.tab='ruhe';mal(1);const r=[document.querySelector('#buch').value,document.querySelectorAll('[data-gang]').length,document.querySelector('[data-atemmin=\"10\"]').getAttribute('aria-pressed')];S.tab='raus';mal(1);return [...r,document.querySelector('#sort').value]}"); pruef(f'{fall}: Tagebuch, eigene Spur, Minuten und Sortierung wirken', x == ['Still & schön',1,'true','hm'], x)
                s.aus = True; await g.reload(); await g.wait_for_function(LAEUFT, arg=laenge(R), polling=100); await J("wegblatt('libi')"); t1 = await g.inner_text('#blatt h1'); pruef(f'{fall}: ohne Netz öffnet eine Tour', 'Libi' in t1, t1)
                await J("()=>{berg('tour:libi')}"); await g.wait_for_function("()=>!!document.querySelector('#berg[open] h2')?.textContent", polling=100); pruef(f'{fall}: ohne Netz öffnet die 3D-Karte', await J("document.querySelector('#berg h2').textContent==weg('libi').name"))
                pruef(f'{fall}: keine Skriptfehler', not er, er); await c.close()
            await b.close()
        s.shutdown()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
