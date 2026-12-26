"""Bilder aller Ansichten für die Durchsicht: bilder.py <chromium> <url> <bildordner> [name ...]"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; NUR = sys.argv[4:]
A = ['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
WARTE = "!Szene||Szene.aus||!document.querySelector('.buehne')||document.querySelector('.sz.da')"
F = [('h_vor','date=2026-12-26&time=13:00','heute',{}),('h_morgen','date=2026-12-29&time=07:40','heute',{}),('h_mittag','date=2026-12-28&time=11:20','heute',{'full':1}),('h_nacht','date=2026-12-30&time=21:00','heute',{'dark':1,'full':1}),('h_schnee','date=2027-01-02&time=09:00','heute',{}),
 ('raus','date=2026-12-28&time=08:00','raus',{'full':1}),('raus_d','date=2026-12-29&time=08:00','raus',{'dark':1}),('essen','date=2026-12-28&time=12:00','essen',{'full':1}),('ruhe','date=2026-12-28&time=19:00','ruhe',{'full':1}),('live','date=2026-12-29&time=10:25','live',{'full':1}),('live_d','date=2026-12-29&time=10:25','live',{'dark':1}),
 ('blatt','date=2026-12-28&time=08:00','raus',{'js':"wegblatt('dreib')",'full':1}),('blatt_k','date=2026-12-28&time=08:00','raus',{'js':"wegblatt('libi')"}),('essb','date=2026-12-28&time=12:00','essen',{'js':"essblatt('post')"}),('cirqa','date=2026-12-26&time=12:00','ruhe',{'js':'cirqa()','full':1}),('atem','date=2026-12-28&time=19:00','ruhe',{'js':'atmen(3)','w':8600}),('tiere','date=2026-12-28&time=08:00','raus',{'js':'tiere()','full':1}),('dunkel','date=2026-12-30&time=15:00','heute',{'js':'dunkel()','full':1}),('blatt_n','date=2026-12-28&time=08:00','raus',{'js':"wegblatt('bergalga')",'full':1}),('vorher','date=2026-12-26&time=12:00','heute',{'js':'vorher()'}),('klein','date=2026-12-28&time=11:20','heute',{'b':320,'full':1}),('klein_r','date=2026-12-28&time=11:20','raus',{'b':320}),('klein_l','date=2026-12-28&time=11:20','live',{'b':320,'full':1})]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=A); sem = asyncio.Semaphore(3); st = {}
        c = await b.new_context(viewport={'width':390,'height':844}, service_workers='block'); pg = await c.new_page(); await pg.goto(URL+'?date=2026-12-28'); await pg.wait_for_function("localStorage['br.lawine']&&localStorage['br.wetter']", timeout=25000); st = await c.storage_state(); await c.close()
        async def eins(n, q, tab, o):
            async with sem:
                w = o.get('b',390); c = await b.new_context(viewport={'width':w,'height':844}, device_scale_factor=2 if not o.get('full') else 1, locale='de-CH', timezone_id='Europe/Zurich', color_scheme='dark' if o.get('dark') else 'light', service_workers='block', storage_state=st, reduced_motion='no-preference' if o.get('w') else 'reduce'); pg = await c.new_page(); er = []
                pg.on('pageerror', lambda e: er.append(str(e)[:300])); await pg.goto(f'{URL}?{q}#{tab}')
                try: await pg.wait_for_function(WARTE, timeout=15000)
                except Exception: er.append('Titelbild fehlt')
                if o.get('js'): await pg.evaluate(o['js'])
                await pg.wait_for_timeout(o.get('w',900)); ov = await pg.evaluate("document.documentElement.scrollWidth-innerWidth")
                if o.get('full'):
                    if o.get('js'): h = await pg.evaluate("$('#blatt').style.maxHeight='none',$('#blatt').scrollHeight"); await pg.set_viewport_size({'width':w,'height':min(h+20,5000)})
                    else: await pg.evaluate("(async()=>{for(let y=0;y<document.body.scrollHeight;y+=700){scrollTo(0,y);await new Promise(r=>setTimeout(r,60))}scrollTo(0,0)})()")
                    await pg.wait_for_timeout(700)
                await pg.screenshot(path=f'{OUT}/{n}.png', full_page=bool(o.get('full')), timeout=60000); print(n, 'quer', ov, 'Länge', await pg.evaluate('document.body.scrollHeight'), er or ''); await c.close()
        await asyncio.gather(*[eins(*f) for f in F if not NUR or f[0] in NUR]); await b.close()
asyncio.run(main())
