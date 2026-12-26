"""Bedienung: Schieber im Titelbild, Blatt ziehen, Zurück ohne WebGL, bewegter Atem. test_griff.py <chromium> <url> <bildordner>"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []
def soll(n, ok, ist=''): print('gut   ' if ok else 'FALSCH', n, '' if ok else ist); ok or fehl.append(n)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); er = []
        c = await b.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); pg = await c.new_page(); pg.set_default_timeout(20000); pg.on('pageerror', lambda e: er.append(str(e)[:300]))
        await pg.goto(URL+'?date=2026-12-29&time=11:00'); await pg.wait_for_function("LS.get('wetter',null)?.o.mat"); await pg.wait_for_selector('.sz.da')
        hell = lambda: pg.evaluate("(()=>{Szene.setz({});const c=document.querySelector('.sz'),x=document.createElement('canvas');x.width=39;x.height=52;const g=x.getContext('2d');g.drawImage(c,0,0,39,52);return g.getImageData(0,0,39,52).data.reduce((a,b)=>a+b,0)})()")
        a = await hell(); await pg.fill('#zeit', '1080'); t = await pg.inner_text('#zeitt'); z = await hell(); soll('Schieber: Text und Licht folgen', '18:00' in t and z < a*.75, (t, a, z))
        cdp = await c.new_cdp_session(pg)
        async def zieh(y0, y1, n=8, pause=16):
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': 195, 'y': y0}]})
            for i in range(1, n+1): await cdp.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': 195, 'y': y0+(y1-y0)*i/n}]}); await pg.wait_for_timeout(pause)
            await cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []}); await pg.wait_for_timeout(700)
        await pg.evaluate("wegblatt('libi')"); await pg.wait_for_timeout(600); await zieh(60, 110, 10, 60); soll('kurz gezogen: Blatt bleibt', await pg.evaluate("$('#blatt').open&&!$('#blatt').style.transform"))
        await zieh(60, 420); soll('weit gezogen: Blatt zu', not await pg.evaluate("$('#blatt').open"))
        await pg.evaluate("wegblatt('libi')"); await pg.wait_for_timeout(600); await pg.evaluate("$('#blatt').scrollTop=600"); await zieh(300, 600); soll('im Text gezogen: scrollt, bleibt offen', await pg.evaluate("$('#blatt').open")); await pg.keyboard.press('Escape'); await pg.wait_for_timeout(400); soll('Escape schliesst', not await pg.evaluate("$('#blatt').open"))
        await pg.evaluate('atmen(3)'); await pg.wait_for_timeout(5500); n1 = await pg.evaluate('Szene.z.nebel'); await pg.wait_for_timeout(2500); n2 = await pg.evaluate('Szene.z.nebel'); soll('Atmen: Nebel steigt', n2 > n1+.1, (n1, n2)); await pg.click('[data-ende]'); await pg.wait_for_timeout(500); soll('Nach dem Atmen steht das Bild wieder', await pg.locator('.buehne .sz').count() == 1); await c.close()
        c = await b.new_context(viewport={'width': 390, 'height': 844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); await c.add_init_script("const o=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,...a){return /webgl/.test(t)?null:o.call(this,t,...a)}"); pg = await c.new_page(); pg.on('pageerror', lambda e: er.append('ohne '+str(e)[:300]))
        await pg.goto(URL+'?date=2026-12-29&time=11:00'); await pg.wait_for_timeout(2000); soll('ohne WebGL: Ersatzbild', await pg.evaluate("document.querySelector('.buehne').classList.contains('ohne')&&getComputedStyle(document.querySelector('.buehne')).backgroundImage.includes('ersatz')")); await pg.screenshot(path=f'{OUT}/gr_ohne.png')
        print('Seitenfehler', er); await b.close(); sys.exit(1 if fehl or er else 0)
asyncio.run(main())
