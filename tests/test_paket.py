"""Ganzes Offline-Paket laden, anhalten, fortsetzen, dann ohne Netz abseits der Touren schauen: test_paket.py <chromium> <url> <bildordner>. Dauert rund 6 Minuten wegen der Grenze von geo.admin.ch."""
import asyncio, sys, tempfile, time
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, info, flush=True); ok or fehl.append(n)
ORTE = {'madris':(46.4150,9.4950),'emet':(46.5017,9.4138),'nufenen':(46.5450,9.2300),'schams':(46.6350,9.4600),'bernardino':(46.4700,9.2000),'dreib':(46.8100,9.4700),'lenz':(46.7200,9.5500),'tenna':(46.7450,9.3350),'parsonz':(46.6080,9.5750)}
async def main():
    async with async_playwright() as p:
        tmp = tempfile.TemporaryDirectory(prefix='paket', ignore_cleanup_errors=True); c = b = await p.chromium.launch_persistent_context(tmp.name, executable_path=CH, headless=True, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'], viewport={'width':390,'height':844}, reduced_motion='reduce', locale='de-CH', timezone_id='Europe/Zurich', permissions=['geolocation'], geolocation={'latitude':46.52,'longitude':9.443,'accuracy':15}); g = await c.new_page() # Profil auf der Platte, sonst liegen 150 MB im Arbeitsspeicher
        er = []; g.on('pageerror', lambda e: er.append(str(e)[:300]))
        await g.goto(URL); await g.wait_for_function('L&&W', timeout=30000); await g.evaluate("navigator.serviceWorker.ready.then(()=>1)"); await g.evaluate("LS.set('karten',Date.now()-864e5),LS.set('kartenV',2),mal()")
        t = await g.inner_text('[data-speichern]'); pruef('altes Paket: neues nötig, mit Grösse', 'Neues Kartenpaket' in t and '150 MB' in t, t.replace('\n',' | ')); print('Teile', await g.evaluate('kacheln().length'))
        lad = lambda: g.locator('[data-speichern]').first.click()
        await lad(); await g.wait_for_timeout(9000); print('     ', await g.locator('.ladmsg').first.text_content()); await lad(); await g.wait_for_function("!laedt", timeout=40000); t = await g.locator('.ladmsg').first.text_content(); pruef('anhalten', 'Angehalten' in t, t)
        n1 = await g.evaluate("caches.open(KSP).then(c=>c.keys()).then(k=>k.length)"); await g.reload(); await g.wait_for_function('L&&W'); t = await g.inner_text('[data-speichern]'); pruef('nach Neustart fortsetzen', 'weiter laden' in t, t.replace('\n',' | ')); t0 = time.time(); await lad()
        for i in range(150): # auf einem vollen Server dauert es länger als 8 Minuten
            await g.wait_for_timeout(8000)
            if not await g.evaluate('laedt'): break
            if i % 6 == 0: print('     ', round(time.time()-t0), 's', await g.locator('.ladmsg').first.text_content(), flush=True)
        if await g.evaluate("!kartenDa()"): await lad(); await g.wait_for_function('!laedt', timeout=90000)
        n2 = await g.evaluate("caches.open(KSP).then(c=>c.keys()).then(k=>k.length)"); pruef('Paket vollständig', await g.evaluate('kartenDa()'), f'{n1} -> {n2} Teile, {round(time.time()-t0)} s, ' + str(await g.evaluate("navigator.storage.estimate().then(e=>Math.round(e.usage/1e6)+' MB belegt')")))
        await c.set_offline(True); await g.reload(); await g.wait_for_timeout(2500); weg = []; g.on('requestfailed', lambda r: weg.append(r.url) if 'ABORTED' not in (r.failure or '') else None); g.on('response', lambda r: weg.append(r.url) if r.status >= 400 else None)
        await g.click('[data-berg="hier:"]'); await g.wait_for_function('window.bergKarte?._netz', timeout=40000)
        for n, (a, o) in ORTE.items():
            await c.set_geolocation({'latitude':a,'longitude':o,'accuracy':15}); await g.wait_for_timeout(1500); await g.wait_for_function('!bergKarte.isMoving()', timeout=30000); await g.wait_for_function('bergKarte.areTilesLoaded()', timeout=40000); await g.wait_for_timeout(1500)
            s = await g.evaluate("bergKarte.queryRenderedFeatures({layers:['netz-s','netz-w','netz-t','netz-r']}).length"); x = [u for u in weg if ('pixelkarte' in u or 'hangneigung' in u or 'wildruhe' in u)]; weg.clear(); pruef(f'ohne Netz {n}', s and not x and await g.evaluate("!!document.querySelector('.mk.ich')"), f'{s} Wege, fehlende Kacheln {len(x)} {x[:2]} {(await g.inner_text("[data-rund]"))[:70]!r}'); await g.screenshot(path=f'{OUT}/paket_{n}.png')
        pruef('keine Skriptfehler', not er, er); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
