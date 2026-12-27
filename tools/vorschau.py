"""Vorschaubilder der Touren aus der 3D-Karte: vorschau.py <chromium> <url> [id ...]"""
import asyncio, io, pathlib, sys
from PIL import Image
from playwright.async_api import async_playwright
CH, URL = sys.argv[1:3]; Z = pathlib.Path(__file__).resolve().parent.parent/'karte/vorschau'
async def ruhe(pg):  # dreimal hintereinander alles geladen
    n = 0
    for _ in range(60):
        n = n+1 if await pg.evaluate('!!document.querySelector("#berg h2")?.textContent&&!!window.bergKarte?.isStyleLoaded()&&bergKarte.areTilesLoaded()&&!bergKarte.isMoving()') else 0
        if n == 5: return
        await pg.wait_for_timeout(300)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c = await b.new_context(viewport={'width':800,'height':500}, reduced_motion='reduce', service_workers='block'); pg = await c.new_page(); pg.on('pageerror', lambda e: print('FEHLER', e)); await pg.goto(URL+'?date=2026-12-28#ruhe')
        ids = sys.argv[3:] or ['alle']+await pg.evaluate("WEGE.filter(a=>hat3d(a.id)).map(a=>a.id)")
        await pg.add_style_tag(content='#berg .oben,#berg .ebenen,#berg .unten,#berg .maplibregl-ctrl,.mk.ha{display:none!important}.mk.gi{font-size:17px!important}.mk.gi small{font-size:14px!important}')
        for i in ids:
            try:
                await pg.evaluate("i=>berg(i=='alle'?'alle':'tour:'+i)", i); await ruhe(pg)
                if i != 'alle': await pg.evaluate("()=>{const k=bergKarte;for(const e of ['hang','wild','netz-rand','netz-s','netz-r','netz-w','netz-t'])k.setLayoutProperty(e,'visibility','none')}"); await ruhe(pg)
                im = Image.open(io.BytesIO(await pg.screenshot(timeout=90000))).convert('RGB'); im.save(Z/f'{i}.jpg', quality=76, optimize=True, progressive=True); print(i, end=' ', flush=True)
            except Exception as e: print('\n', i, str(e)[:200])
        await b.close(); print(sum(f.stat().st_size for f in Z.glob('*.jpg'))//1024, 'kB')
asyncio.run(main())
