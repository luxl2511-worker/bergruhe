"""Dreibündenstein ab Pradaschier: Angaben im Blatt, Bahn, Umkehrzeit, Lawinenstufe: test_pradasch.py <chromium> <url> <bildordner>"""
import asyncio, json, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []; R = pathlib.Path(__file__).resolve().parent
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
def antwort(t):
    async def f(r): await r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'})
    return f
def bulletin():
    b = json.loads((R/'proben/slf.json').read_text())
    for x in b['bulletins']: x['publicationTime'], x['nextUpdate'], x['validTime'] = '2026-12-28T07:00:00Z','2026-12-28T16:00:00Z',{'startTime':'2026-12-28T07:00:00Z','endTime':'2026-12-29T16:00:00Z'}
    return json.dumps(b)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage']); c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300]))
        await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-28T10:00:00+01:00'))
        for u, t in (('**/aws.slf.ch/**', bulletin()), ('**/api.open-meteo.com/**', (R/'proben/wetter.json').read_text())): await g.route(u, antwort(t))
        await g.goto(URL+'?flach=1#raus'); await g.wait_for_function('L&&W'); J = g.evaluate
        for au in (False, True):
            n = 'Auto' if au else 'Bus'; await J("au=>{LS.set('auto',au);vm={};am={};S.tag='2026-12-29'}", au)
            x = await J("""TAGE.slice(1,6).map(d=>{const a=weg('pradasch'),p=plan(a.id,d),S=p.S,z=S.filter(s=>!s.bus);return {d,ok:p.ok,start:S[0].z,an:S[0].ank,los:z[1].z,oben:z[2].z,kehr:(z[2].t.match(/um (\\d\\d:\\d\\d)/)||[])[1],berg:z[3].z,heim:S.at(-1).z,da:S.at(-1).ank,frueh:nurFrueh(a.id,d),pb:planbar(a,d),min:[zuMin(z[2].z)-zuMin(z[1].z),zuMin(z[3].z)-zuMin(z[2].z)]}})""")
            for q in x: print('     ', n, list(q.values()))
            pruef(n+': jeder Tag reicht', all(q['ok'] and q['min'][0] >= 150 and q['min'][1] >= 105 for q in x), x)
            pruef(n+': Umkehrzeit lässt 1¾ Stunden bis 15:30', all(q['oben'] < q['kehr'] <= '13:45' and q['berg'] <= '15:30' for q in x), x)
            pruef(n+': Start zum Frühstück', all((q['start'] >= '08:45' and not q['frueh']) if au else ('08:00' <= q['start'] < '08:45' and q['frueh'] and not q['pb']) for q in x), x)
            f = await J("anfahrt(weg('pradasch'),S.tag)"); pruef(n+': Fahrzeiten 61 Minuten und rund 2 Stunden', f['auto'] == 61 and f['bus'] == (123 if au else 119), f)
            t = await J("(wegblatt('pradasch'),$('#blatt').innerText)")
            f = [q for q in ['28.12. um 12:14','als offen gemeldet','Bericht jetzt','16 Uhr','CHF 19','Nicht im Via Mia Pass','selbst gerechnet','Unterschied zur Tour ab Feldis','Einen markierten Winterweg','nicht gefunden','533','Warnregion','CHF 20','7,1','Churwalden'] if q not in t]; pruef(n+': Tourblatt vollständig', not f, (f, t[:1500]))
            pruef(n+': kein Pass-Hinweis', 'im Pass gratis' not in t and 'einmal gratis' not in t); pruef(n+': Frühstück', ('Frühstück knapp' in t) != au, t[:400])
            await J("$('#blatt').style.maxHeight='none'"); await g.set_viewport_size({'width':390,'height':min(4200, await J("$('#blatt').scrollHeight")+20)}); await g.wait_for_timeout(500); await g.screenshot(path=f'{OUT}/prad_{n}.png'); pruef(n+': nicht breiter als das Handy', await J("$('#blatt').scrollWidth<=innerWidth")); await g.set_viewport_size({'width':390,'height':844})
        l = await J("[...document.querySelectorAll('#blatt [data-status] a,#blatt [data-bahn] a')].map(a=>a.href)"); pruef('Links zu Bericht, Zeiten, Preisen', len(l) == 3, l)
        x = await J("""(()=>{const a=weg('pradasch'),r=regT(a),alt=L.b[r[0]].st,o={};LS.set('auto',true);for(const s of [2,3,4]){L.b[r[0]].st=s;L.reg.br=s;o[s]=[lstufe(a),planbar(a,S.tag)]}L.b[r[0]].st=L.reg.br=alt;LS.set('steht',{[S.tag]:['prad']});o.steht=planbar(a,S.tag);LS.set('steht',{});return [r,o]})()""")
        pruef('Warnregion 5122, bis Stufe 3 ja, ab 4 und bei stehender Bahn nein', x == [['CH-5122'], {'2':[2,True],'3':[3,True],'4':[4,False],'steht':False}], x)
        x = await J("TAGE.slice(1,6).map(d=>[verteile()[d],alternativen()[d]?.id])"); pruef('Beide Wege zum Dreibündenstein nie nebeneinander', all(not {'dreib','pradasch'} <= set(q) for q in x) and sum(q[0] in ('dreib','pradasch') for q in x) < 2, x)
        x = await J("['Pradaschier','windegga','Churwalden','pradaschir'].map(q=>suche(q).has('pradasch'))"); pruef('Suche findet die Tour', all(x), x)
        x = await J("[!!hat3d('pradasch'),TOUR.pradasch.w[0],TOUR.pradasch.w.at(-1)]"); pruef('Karte hat die Spur, hin und zurück', x[0] and x[1] == x[2], x)
        pruef('keine Skriptfehler', not er, er); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
