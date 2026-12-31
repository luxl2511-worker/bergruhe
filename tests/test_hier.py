"""Karte "Wo bin ich" mit gestelltem Standort: test_hier.py <chromium> <url> <bildordner>"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, info); ok or fehl.append(n)
ORTE = {'inn':(46.5195,9.4440),'madris':(46.4300,9.4900),'ausser':(46.5560,9.4370)}
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c = await b.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce', locale='de-CH', timezone_id='Europe/Zurich', service_workers='block', permissions=['geolocation'], geolocation={'latitude':ORTE['inn'][0],'longitude':ORTE['inn'][1],'accuracy':12}); g = await c.new_page(); er = []
        g.on('pageerror', lambda e: er.append(str(e)[:300])); g.on('console', lambda m: er.append(m.text[:200]) if m.type == 'warning' and 'Karte:' in m.text else None)
        await g.goto(URL); await g.wait_for_function('L&&W', timeout=25000); await g.click('[data-berg="hier:"]'); await g.wait_for_function('window.bergKarte?._netz', timeout=30000)
        async def ruhe():
            await g.wait_for_function('window.bergKarte?.isStyleLoaded()&&bergKarte.areTilesLoaded()&&!bergKarte.isMoving()', timeout=60000); await g.wait_for_timeout(600)
        for n, (a, o) in ORTE.items():
            await c.set_geolocation({'latitude':a,'longitude':o,'accuracy':12}); await g.wait_for_timeout(700); await ruhe()
            z = await g.evaluate('bergKarte.getCenter()'); t = await g.inner_text('[data-rund]'); s = await g.evaluate("bergKarte.queryRenderedFeatures({layers:['netz-s','netz-w','netz-t','netz-r']}).length")
            r = await g.evaluate("(()=>{const e=document.querySelector('.mk.ich').getBoundingClientRect();return [e.x+11,e.y+11]})()"); pruef(n+': Standort im Bild', 60 < r[0] < 330 and 150 < r[1] < 620, r); pruef(n+': Wege gezeichnet', s > 0, s); print('     ', t.replace('\n',' ')); await g.screenshot(path=f'{OUT}/hier_{n}.png')
        # ein Finger daneben tippen
        q = await g.evaluate("(()=>{const m=bergKarte,f=m.queryRenderedFeatures([[60,200],[330,500]],{layers:['netz-s','netz-w']});for(const v of f){const l=v.geometry.type=='LineString'?v.geometry.coordinates:v.geometry.coordinates[0];for(const c of l){const p=m.project(c);if(p.x>80&&p.x<310&&p.y>220&&p.y<480)return [p.x+7,p.y+5]}}})()")
        if q: await g.mouse.click(*q); await g.wait_for_timeout(500)
        t = await g.inner_text('.wegk') if q and await g.locator('.wegk').count() else ''; pruef('Antippen zeigt Weg und Zustand', 'Winter' in t, t.replace('\n',' | ')); await g.screenshot(path=f'{OUT}/hier_tipp.png')
        await g.click('[data-menue]'); await g.click('[data-ebene=netz]'); pruef('Wege ausblendbar', await g.evaluate("bergKarte.getLayoutProperty('netz-s','visibility')") == 'none')
        await c.set_geolocation({'latitude':47.37,'longitude':8.54}); await g.wait_for_timeout(800); t = await g.inner_text('[data-rund]'); pruef('ausserhalb gemeldet', 'ausserhalb' in t, t.replace('\n',' '))
        await g.click('[data-bergzu]'); pruef('keine Skriptfehler', not er, er); await c.close()
        async def ohne():  # ohne Erlaubnis und ohne WebGL
            c = await b.new_context(viewport={'width':390,'height':844}, service_workers='block'); g = await c.new_page(); await g.goto(URL+'?flach=1'); await g.wait_for_timeout(1500); await g.click('[data-flachort]'); await g.wait_for_selector('#blatt .karte', timeout=20000); await g.wait_for_timeout(1500); pruef('flache Karte mit Wegen', await g.locator('#blatt .karte polyline').count() > 3); await g.screenshot(path=f'{OUT}/hier_flach.png')
        await ohne(); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
