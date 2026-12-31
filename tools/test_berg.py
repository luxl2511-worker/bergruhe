"""3D-Karte im Handyformat: test_berg.py <chromium> <url> <bildordner> [teil]. Teile: tour, alle, essen, seiten, flach."""
import asyncio, io, os, sys
from PIL import Image
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; TEIL = sys.argv[4:] or ['tour','flug','alle','wahl','essen','seiten','flach']
RUHE = '!!document.querySelector("#berg h2")?.textContent&&!!window.bergKarte?.isStyleLoaded()&&!bergKarte.isMoving()&&bergKarte.areTilesLoaded()'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        async def seite(q='?date=2026-12-28&time=08:00#raus'):
            c = await b.new_context(viewport={'width':390,'height':844}, reduced_motion=os.environ.get('BEWEGUNG','reduce'), locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); pg = await c.new_page(); pg.set_default_timeout(70000); pg.er = []
            pg.on('pageerror', lambda e: pg.er.append(str(e)[:300])); pg.on('console', lambda m: pg.er.append(m.text[:200]) if m.type in ('error','warning') and 'GPU stall' not in m.text and 'swiftshader' not in m.text.lower() else None)
            await pg.goto(URL+q); await pg.wait_for_function("LS.get('lawine',null)?.reg&&LS.get('wetter',null)?.o.mat", timeout=25000); return pg
        async def still(pg, name):
            n = 0
            for _ in range(50):
                n = n+1 if await pg.evaluate(RUHE) else 0
                if n == 4: break
                await pg.wait_for_timeout(300)
            else: print(name, 'Karte nicht ruhig')
            await pg.wait_for_timeout(500); await pg.screenshot(path=f'{OUT}/{name}.png', timeout=70000)
        async def gezeichnet(pg, was):  # wartet bis 12 s auf ein Bild mit sichtbarer Spur
            farbe = await pg.evaluate("w=>{const a=weg(w.split(':')[1]);return a&&spurFarbe(a.g)}", was); n = f = 0
            for s in range(13):
                im = Image.open(io.BytesIO(await pg.screenshot(path=f"{OUT}/b_offline_{was.split(':')[1]}.png", timeout=70000))).convert('RGB').crop((0,120,390,520)); n = len(im.getcolors(10**6))
                if farbe: r = [int(farbe[k:k+2],16) for k in (1,3,5)]; f = sum(max(abs(q[k]-r[k]) for k in range(3)) < 28 for q in im.getdata())
                if n > 50 and (not farbe or f > 150): return 'gut nach', s, 's, Spurpixel', f
                await pg.wait_for_timeout(1000)
            return 'FEHLT: Farben', n, 'Spurpixel', f
        if 'tour' in TEIL:
            pg = await seite(); await pg.evaluate("wegblatt('avers')"); await pg.click('#blatt .poster'); await still(pg, 'b_tour')
            await pg.screenshot(path=f'{OUT}/b_tour.png'); print('Punkte', await pg.locator('.mk.ha').all_text_contents(), 'Gipfel', await pg.locator('.mk.gi').count())
            await pg.evaluate("document.querySelector('.leiste').scrollTo({left:document.querySelectorAll('.leiste article')[3].offsetLeft-30})"); await pg.wait_for_timeout(600); await still(pg, 'b_halt'); print('Halt', await pg.evaluate("[bergKarte.getZoom().toFixed(1),document.querySelector('.mk.an')?.textContent]"), 'Fehler', pg.er)
        if 'flug' in TEIL:
            pg = await seite(); await pg.evaluate("berg('tour:libi')"); await still(pg, 'b_libi')
            await pg.click('.flug'); await pg.wait_for_timeout(9000); await pg.evaluate("document.querySelector('.flug').click()"); s = await pg.text_content('.stand'); await pg.wait_for_timeout(500); print('Flug', s, '| Pause hält', s == await pg.text_content('.stand')); await still(pg, 'b_flug')
            await pg.click('[data-menue]'); await pg.click('[data-grund=karte]'); await pg.click('[data-ebene=hang]'); await still(pg, 'b_karte'); await pg.click('[data-bergzu]'); print('zu', await pg.evaluate("[window.bergKarte,document.querySelector('#blatt').open]"), 'Fehler', pg.er)
        if 'alle' in TEIL:
            pg = await seite(); await pg.click('.poster.gross'); await still(pg, 'b_alle'); print('Fehler', pg.er)
        if 'wahl' in TEIL:
            pg = await seite(); await pg.click('.poster.gross'); await still(pg, 'b_alle2'); print('Bergschilder sichtbar', await pg.evaluate("[...document.querySelectorAll('.mk.gb')].filter(e=>e.style.visibility!='hidden').map(e=>e.textContent)")); await pg.locator('.mk.ha', has_text='Dreibündenstein').click(); await pg.wait_for_timeout(900); await still(pg, 'b_wahl'); print('Karte unten', await pg.evaluate("(l=>[...l.children].findIndex(a=>Math.abs(a.offsetLeft-l.scrollLeft)<60))(document.querySelector('.leiste'))"), await pg.evaluate("document.querySelector('.mk.an')?.textContent")); await pg.click('#berg .leiste [data-weg]'); print('Tour der Wahl', await pg.text_content('#blatt h1')); await pg.evaluate("wegblatt('bles')"); await pg.click('#blatt .wechsel [data-berg]'); await still(pg, 'b_frei')
            print('Ebenen bei freier Route', await pg.evaluate("[...document.querySelectorAll('[data-ebene]')].map(x=>x.getAttribute('aria-pressed'))")); await pg.click('#berg .wechsel [data-weg]'); print('Blatt', await pg.text_content('#blatt h1'), 'Fehler', pg.er)
        if 'essen' in TEIL:
            pg = await seite('?date=2026-12-29&time=11:00#essen'); await pg.wait_for_timeout(500); await pg.evaluate("(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,250))}scrollTo(0,0)})()"); await pg.wait_for_timeout(2500)
            print('Bilder', await pg.evaluate("[...document.querySelectorAll('.esb')].map(i=>i.alt+' '+i.naturalWidth)"), 'von', await pg.evaluate('ESSEN.length')); await pg.screenshot(path=f'{OUT}/b_essen.png', full_page=True)
            await pg.click('[data-ess="boden"]'); await pg.click('#blatt .wechsel [data-berg="essen:boden"]'); await pg.wait_for_timeout(2500); await still(pg, 'b_essen3d'); print('Karte bei', await pg.evaluate("document.querySelector('.mk.an')?.textContent"), 'Fehler', pg.er)
        if 'seiten' in TEIL:
            pg = await seite(); await pg.evaluate("(async()=>{for(let y=0;y<document.body.scrollHeight;y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0)})()"); await pg.wait_for_timeout(900); await pg.screenshot(path=f'{OUT}/b_raus.png', full_page=True)
            print('Vorschau fehlt', await pg.evaluate("(async()=>{const f=[];for(const a of WEGE.filter(a=>hat3d(a.id)&&a.g!='morgen'&&!obenIds(S.tag).includes(a.id))){f.push(await(async()=>{S.filter=a.g;mal();const i=document.querySelector(`article.weg [data-weg='${a.id}'] img`);if(!i)return a.id+' ohne Bild';i.loading='eager';await i.decode().catch(()=>{});return i.naturalWidth?0:a.id})())}S.filter='alle';mal();return f.filter(Boolean)})()"), 'Breite', await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
            print('Halte unvollständig', await pg.evaluate("Object.entries(HALTE).flatMap(([k,v])=>v.filter(o=>!ORTE[o]||ORTE[o].e&&!ESSEN.some(e=>e.id==ORTE[o].e)||ORTE[o].f&&!FOTO[ORTE[o].f]).map(o=>k+':'+o))"))
            await pg.evaluate("wegblatt('libi')"); await pg.wait_for_timeout(1200); await pg.screenshot(path=f'{OUT}/b_blatt.png'); await pg.evaluate("document.querySelector('.reihe').scrollIntoView()"); await pg.wait_for_timeout(700); await pg.screenshot(path=f'{OUT}/b_reihe.png'); print('Fehler', pg.er)
        if 'flach' in TEIL:
            pg = await seite('?date=2026-12-28&flach=1#raus'); await pg.evaluate("wegblatt('flue')"); print('flach', await pg.locator('#blatt .karte img').count(), 'Kacheln', await pg.locator('[data-berg]').count(), '3D-Knöpfe')
            pg2 = await seite(); await pg2.route('**/karte/maplibre*', lambda r: r.abort()); await pg2.evaluate("wegblatt('flue')"); await pg2.click('#blatt .poster'); await pg2.wait_for_selector('#blatt .karte img'); print('Modul fehlt: 2D-Karte da, Hänge', await pg2.get_attribute('[data-lage=hang]', 'aria-pressed'))
        if 'offline' in TEIL:
            c = await b.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce', timezone_id='Europe/Zurich'); pg = await c.new_page(); pg.set_default_timeout(70000); er = []; weg = []; pg.on('pageerror', lambda e: er.append(str(e)[:200]))
            await pg.goto(URL+'?date=2026-12-28&time=08:00#raus'); await pg.wait_for_function("LS.get('lawine',null)?.reg&&LS.get('wetter',null)?.o.mat", timeout=25000); await pg.evaluate('navigator.serviceWorker.ready.then(()=>1)')
            print('Teile', await pg.evaluate('kacheln().length')); await pg.click('[data-speichern]'); await pg.wait_for_function("/Fertig|fehlen/.test($('#ladmsg').textContent)", timeout=200000); print(await pg.text_content('#ladmsg'))
            print('MB', await pg.evaluate("(async()=>{const c=await caches.open(KSP);let s=0;for(const k of await c.keys())s+=(await(await c.match(k)).arrayBuffer()).byteLength;return (s/1e6).toFixed(1)})()"))
            await c.set_offline(True); await pg.reload(); await pg.wait_for_timeout(1500); pg.on('requestfailed', lambda r: weg.append(r.url)); 
            for i in os.environ.get('OFFLINE','tour:avers tour:flue tour:dreib tour:sanb essen:boden').split():
                await pg.evaluate(f"berg('{i}')"); await still(pg, 'b_offline_'+i.split(':')[1]); print(i, *await gezeichnet(pg, i))
            pflicht = [u for u in weg if 'mapterhorn' in u or '/karte/' in u]; print('offline Titel', await pg.text_content('#berg h2'), 'Pflichtkacheln fehlen:', len(pflicht), pflicht[:5], 'Hänge fehlen:', sum('hangneigung' in u for u in weg), 'ohne Luftbild:', sum('swissimage' in u for u in weg), 'sonst:', [u[-70:] for u in weg if u not in pflicht and 'swissimage' not in u][:6], 'Fehler', er)
        await b.close()
asyncio.run(main())
