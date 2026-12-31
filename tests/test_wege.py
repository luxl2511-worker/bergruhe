"""Alle Wege durch die App: test_wege.py <chromium> <url> <bildordner> [tab ...]
Öffnet von jedem Tab aus jeden Knopf, der etwas öffnet, und darin wieder jeden. Prüft nach jedem Schritt:
höchstens ein Dialog offen, höchstens drei Schritte über dem Tab, nichts doppelt auf dem Weg,
und Zurück (Browser, Escape, Knopf im Wechsel) landet am Ausgangspunkt mit derselben Scrollposition."""
import asyncio, json, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; TABS = sys.argv[4:] or ['heute','raus','essen','ruhe','live']; fehl = []; P = pathlib.Path(__file__).parent/'proben'
def pruef(n, ok, info=''):
    if not ok: print('FEHLER', n, info, flush=True); fehl.append(n)
def antwort(t):
    async def f(r): await r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'})
    return f
# Knöpfe, die etwas öffnen oder wechseln. Je Art genügt einer, dazu jede Tour mit eigenem Aufbau
OEFFNER = ['weg','berg','ess','gang','cirqa','lw','bul','tiere','dunkel','natur','pass','geraet','ueb','atem','tab','rangl','passt','klein']
HOL = """O=>{const D=document.querySelector('dialog[open]'),R=D||document.querySelector('#app'),r=[],da=new Set();for(const b of R.querySelectorAll('button')){const k=O.find(o=>o in b.dataset);if(!k||!b.getClientRects().length||b.disabled)continue;
 const w=b.dataset[k],art=k=='berg'?w.split(':')[0]:k=='weg'&&['piot','wald','kino','bergalga'].includes(w)?w:k=='tab'?w+(b.dataset.ziel||''):k=='bul'||k=='lw'?(w?'x':''):'',s=k+':'+art+':'+(b.getAttribute('aria-pressed')||'')+(b.closest('.wechsel')?'w':'');if(da.has(s))continue;da.add(s);r.push({sel:`[data-${k}="${CSS.escape(w)}"]`,s,wechsel:!!b.closest('.wechsel'),an:b.getAttribute('aria-pressed')=='true',k})}return r}"""
ORT = """()=>{const d=[...document.querySelectorAll('dialog[open]')].map(x=>x.id);return {tab:S.tab,st:Ort.st.map(v=>[v.art,v.id||'',v.sicht||'']),d,y:Math.round(scrollY),b:d[0]=='blatt'?Math.round($('#blatt').scrollTop):0,n:Ort.n,h:history.state?.n,gewaehlt:document.querySelector('#app')?.dataset.tab}}"""
HOEHE = 'e=>Math.round(e.getBoundingClientRect().top)'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        for tab in TABS:
            # Grobe Bildpunkte: die Karte zeichnet 16-mal weniger, am Layout ändert sich nichts
            c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block', reduced_motion='reduce'); await c.add_init_script("Object.defineProperty(window,'devicePixelRatio',{get:()=>.25})"); g = await c.new_page(); g.set_default_timeout(60000); er = []; g.on('crash', lambda: print('ABSTURZ des Browsers bei', jetzt, flush=True)); g.on('pageerror', lambda e: er.append(str(e)[:300])); g.on('console', lambda m: er.append(m.text[:300]) if m.type == 'warning' and ('SyntaxError' in m.text or 'karte.js' in m.text or 'Verlauf' in m.text) else None)
            await g.clock.install(time=datetime.fromisoformat('2026-12-28T10:00:00+01:00')); await g.route(lambda u: not u.startswith(URL), lambda r: r.abort())
            for u, n in (('**/aws.slf.ch/**','slf'), ('**/api.open-meteo.com/**','wetter')): await g.route(u, antwort((P/f'{n}.json').read_text()))
            await g.goto(URL+'#'+tab); await g.wait_for_function('L&&W&&!holt'); await g.evaluate('mal()'); J = g.evaluate
            await J("LS.set('eigen',[{id:'d1',t:'2026-12-28T09:00:00',typ:'Datei',km:3,hm:100,min:60}]);LS.set('spur.d1',{w:[[46.5,9.4],[46.51,9.41]],h:null});mal()")
            jetzt = ''; gesehen = set(); offen = [[]]; besucht = set(); n_knopf = wende = 0
            async def ruhe():  # bis Verlauf, Dialog und Karte stehen
                try: await g.wait_for_function("!reist&&history.state?.n==Ort.n&&!erwartet.size&&(document.querySelector('dialog[open]')?.id||'')==(!oben()?'':oben().art=='atem'?'atem':oben().sicht=='karte'||oben().art=='karte'?'berg':'blatt')&&(!document.querySelector('#berg[open]')||!!document.querySelector('#berg h2')?.textContent&&!!window.bergKarte)", polling=50)
                except Exception as e:
                    z = await J("()=>({reist,h:history.state?.n,n:Ort.n,erwartet:[...erwartet],st:Ort.st.map(v=>[v.art,v.id,v.sicht]),d:[...document.querySelectorAll('dialog[open]')].map(x=>x.id),h2:document.querySelector('#berg h2')?.textContent})")
                    raise RuntimeError(f'kommt nicht zur Ruhe nach {jetzt}: {z} {er}') from None
            def knopf(d, q): return g.locator(('dialog[open] ' if d else '#app ')+('.wechsel ' if q['wechsel'] else '')+q['sel']).first
            async def hin(weg):  # vom Tab aus dieselben Knöpfe noch einmal
                while (o := await J(ORT))['st'] or o['tab'] != tab: await g.go_back(); await ruhe()
                for q in weg: await druecke(knopf((await J(ORT))['d'], q))
            async def druecke(k):
                await k.evaluate("e=>e.scrollIntoView({block:'center'})"); await g.wait_for_timeout(30); a = await J(ORT); a['sicht'] = await k.evaluate(HOEHE); await k.evaluate('e=>e.click()'); await ruhe(); return a, await J(ORT)
            async def zurueck(wie):
                if wie == 'browser': await g.go_back()
                elif wie == 'escape': await g.keyboard.press('Escape')
                else: await g.evaluate("(document.querySelector('dialog[open] :is([data-zurueck],[data-bergzu],[data-ende])')||document.querySelector('dialog[open] [data-zu]')).click()")
                await ruhe(); return await J(ORT)
            # Live-Daten lassen Blöcke weiter oben wachsen. Dann zählt, dass der Knopf im Bild steht, wo er war
            gleich = lambda a, z: a['st'] == z['st'] and a['tab'] == z['tab'] and a['d'] == z['d'] and (abs(a['y']-z['y']) < 3 and abs(a['b']-z['b']) < 3 or abs(a['sicht']-z['sicht']) < 3)
            while offen:
                weg = offen.pop(0); await hin(weg); hier = await J(ORT); bild = json.dumps([[x[0], x[2]] for x in hier['st']]); besucht.add(bild)
                for q in await J(HOL, OEFFNER):
                    if q['an'] or bild+q['s'] in gesehen: continue
                    gesehen.add(bild+q['s']); jetzt = name = ' > '.join([tab, *[w['s'] for w in weg], q['s']])
                    if (await J(ORT))['st'] != hier['st']: await hin(weg)
                    a, n = await druecke(knopf(hier['d'], q)); n_knopf += 1; ids = [x[0]+x[1] for x in n['st']]
                    pruef(name+': höchstens ein Dialog', len(n['d']) <= 1, n); pruef(name+': höchstens drei Schritte', len(ids) <= 3, n); pruef(name+': nichts doppelt auf dem Weg', len(set(ids)) == len(ids), n); soll = [] if not n['st'] else ['atem'] if n['st'][-1][0] == 'atem' else ['berg'] if n['st'][-1][0] == 'karte' or n['st'][-1][2] == 'karte' else ['blatt']; pruef(name+': das Richtige ist offen', n['d'] == soll, (soll, n)); pruef(name+': Tab gezeichnet', n['tab'] == n['gewaehlt'], n)
                    if q['wechsel']:
                        pruef(name+': Umschalter ist kein Schritt', n['n'] == a['n'], (a, n)); weiter = [*weg, q]
                        await g.evaluate("document.querySelector('dialog[open] .wechsel [aria-pressed=false]').click()"); await ruhe(); z = await J(ORT); pruef(name+': Umschalter führt zurück', z['st'] == a['st'] and (abs(z['b']-a['b']) < 3 or a['st'][-1][0] == 'lawine'), (a, z))
                    elif len(ids) > len(a['st']) or n['n'] > a['n']:
                        wie = ('browser','escape','knopf')[wende % 3] if n['d'] else 'browser'; wende += 1; z = await zurueck(wie); z['sicht'] = await knopf(hier['d'], q).evaluate(HOEHE); pruef(f'{name}: Zurück ({wie}) an den Ausgangspunkt', gleich(a, z), (a, z)); weiter = [*weg, q]
                    else:  # ersetzt die Tour, geht zu etwas darunter zurück oder schliesst bis zum Tab
                        pruef(name+': geht nicht tiefer', n['n'] <= a['n'], (a, n)); weiter = None
                    if weiter and n['st'] and json.dumps([[x[0], x[2]] for x in n['st']]) not in besucht and not any(json.dumps([w['s'] for w in o]) == json.dumps([w['s'] for w in weiter]) for o in offen): offen.append(weiter)
            print(f'{tab}: {len(besucht)} Arten von Ansichten, {n_knopf} Knöpfe'); pruef(tab+': keine Skriptfehler', not er, er); await c.close()
        await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', len(fehl)); sys.exit(bool(fehl))
