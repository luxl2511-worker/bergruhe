"""Controls der 3D-Karte: test_karte.py <chromium> <url> <bildordner> [390 1440] [ansichten menue] [scharf]
Ohne scharf zeichnet die Karte grob, das geht 16-mal schneller und ändert am Layout nichts.
Prüft je Karte: nichts überlappt, jedes Tippziel mindestens 44, das Menü der Ebenen, Escape, und dass jede Funktion erreichbar ist."""
import asyncio, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; ARG = sys.argv[4:]; GROESSEN = [int(x) for x in ARG if x.isdigit()] or [390, 1440]; TEIL = [x for x in ARG if x in ('ansichten','menue')] or ['ansichten','menue']; fehl = []; P = pathlib.Path(__file__).parent/'proben'
def pruef(n, ok, info=''): print(('gut    ' if ok else 'FEHLER ')+n, '' if ok else info, flush=True); ok or fehl.append(n)
def antwort(t):
    async def f(r): await r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'})
    return f
# Rechtecke aller Bedienteile. Ein Teil im anderen zählt nicht, Namen auf der Karte dürfen unter Knöpfe rutschen
MASSE = """()=>{const D=document.querySelector('#berg'),da=e=>e.getClientRects().length&&getComputedStyle(e).visibility!='hidden',r=e=>{const b=e.getBoundingClientRect();return [b.left,b.top,b.right,b.bottom].map(Math.round)};
 const T=[...D.querySelectorAll('.oben>*,.wechselort>*,.legende,.werk>*,.tun>*,.stand,.sonne,.leiste>article,.wegk,.maplibregl-ctrl-group')].filter(da).filter(e=>!(e.matches('.leiste>article')&&(e.getBoundingClientRect().left>innerWidth-20||e.getBoundingClientRect().top>innerHeight)));
 const ueber=[];T.forEach((a,i)=>T.slice(i+1).forEach(b=>{if(a.contains(b)||b.contains(a))return;const A=r(a),B=r(b);if(Math.min(A[2],B[2])-Math.max(A[0],B[0])>1&&Math.min(A[3],B[3])-Math.max(A[1],B[1])>1)ueber.push([a.className||a.tagName,A,b.className||b.tagName,B])}));
 const klein=[...D.querySelectorAll('button,input,summary')].filter(da).filter(e=>{const b=e.getBoundingClientRect(),v=e.matches('.mk')?12:0;return b.width<43.5||b.height+v<43.5}).map(e=>[e.className,e.textContent.slice(0,20),r(e)]);
 const raus=T.filter(e=>!e.closest('.leiste')).map(e=>[e.className||e.tagName,r(e)]).filter(([,b])=>b[0]<0||b[1]<0||b[2]>innerWidth||b[3]>innerHeight);
 return {ueber,klein,raus,staendig:[...D.querySelectorAll('button')].filter(da).filter(e=>!e.closest('.leiste,.wechsel,.maplibregl-ctrl-group')&&!e.matches('.mk')).map(e=>e.getAttribute('aria-label')||e.textContent)}}"""
AN = "()=>Object.fromEntries([['hang','hang'],['wild','wild'],['netz','netz-s']].map(([e,l])=>[e,[document.querySelector(`#berg [data-ebene=${e}]`).getAttribute('aria-pressed')=='true',bergKarte.getLayoutProperty(l,'visibility')=='visible']]))"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for w in GROESSEN:
            h = 844 if w < 1024 else 900; c = await b.new_context(viewport={'width':w,'height':h}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block', reduced_motion='reduce', geolocation={'latitude':46.5217,'longitude':9.4437}, permissions=['geolocation']); grob = 'scharf' in ARG or await c.add_init_script("Object.defineProperty(window,'devicePixelRatio',{get:()=>.25})"); g = await c.new_page(); g.set_default_timeout(90000); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300])); J = g.evaluate
            await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-28T10:00:00+01:00'))
            for u, n in (('**/aws.slf.ch/**','slf'), ('**/api.open-meteo.com/**','wetter')): await g.route(u, antwort((P/f'{n}.json').read_text()))
            await g.goto(URL+'#raus'); await g.wait_for_function('L&&W&&!holt', polling=50); await J('mal()')
            async def auf(was, titel): await J('w=>{berg(w)}', was); await g.wait_for_function("t=>!!window.bergKarte&&document.querySelector('#berg[open] h2')?.textContent==t", arg=titel, polling=50); await g.wait_for_timeout(1500)
            # Der Knopf muss an seiner Stelle zuoberst liegen, dann ein Klick ohne auf das nächste Bild der Karte zu warten
            async def tipp(sel): x = await J("s=>{const e=document.querySelector(s),r=e.getBoundingClientRect(),o=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);if(!o||!e.contains(o))return o?o.className+o.tagName:'nichts';e.click();return ''}", sel); x and pruef(f'{w}: {sel} ist verdeckt', False, x)
            async def bild(n):
                if 'scharf' not in ARG: return
                await g.wait_for_timeout(2500); await g.screenshot(path=f'{OUT}/k_{n}_{w}.png', timeout=180000)
            async def masse(n): await g.wait_for_function('!document.getAnimations().some(a=>a.playState=="running")', polling=50); x = await J(MASSE); pruef(f'{w} {n}: nichts überlappt', not x['ueber'], x['ueber'][:4]); pruef(f'{w} {n}: Tippziele mindestens 44', not x['klein'], x['klein'][:6]); pruef(f'{w} {n}: alles im Bild', not x['raus'], x['raus']); return x['staendig']
            soll = {'tour:bles':[True,True,True],'alle':[False]*3,'hier:':[True]*3}
            for was, titel in (('tour:bles', await J("weg('bles').name")), ('alle','Alle Touren'), ('essen:'+await J("ESSEN.find(e=>e.p).id"), None), ('hier:','Wo bin ich')) if 'ansichten' in TEIL else ():
                n = was.split(':')[0]; await auf(was, titel or 'Essen im Tal'); st = await masse(n); print('       ständig:', st); pruef(f'{w} {n}: höchstens fünf Knöpfe ständig', len(st) <= 5, st); await bild(n)
                x = await J(AN); pruef(f'{w} {n}: Schalter und Ebenen gleich, Vorgabe wie immer', [v[0] for v in x.values()] == [v[1] for v in x.values()] and [v[0] for v in x.values()] == soll.get(was, [False]*3), x)
                t = await g.inner_text('.legende'); pruef(f'{w} {n}: Legende zeigt, was gefärbt ist', ('über 30°' in t) == x['hang'][0] and ('Wildruhe' in t) == x['wild'][0], t); await J('zuAlles()'); await g.wait_for_function('!window.bergKarte&&!reist', polling=50)
            if 'menue' not in TEIL: pruef(f'{w}: keine Skriptfehler', not er, er); await c.close(); continue
            await auf('tour:bles', await J("weg('bles').name")); await tipp('[data-menue]'); await masse('Menü'); await bild('menue'); q = await J("document.querySelector('.quellen').innerText"); pruef(f'{w}: Quellen lesbar', 'swisstopo' in q and 'Copernicus' in q and 'BAFU' in q, q)
            for k in ('karte','luft','schnee'): await tipp(f'[data-grund={k}]'); pruef(f'{w}: Kartenbild {k}', await J("k=>document.querySelector(`[data-grund=${k}]`).getAttribute('aria-pressed')=='true'&&(k=='schnee'?bergKarte.getLayoutProperty('nah','visibility'):bergKarte.getLayoutProperty(k,'visibility'))=='visible'", k))
            for k in ('hang','wild','netz'): v = (await J(AN))[k]; await tipp(f'[data-ebene={k}]'); m = (await J(AN))[k]; pruef(f'{w}: Schalter {k}', m == [not v[0]]*2, (v, m)); await tipp(f'[data-ebene={k}]')
            await g.keyboard.press('Escape'); pruef(f'{w}: Escape schliesst zuerst das Menü', await J("document.querySelector('.ebenen').hidden&&document.querySelector('#berg').open"))
            await tipp('[data-menue]'); await g.mouse.click(w*.45, h*.6); await g.wait_for_timeout(300); pruef(f'{w}: Tipp auf die Karte schliesst das Menü', await J("document.querySelector('.ebenen').hidden&&document.querySelector('#berg').open"))
            await tipp('[data-sonne]'); await g.wait_for_function("!document.querySelector('.sonne').hidden", polling=50); await tipp('[data-tagab]'); await g.wait_for_timeout(700); await tipp('[data-tagab]'); await masse('Sonnenlauf'); await bild('sonne'); await tipp('[data-sonne]'); pruef(f'{w}: Sonnenlauf an und aus', await g.is_hidden('.sonne'))
            await tipp('.flug'); await g.wait_for_function("parseFloat(document.querySelector('.stand').textContent.replace(',','.'))>=.1&&document.querySelector('.stand').textContent.includes('km')", polling=100); pruef(f'{w}: Flug läuft und kommt voran', True); await masse('Flug'); await J("document.querySelector('.flug').click()")
            await tipp('[data-hier]'); await g.wait_for_function("!!document.querySelector('.mk.ich')", polling=50); pruef(f'{w}: Standort in der Tourkarte', True); await masse('Standort')
            if w >= 1024: z = await J('bergKarte.getZoom()'); await tipp('.maplibregl-ctrl-zoom-in'); await g.wait_for_timeout(900); pruef(f'{w}: Zoomknopf', await J('bergKarte.getZoom()') > z)
            await tipp('#berg .wechsel [data-weg]'); await g.wait_for_function("!!document.querySelector('#blatt[open]')", polling=50); pruef(f'{w}: Umschalter zum Ablauf', await J("$('#blatt h1').textContent==weg('bles').name&&!document.querySelector('#berg').open")); await tipp('#blatt .wechsel [data-berg]'); await g.wait_for_function("!!document.querySelector('#berg[open] h2')?.textContent", polling=50)
            await g.keyboard.press('Escape'); await g.wait_for_timeout(400); pruef(f'{w}: Escape schliesst die Karte', not await J("document.querySelector('dialog[open]')")); pruef(f'{w}: keine Skriptfehler', not er, er); await c.close()
        await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', len(fehl)); sys.exit(bool(fehl))
