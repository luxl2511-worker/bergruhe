"""Fahrzeit mit Auto und Bus/Bahn an jeder Tour: test_fahrt.py <chromium> <url> <bildordner>"""
import asyncio, json, pathlib, sys
from playwright.async_api import async_playwright
from datetime import datetime
CH, URL, OUT = sys.argv[1:4]; fehl = []; R = pathlib.Path(__file__).resolve().parent.parent
AUTO = json.loads((R/'daten/auto.json').read_text())['min']; Z = json.loads((R/'daten/ziele.json').read_text())
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
mi = lambda z: int(z[:2])*60+int(z[3:])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        c = await b.new_context(viewport={'width':360,'height':800}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300]))
        await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-28T06:00:00+01:00'))
        await g.route(lambda u: not u.startswith('http://127.0.0.1'), lambda r: r.abort())  # alles ohne Netz
        await g.goto(URL+'?flach=1#raus'); await g.wait_for_function("typeof anfahrt=='function'"); await g.wait_for_timeout(500)
        for modus in (0, 1):
            await g.evaluate("m=>{LS.set('auto',!!m)}", modus)
            x = await g.evaluate("TAGE.flatMap(d=>WEGE.map(a=>({id:a.id,ort:a.ort,art:a.art,d,x:anfahrt(a,d)})))")
            offen = sorted({t['id'] for t in x if not t['x'] and t['ort'] != 'inn'}); print('     ohne Fahrzeit und nicht ab Innerferrera:', offen)
            pruef(f'Auto {modus}: ohne Symbole nur, was keinen Startort hat', set(offen) <= {'alp','berg','tipi','jufedel','tanr','walser'}, offen)
            t = [q for q in x if q['x']]; f = [(q['id'],q['d'],q['x']) for q in t if q['x']['auto'] != AUTO[q['x']['o']] or q['x']['bus'] is not None and not 0 < q['x']['bus'] < 300]; pruef(f'Auto {modus}: jede Zeit stammt aus Routendienst und Fahrplan', len(t) > 300 and not f, f[:5])
            f = [(q['id'],q['d'],q['x']) for q in t if q['x']['o']+'_hin' in Z[q['d']] and q['x']['bus'] is not None and q['x']['bus'] not in [mi(e)-mi(a) for a, e in Z[q['d']][q['x']['o']+'_hin']]]; pruef(f'Auto {modus}: Bus und Bahn nach dem Fahrplan dieses Tages', not f, f[:5])
            f = [(q['id'],q['d']) for q in t if q['x']['o'] == 'spu' and q['d'] in ('2026-12-27','2027-01-02') and q['x']['bus'] is not None]; pruef(f'Auto {modus}: keine Verbindung bleibt ohne Zeit', not f, f)
        await g.evaluate("LS.set('auto',false);S.tag='2026-12-27';mal(1)"); await g.wait_for_timeout(300)
        o = await g.evaluate("(()=>{const h=document.createElement('div');h.innerHTML=anf(weg('spundis'));return [h.innerText||h.textContent,h.querySelectorAll('svg[aria-hidden]').length,anf(weg('niemet'))]})()"); pruef('Strich, Text für Screenreader, ab Haus nichts', 'keine Verbindung' in o[0] and '–' in o[0] and o[1] == 2 and o[2] == '', o)
        await g.evaluate("S.tag='2026-12-29';mal(1)"); await g.wait_for_timeout(300)
        o = await g.evaluate("[...document.querySelectorAll('article.weg,.schild')].filter(e=>{const a=weg((e.dataset.weg||e.querySelector('[data-weg]')?.dataset.weg));return a&&anfahrt(a,S.tag)&&!e.querySelector('.anf')}).map(e=>e.outerHTML.slice(0,160)+e.innerText)"); n = await g.locator('.anf').count(); pruef('jede Karte der Liste zeigt die Zeiten', not o and n > 5, (o, n))
        pruef('nichts ragt über den Rand', await g.evaluate("document.documentElement.scrollWidth<=360&&[...document.querySelectorAll('.anf')].filter(e=>e.offsetWidth).every(e=>e.getBoundingClientRect().right<=360&&e.scrollWidth<=e.clientWidth+1)")); await g.locator('.anf').first.scroll_into_view_if_needed(); await g.screenshot(path=OUT+'/fahrt_liste.png')
        for i in ('tscheisch','surpare','praezer','avers','eravedra'):
            await g.evaluate("i=>wegblatt(i)", i); t = await g.locator('#blatt .anf').first.inner_text(); pruef(f'Tourblatt {i}', 'min' in t or ' h' in t, t)
            if i == 'tscheisch': await g.locator('#blatt h2').first.scroll_into_view_if_needed(); await g.screenshot(path=OUT+'/fahrt_blatt.png')
            await g.evaluate("$('#blatt').close()")
        pruef('keine Skriptfehler', not er, er); await b.close(); print('ALLES GRÜN' if not fehl else 'FEHL', fehl); sys.exit(bool(fehl))
asyncio.run(main())
