"""Lawinen und Planung mit gestellter Uhr und nachgestelltem Bulletin: test_lawine.py <chromium> <url> <bildordner>"""
import asyncio, json, pathlib, sys
from datetime import datetime, timezone
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; P = pathlib.Path(__file__).parent/'proben'
SLF, WET = (P/'slf.json').read_text(), P/'wetter.json'
N = {1:'low',2:'moderate',3:'considerable',4:'high'}
def bulletin(stufe, aus, neu, bis):
    b = json.loads(SLF)
    for x in b['bulletins']:
        x['publicationTime'], x['nextUpdate'], x['validTime'] = aus, neu, {'startTime':aus,'endTime':bis}
        for r in x['dangerRatings']: r['mainValue'] = N[stufe]
    return json.dumps(b)
ABEND = ('2026-12-27T16:00:00Z','2026-12-28T07:00:00Z','2026-12-28T16:00:00Z'); FRUEH = ('2026-12-28T07:00:00Z','2026-12-28T16:00:00Z','2026-12-28T16:00:00Z')
fehl = []
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, info if not ok else ''); ok or fehl.append(n)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        async def neu(uhr, antwort, wetterfehler=False, extra=''):
            c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); st = {'a':antwort,'n':0,'er':[]}
            g.on('pageerror', lambda e: st['er'].append(str(e)[:300])); await g.clock.set_fixed_time(datetime.fromisoformat(uhr))
            async def slf(r):
                st['n'] += 1; await (r.abort() if st['a'] is None else r.fulfill(body=st['a'], content_type='application/json', headers={'access-control-allow-origin':'*'}))
            await g.route('**/aws.slf.ch/**', slf)
            async def wet(r):
                if wetterfehler: await asyncio.sleep(20); return await r.abort()
                await r.fulfill(body=WET.read_text(), content_type='application/json', headers={'access-control-allow-origin':'*'})
            await g.route('**/api.open-meteo.com/**', wet); await g.goto(URL+'?flach=1'+extra); return c, g, st
        lab = lambda g: g.inner_text('.law')
        # 1. Ausgabe von 8 Uhr löst die vom Vorabend ab, ohne Tippen, auch mit offenem Blatt
        c, g, st = await neu('2026-12-28T07:50:00+01:00', bulletin(3,*ABEND)); await g.wait_for_function("L&&W"); await g.wait_for_timeout(300); t = await lab(g)
        pruef('Stand vor 8 Uhr sichtbar', 'Lawinenstufe 3' in t and 'Nächste Ausgabe heute 8 Uhr' in t, t); print('     ', t.replace('\n',' | '))
        n = st['n']; await g.evaluate('frisch()'); pruef('kein unnötiges Laden', st['n'] == n)
        await g.evaluate("wegblatt('avers')"); st['a'] = bulletin(4,*FRUEH); await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-28T08:02:00+01:00')); await g.evaluate('frisch()'); await g.wait_for_timeout(300)
        pruef('offenes Blatt zeigt neue Stufe', 'Lawinenstufe 4' in await g.inner_text('#blatt .hinweis')); await g.evaluate("$('#blatt').close()"); await g.wait_for_timeout(300); t = await lab(g)
        pruef('Heute zeigt neue Stufe', 'Lawinenstufe 4' in t and 'Ausgabe heute 8 Uhr' in t, t); v = await g.evaluate('verteile()'); pruef('Stufe 4: nur drinnen', await g.evaluate("Object.values(verteile()).every(i=>weg(i).art=='drin')"), v); print('      Plan bei Stufe 4', v); await g.screenshot(path=f'{OUT}/stufe4.png', full_page=True)
        # 2. Netz weg: Fehler sichtbar, danach neuer Versuch
        st['a'] = None; await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-28T17:05:00+01:00')); await g.evaluate('frisch()'); await g.wait_for_timeout(500); await g.wait_for_function('!holt'); t = await lab(g); pruef('Abgelaufen sichtbar', 'Abgelaufen' in t, t)
        st['a'] = bulletin(2,'2026-12-28T16:00:00Z','2026-12-29T07:00:00Z','2026-12-29T16:00:00Z'); await g.evaluate('frisch()'); await g.wait_for_timeout(300); t = await lab(g); pruef('nächster Versuch klappt', 'Lawinenstufe 2' in t and 'heute 17 Uhr' in t, t); pruef('keine Skriptfehler', not st['er'], st['er']); await c.close()
        # 3. Hängendes Wetter hält das Bulletin nicht auf
        c, g, st = await neu('2026-12-27T18:00:00+01:00', bulletin(3,*ABEND), True); await g.wait_for_timeout(2500); pruef('Bulletin trotz langsamem Wetter', await g.evaluate('!!L')); await c.close()
        # 4. Vorschlag je Stufe
        for s in (1,2,3,4):
            c, g, st = await neu('2026-12-27T18:00:00+01:00', bulletin(s,*ABEND)); await g.wait_for_function("L&&W"); await g.wait_for_timeout(400); v = await g.evaluate('verteile()'); print('Stufe', s, v)
            pruef(f'Stufe {s}: Plan hat fünf erlaubte Tage', len(v) == 5 and await g.evaluate("Object.entries(verteile()).every(([d,i])=>planbar(weg(i),d))"), v)
            if s == 3: pruef('28.12. bleibt der Avers-Tag', v['2026-12-28'] == 'avers', v); pruef('nur offizielle Touren von selbst', await g.evaluate("(()=>{const s=LS.get('schuhe',false);LS.set('schuhe',true);const r=TAGE.slice(1,6).every(d=>WEGE.every(a=>!planbar(a,d)||offi(a)&&!a.zone));LS.set('schuhe',s);return r})()"), v); pruef('kein Start vor 08:45', await g.evaluate("Object.entries(verteile()).every(([d,i])=>start(i,d)>='08:45')"), v); pruef('Schneeschuhtour im Plan', await g.evaluate("Object.values(verteile()).some(i=>mitSchuh(weg(i)))"), v); t = await g.inner_text('#app'); pruef('Vorschlag für morgen mit Grund', 'Vorschlag für morgen' in t and 'Darum:' in t); await g.screenshot(path=f'{OUT}/stufe3.png', full_page=True); await g.click('[data-hoch]'); await g.wait_for_timeout(300); pruef('Tipp auf morgen öffnet den Tag', await g.evaluate("S.tag=='2026-12-28'&&scrollY<50")); await g.screenshot(path=f'{OUT}/stufe3_morgen.png', full_page=True); await g.click('[data-tab=live]'); await g.wait_for_timeout(500); await g.screenshot(path=f'{OUT}/live3.png', full_page=True)
            await g.evaluate("LS.set('schuhe',true)"); frei = await g.evaluate("TAGE.slice(1,6).flatMap(d=>WEGE.filter(a=>a.frei&&planbar(a,d)).map(a=>d+' '+a.id))"); print('      frei mit eigenen Schneeschuhen:', frei)
            pruef(f'Stufe {s}: offizielle Routen ohne Tafeln', len(frei) > 0 if s < 4 else not frei, frei); pruef(f'Stufe {s}: nie in Wildruhezonen', not any(x.split()[1] in ('macsur','rappa','sanb') for x in frei))
            q = await g.evaluate("""(()=>{const r={};S.tag='2026-12-28';for(const i of ['grosshorn','avers','meltger','wald']){wegblatt(i);r[i]=$('#blatt').innerText;$('#blatt').close()}r.ok=ortOk(weg('grosshorn'),S.tag);r.k=[...document.querySelectorAll('.x')].length;return r})()""")
            if s < 4:
                pruef(f'Stufe {s}: Grosshorn frei wählbar', q['ok'] and 'Laut Auskunft vor Ort offen, Stand 27.12.' in q['grosshorn'] and 'nur mit Guide' not in q['grosshorn'] and 'Für Montag einplanen' in q['grosshorn'] and f'Lawinenstufe {s}' in q['grosshorn'] and '1,5 %' in q['grosshorn'], q['grosshorn'][:500]); pruef('offiziell mit Quelle', 'Offiziell:' in q['avers'] and 'Offiziell:' in q['meltger'] and 'Nicht bestätigt' not in q['meltger'], q['meltger'][:400])
            else: pruef('Stufe 4: rot und neu nachfragen', not q['ok'] and 'Frag neu nach' in q['grosshorn'] and 'heute nicht' in q['avers'] and 'heute nicht' in q['meltger'], q['grosshorn'][:400])
            pruef('Sommerweg: nicht bestätigt', 'Nicht bestätigt: vor Ort fragen oder mit Guide' in q['wald'] and 'Offiziell:' not in q['wald'], q['wald'][:300])
            pruef('viel Neuschnee: Auskunft verfällt', await g.evaluate("(()=>{const h=W.o.juf.h,a=h.snowfall;h.snowfall=h.time.map(t=>t.startsWith('2026-12-31')?1.5:0);const r=!ortOk(weg('grosshorn'),'2027-01-01')&&!planbar(weg('grosshorn'),'2027-01-01');h.snowfall=a;return r})()"))
            pruef('keine Skriptfehler', not st['er'], st['er']); await c.close()
        # 5. Ganz ohne Bulletin: keine freie Route, klarer Hinweis
        c, g, st = await neu('2026-12-27T18:00:00+01:00', None); await g.wait_for_function("W"); await g.wait_for_timeout(300); pruef('ohne Bulletin keine freie Route', await g.evaluate("LS.set('schuhe',true),WEGE.filter(a=>a.frei).every(a=>!planbar(a,'2026-12-28'))")); await g.wait_for_function('!holt', timeout=60000); t = await lab(g); pruef('Fehler sichtbar', 'lädt gerade nicht' in t, t)
        await c.close(); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
