"""Nichts Erledigtes mehr, Rückreise und Pass da, Anrufe noch da: test_begleiter.py <chromium> <url> <ordner>"""
import asyncio, re, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]
TAGE = ['2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02']
WEG = re.compile(r'Was dir noch fehlt|Packliste|Alpenrose anrufen|[Ff]rag\w* (?:\w+ )?(?:in |bei )?(?:der|die) Alpenrose|zum Mitnehmen|nach einem Abendessen|Hausgäste|Nur mit Reservation|einen Tisch|Reservier ab')
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        c = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Europe/Zurich'); pg = await c.new_page(); er = []
        pg.on('pageerror', lambda e: er.append(str(e)))
        await pg.goto(URL+'?date=2026-12-28&time=09:00'); await pg.wait_for_function("localStorage['br.lawine']&&localStorage['br.wetter']", timeout=25000)
        await pg.evaluate("localStorage['br.vorher']='{\"alp\":true}'; navigator.serviceWorker.ready.then(()=>1)"); await pg.wait_for_timeout(1500)
        await pg.reload(); await pg.wait_for_timeout(800)
        assert await pg.evaluate("localStorage['br.vorher']===undefined"), 'alter Speicher noch da'
        for netz in (True, False):
            await c.set_offline(not netz); n = 0
            async def tag(t):  # je Tag eine eigene Seite, die Bereiche wechseln ohne neu zu laden
                q = await c.new_page(); q.on('pageerror', lambda e: er.append(str(e))); k = 0
                for u in ('07:00','12:00','21:00'):
                    await q.goto(f'{URL}?date={t}&time={u}', wait_until='domcontentloaded')
                    for tab in ('heute','raus','essen','ruhe','live'):
                        x = await q.evaluate("t=>{S.tab=t;mal();return document.querySelector('#app').textContent}", tab); k += 1
                        assert not (m := WEG.search(x)), (t, u, tab, m.group())
                if netz: # auch bei Früh los und an jeder Tour
                    x = await q.evaluate("""(()=>{S.tab='heute';const v=LS.get('fruehT',{}),r=WEGE.map(a=>{wegblatt(a.id);return document.querySelector('#blatt').textContent});
                      setzFrueh(S.tag,true);r.push(heute());LS.set('fruehT',v);dunkel();r.push(document.querySelector('#blatt').textContent);return r.join(' ')})()"""); assert not (m := WEG.search(x)), (t, m.group())
                await q.close(); return k
            zwei = asyncio.Semaphore(2)  # mehr Seiten zugleich stürzen auf dem kleinen Server ab
            async def nach(t):
                async with zwei: return await tag(t)
            n = sum(await asyncio.gather(*map(nach, TAGE)))
            print('ohne Aufforderung:', n, 'Ansichten', 'mit Netz' if netz else 'ohne Netz')
            await pg.goto(URL+'?date=2027-01-02&time=08:00'); await pg.reload(); x = await pg.inner_text('#app')
            for z in '08:22 09:52 11:22 10:18 11:52 13:22 13:18 15:02'.split(): assert z in x, z
            assert await pg.locator('#app a[href="https://www.sbb.ch/de"]').count() == 1; await pg.screenshot(path=f'{OUT}/abreise.png', full_page=True)
            await pg.goto(URL+'?date=2026-12-29&time=12:00#live'); await pg.reload(); await pg.click('[data-pass]'); await pg.wait_for_timeout(500); x = await pg.inner_text('#blatt')
            for z in ('Zwei Stunden Mineralbad Andeer','Gondel Tanatzhöhi, hin und zurück','Sesselbahn Feldis','Sesselbahn Sarn','Sesselbahn Darlux','Museum Rheinwald in Splügen','Ein Film im Kino Rätia in Thusis'): assert z in x, z
            await pg.screenshot(path=f'{OUT}/pass.png'); await pg.click('[data-zu]'); await pg.wait_for_timeout(400)
            assert await pg.locator('#app a[href^="tel:"]').count() >= 1, 'Rufbus fehlt'
            # Telefonnummern: jede aus TEL ist noch antippbar. edel (Gasthaus Edelweiss, erst ab Januar offen) hatte nie einen Knopf
            H = await pg.evaluate("""(()=>{const s=new Set(),n=()=>document.querySelectorAll('a[href^="tel:"]').forEach(a=>s.add(a.getAttribute('href').slice(4)));
              for(const t of ['heute','raus','essen','live']){S.tab=t;mal();n()} for(const a of WEGE){wegblatt(a.id);n()} for(const e of ESSEN){essblatt(e.id);n()} verleih();n();geraet();n();dunkel();n();for(const d of TAGE){S.tag=d;for(const k in {heute:1,ruhe:1}){S.tab=k;mal();n()}dunkel();n()}
              return {fehlt:Object.entries(TEL).filter(([k,v])=>k!='edel'&&!s.has(v)).map(x=>x[0]),haus:ESSEN.filter(e=>e.tel).length,n:s.size}})()"""); print('Anrufe:', H); assert not H['fehlt'], H
        await pg.close(); print('Fehler:', er); assert not er; await b.close(); print('gut')
asyncio.run(main())
