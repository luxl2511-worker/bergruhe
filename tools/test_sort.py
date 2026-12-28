"""Touren sortieren: test_sort.py <chromium> <url> <bildordner>"""
import asyncio, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []; P = pathlib.Path(__file__).parent/'proben'
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
WERTE = "[...document.querySelectorAll('.touren:not([data-alt]) .weg [data-weg]')].map(e=>[e.dataset.weg,sortZahl(weg(e.dataset.weg),sortW().k,S.tag)])"
def ordnung(w, ab=False):
    z = [x for _, x in w if x is not None]; return z == sorted(z, reverse=ab) and all(x is None for _, x in w[len(z):])
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        async def seite(netz):
            c = await b.new_context(viewport={'width':360,'height':800}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); g.er = []; g.on('pageerror', lambda e: g.er.append(str(e)[:300]))
            await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-27T18:00:00+01:00')); await g.route(lambda u: not u.startswith('http://127.0.0.1'), lambda r: r.abort())
            if netz:
                s = (P/'slf-regionen.json').read_text(); w = (P/'wetter.json').read_text()
                for u, t in (('**/aws.slf.ch/**', s), ('**/api.open-meteo.com/**', w)): await g.route(u, lambda r, q, t=t: r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'}))
            await g.goto(URL+'?flach=1#raus'); await g.wait_for_function("typeof sortZahl=='function'&&document.querySelector('#sort')"); await g.wait_for_timeout(600); return g
        for netz in (1, 0):
            n = 'mit Netz' if netz else 'ohne Netz'; g = await seite(netz); pruef(n+': Eignung ist die Vorgabe', await g.input_value('#sort') == 'eig' and not await g.locator('[data-dreh]').count())
            await g.evaluate("S.ganz=1;S.tag='2026-12-29';mal()")
            for k in ('auto','bus','zeit','hm','hoch','stufe'):
                await g.select_option('#sort', k); w = await g.evaluate(WERTE); alle = await g.evaluate("WEGE.length-obenIds(S.tag).length"); await g.click('[data-dreh]'); v = await g.evaluate(WERTE)
                pruef(f'{n}: {k} auf und ab, ohne Wert am Ende', len(w) == alle == len(v) and ordnung(w) and ordnung(v, True) and any(x is None for _, x in v) >= (k not in ('auto','bus')), (w[:4], w[-4:], v[:4], v[-4:]))
                if k in ('auto','bus'): await g.click('[data-dreh]'); w = await g.evaluate(WERTE); pruef(f'{n}: {k} ab Haus sind 0 Minuten', w[0][1] == 0 and {x[0] for x in w if x[1] == 0} >= {'niemet','kehren'}, w[:6])
            await g.evaluate("S.tag='2026-12-27';mal()"); await g.select_option('#sort','bus'); w = await g.evaluate(WERTE); pruef(n+': ohne Bus steht am Ende', ('spundis', None) in [tuple(x) for x in w[-15:]], w[-6:])
            await g.click('[data-dreh]'); w = await g.evaluate(WERTE); pruef(n+': auch umgedreht am Ende', w[-1][1] is None and w[0][1] is not None, w[-3:]); await g.evaluate("S.tag='2026-12-29';mal()")
            await g.select_option('#sort','hoch')
            for f in await g.evaluate("Object.keys(FI)"):
                await g.evaluate("f=>{S.filter=f;mal()}", f); w = await g.evaluate(WERTE); h = await g.locator('.touren').count(); pruef(f'{n}: Filter {f}, eine Liste, sortiert', ordnung(w) and h <= (2 if await g.locator('[data-alt]').count() else 1)+(f == 'morgen'), (h, w[:5]))
            await g.evaluate("S.filter='alle';S.ganz=1;mal()"); t = await g.evaluate("[...document.querySelectorAll('.touren:not([data-alt]) .weg [data-weg]')].map(e=>[e.dataset.weg,e.innerText])")
            o = await g.evaluate("WEGE.filter(a=>!offi(a)).map(a=>a.id)"); z = await g.evaluate("WEGE.filter(a=>a.zone).map(a=>a.id)"); dr = await g.evaluate("WEGE.filter(a=>a.art=='drin').map(a=>a.id)")
            pruef(n+': Warndreieck, Zone und Lawinenstufe an jeder Tour', all(('Nicht bestätigt' in x or i not in o) and ('Wildruhezone' in x or i not in z) and ('Lawinenstufe' in x or i in dr) for i, x in t), [i for i, x in t if 'Lawinenstufe' not in x and i not in dr])
            pruef(n+': nichts ragt über den Rand', await g.evaluate("document.documentElement.scrollWidth<=360&&[...document.querySelectorAll('.sort *,.anf,.weg .band small')].filter(e=>e.offsetWidth).every(e=>e.getBoundingClientRect().right<=360)")); pruef(n+': Bedienung ist 44 px hoch', await g.evaluate("[...document.querySelectorAll('.sort select,.sort button')].every(e=>e.offsetHeight>=44)"))
            await g.select_option('#sort','auto'); await g.click('[data-dreh]'); await g.evaluate("$('div.filter').scrollIntoView()"); await g.screenshot(path=f'{OUT}/sort_{netz}.png'); await g.reload(); await g.wait_for_selector('#sort'); pruef(n+': Wahl bleibt nach dem Neuladen', await g.input_value('#sort') == 'auto' and 'Absteigend' in await g.get_attribute('[data-dreh]','aria-label'))
            v = await g.evaluate("[vorschlag('2026-12-29'),vorschlag('2026-12-30')]"); await g.select_option('#sort','eig'); pruef(n+': Vorschlag hängt nicht an der Sortierung', v == await g.evaluate("[vorschlag('2026-12-29'),vorschlag('2026-12-30')]")); pruef(n+': keine Skriptfehler', not g.er, g.er); await g.context.close()
        await b.close(); print('ALLES GRÜN' if not fehl else 'FEHL', fehl); sys.exit(bool(fehl))
asyncio.run(main())
