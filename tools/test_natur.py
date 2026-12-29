"""Tiere, Fotos, dunkle Stunden: test_natur.py <chromium> <url> <bildordner>"""
import asyncio, pathlib, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []; WETTER = (pathlib.Path(__file__).resolve().parent/'proben/wetter.json').read_text()
def soll(n, ist, ok): print('gut   ' if ok else 'FALSCH', n, '' if ok else repr(ist)[:300]); ok or fehl.append(n)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage']); er = []
        for w, dunkel in ((390, 'light'), (320, 'dark')):
            c = await b.new_context(viewport={'width': w, 'height': 844}, locale='de-CH', timezone_id='Europe/Zurich', color_scheme=dunkel, service_workers='block', reduced_motion='reduce'); pg = await c.new_page(); pg.set_default_timeout(15000); pg.on('pageerror', lambda e: er.append(str(e)[:300]))
            await pg.route('**/api.open-meteo.com/**', lambda r: r.fulfill(body=WETTER, content_type='application/json', headers={'access-control-allow-origin':'*'})) # echtes Wetter reicht nicht zum 27.12. zurück
            await pg.goto(URL + '?date=2026-12-27&time=14:00&flach=1#heute'); await pg.wait_for_function("LS.get('wetter',null)?.o.mat", timeout=40000)
            x = await pg.evaluate("[Object.keys(NATUR).filter(k=>!weg(k)),ARTEN.filter(a=>!FOTO['t_'+a.id]).map(a=>a.id),Object.values(ABENDS).flat().filter(e=>e.tel&&!TEL[e.tel]).map(e=>e.n),DUNKEL.filter(e=>/saxo/i.test(e.t+e.n)).length]"); soll('Verweise stimmen', x, x == [[], [], [], 0])
            t = await pg.inner_text('.abend'); soll('27.12. nennt den Altjahrmarkt mit Bus', t, 'Altjahrmarkt in Splügen' in t and '16:18' in t)
            await pg.click('.abend [data-dunkel] >> nth=0'); t = await pg.inner_text('#blatt'); soll('Blatt am 27.12.', t, 'Altjahrmarkt' in t and 'Richtig dunkel' in t and 'undefined' not in t and 'Geh die Fotos des Tages durch' in t)
            soll('quer', 0, await pg.evaluate("$('#blatt').scrollWidth<=$('#blatt').clientWidth&&document.documentElement.scrollWidth<=innerWidth")); await pg.screenshot(path=f'{OUT}/na_dunkel_{w}.png'); await pg.click('[data-zu]')
            f = await pg.evaluate("""()=>{const alt=JSON.stringify(W),o=[],h=W.o.inn.h;for(const [wo,sn] of [[0,0],[100,0],[100,1]]){W.o.inn.h.cloud_cover=h.cloud_cover.map(()=>wo);W.o.inn.h.snowfall=h.snowfall.map(()=>sn);for(const d of TAGE.slice(0,6)){const l=dunkelWahl(d).map(x=>x.id);if(new Set(l).size!=l.length)o.push(d+' doppelt');if(l.includes('fernglas')!=(wo==0))o.push(d+' klar '+wo);if(l.includes('schneefall')!=(sn==1))o.push(d+' schnee '+sn);S.tag=d;dunkel();if($('#blatt').innerText.match(/undefined|NaN/))o.push(d+' Text')}}W=JSON.parse(alt);$('#blatt').close();return o}"""); soll('Auswahl folgt dem Wetter', f, not f)
            await pg.evaluate("S.tab='raus';S.filter='natur';mal(1)"); n = await pg.locator('article.weg').count(); soll('Filter Tiere und Fotos', n, n >= 12); await pg.click('.liste [data-tiere] >> nth=0'); await pg.evaluate("document.querySelectorAll('.arten img').forEach(i=>i.loading='eager')"); await pg.wait_for_function("[...document.querySelectorAll('.arten img')].every(i=>i.naturalWidth)"); soll('acht Tiere mit Bild', 0, await pg.locator('.arten img').count() == 8)
            soll('Regeln stehen da', 0, 'Bleib auf dem Weg' in await pg.inner_text('#blatt .hinweis')); await pg.evaluate("document.querySelector('.arten').scrollIntoView()"); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/na_tiere_{w}.png'); soll('quer Tiere', 0, await pg.evaluate("$('#blatt').scrollWidth<=$('#blatt').clientWidth"))
            await pg.evaluate("$('#blatt').close();setz('2026-12-28','bergalga');S.tag='2026-12-28';S.tab='heute';mal(1)"); await pg.click('[data-natur=bergalga]'); await pg.wait_for_timeout(300); y = await pg.evaluate("[...document.querySelectorAll('#blatt h2')].find(h=>h.textContent=='Mit Fernglas und Kamera').getBoundingClientRect().top"); soll('Zeile springt zur Stelle', y, 0 < y < 300); await pg.screenshot(path=f'{OUT}/na_tour_{w}.png'); await c.close()
        print('Seitenfehler', er); await b.close(); sys.exit(1 if fehl or er else 0)
asyncio.run(main())
