"""Bulletin je Warnregion, Vergleich mit der Tour, Lawinenwissen (Plan 18): test_problem.py <chromium> <url> <bildordner> [echtes_bulletin.json]"""
import asyncio, json, pathlib, re, sys, html
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; P = pathlib.Path(__file__).parent/'proben'; SLF = pathlib.Path(sys.argv[4]).read_text() if len(sys.argv) > 4 else (P/'slf-regionen.json').read_text(); WET = (P/'wetter.json').read_text()
ALLE = ['N','NE','E','SE','S','SW','W','NW']; fehl = []
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, info if not ok else ''); ok or fehl.append(n)
def prob(t, lo=None, hi=None, a=ALLE, z='all_day'):
    e = {**({'lowerBound': str(lo)} if lo else {}), **({'upperBound': str(hi)} if hi else {})}
    return {'problemType': t, 'validTimePeriod': z, 'comment': f'Text zu {t}. <br/> Zweiter Satz.', **({'elevation': e} if e else {}), **({'aspects': a} if a else {})}
def bulletin(P):
    b = json.loads(SLF)
    for x in b['bulletins']: x['publicationTime'], x['nextUpdate'], x['validTime'] = '2026-12-27T16:00:00Z', '2026-12-28T07:00:00Z', {'startTime':'2026-12-27T16:00:00Z','endTime':'2026-12-28T16:00:00Z'}; x['avalancheProblems'] = x['avalancheProblems'] if P is None else P
    return json.dumps(b)
glatt = lambda t: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]*>', ' ', t))).strip()
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        async def neu(P, uhr='2026-12-28T07:30:00+01:00', tab='live'):
            c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); g.er = []; g.a = bulletin(P)
            g.on('pageerror', lambda e: g.er.append(str(e)[:300])); await g.clock.set_fixed_time(datetime.fromisoformat(uhr))
            async def slf(r): await (r.abort() if g.a is None else r.fulfill(body=g.a, content_type='application/json', headers={'access-control-allow-origin':'*'}))
            await g.route('**/aws.slf.ch/**', slf); await g.route('**/api.open-meteo.com/**', lambda r: r.fulfill(body=WET, content_type='application/json', headers={'access-control-allow-origin':'*'}))
            await g.goto(URL+'?flach=1#'+tab); await g.wait_for_function('L&&W&&!holt'); await g.evaluate('mal()'); return c, g
        T = lambda g, i: g.evaluate("i=>{wegblatt(i);const t=$('[data-prob]')?.innerText||'';$('#blatt').close();return t}", i)
        async def ende(c, g, n): pruef(f'{n}: keine Skriptfehler', not g.er, g.er); await c.close()
        # 1. Bulletin wie geliefert: jeder Text des SLF steht unverändert da, je Warnregion
        c, g = await neu(None); B = json.loads(g.a)['bulletins']; R = await g.evaluate('RID')
        for k, ids in R.items():
            await g.evaluate('k=>bulBlatt(k)', k); t = await g.evaluate("[...document.querySelectorAll('#blatt blockquote')].map(x=>x.innerText).join(' ')"); t = glatt(t); voll = await g.inner_text('#blatt'); f = []
            for i in ids:
                x = next((y for y in B if any(r['regionID'] == i for r in y['regions'])), None)
                if not x: f.append('fehlt '+i); continue
                name = next(r['name'] for r in x['regions'] if r['regionID'] == i)
                if name not in voll: f.append(name)
                for s in {q['comment'] for q in x['avalancheProblems']} | {x['snowpackStructure']['comment'], x['tendency'][0]['comment']}:
                    if glatt(s) not in t: f.append(glatt(s)[:80])
                for q in x['avalancheProblems']:
                    if q.get('elevation', {}).get('lowerBound', '') not in voll or await g.evaluate('t=>lpName(t)', q['problemType']) not in voll: f.append(q['problemType'])
            pruef(f'Bulletin {k} {ids}: Text, Name, Problem, Höhe', not f and 'Ausgabe' in voll and 'gilt bis' in voll, f)
        await g.evaluate("$('#blatt').close()"); t = await g.inner_text('#app'); pruef('Live zeigt Problem, Schneedecke und Ausblick', all(w in t for w in ('Gefahrenbeschrieb','Schneedecke','Ausblick','unverändert')), t[:200])
        o = await g.evaluate("WEGE.filter(a=>a.art!='drin'&&!['eis','schneeschuh'].includes(a.id)).filter(a=>{const t=problem(a,S.tag);return !(/genannten? Bereich/.test(t)||a.id=='rodel'&&t.includes('keine Spur'))||!t.includes('keine Freigabe')}).map(a=>a.id)"); pruef('jede Tour nennt Problem und Lage', not o, o)
        o = await g.evaluate("['niemet','wald','praezer','surpare','avers'].map(i=>{const t=problem(weg(i),S.tag);return i+': '+bul(weg(i)).map(b=>t.includes('Warnregion '+esc(b.name))?b.name:'FEHLT').join(' + ')})"); print('     ', o); pruef('genaue Warnregion', o == ['niemet: Rheinwald','wald: Rheinwald','praezer: Domleschg - Lenzerheide + Obersaxen - Safiental','surpare: Bivio + Avers','avers: Avers'], o)
        o = await g.evaluate("(()=>{const a=weg('surpare'),b=L.b['CH-5234'],v=b.st;b.st=4;const r=[lstufe(a),ampel(a,'2026-12-28').includes('Warnregion Bivio'),planbar(a,'2026-12-28')];b.st=v;return r})()"); pruef('höhere Stufe der zweiten Region zählt', o == [4,True,False], o)
        o = await g.evaluate("WEGE.filter(a=>a.gpx&&!HANG[a.gpx]).map(a=>a.id)"); pruef('Hangdaten für jede Spur', not o, o); await g.set_viewport_size({'width':390,'height':1500}); await g.evaluate("wegblatt('surpare')"); await g.wait_for_timeout(600); await g.screenshot(path=f'{OUT}/p_tour.png'); pruef('nicht breiter als das Handy', await g.evaluate("$('#blatt').scrollWidth<=innerWidth&&document.documentElement.scrollWidth<=innerWidth"))
        # Vom Problem mit einem Tipp zum Wissen und zurück
        await g.click('[data-prob] [data-lw]'); await g.wait_for_timeout(200); y = await g.evaluate("$('#lw-wind_slab').getBoundingClientRect().top-$('#blatt').getBoundingClientRect().top"); pruef('Tipp führt zum Abschnitt Triebschnee', 0 <= y < 80 or 'Triebschnee' not in await g.inner_text('#blatt'), y); pruef('Aktuelles Problem ist markiert', 'Aktuell in der Warnregion' in await g.inner_text('#lw-wind_slab')); await g.click('#blatt [data-weg=surpare]'); pruef('zurück zur Tour', 'Piz Surparé' in await g.inner_text('#blatt h1'))
        g.a = None; await g.context.set_offline(True); await g.evaluate("lawWissen('')"); t = await g.inner_text('#blatt'); pruef('Wissen ohne Netz', all(w in t for w in ('Neuschnee','Triebschnee','Altschnee','Nassschnee','Gleitschnee','Alarmzeichen','Die fünf Stufen','Weiterlesen','1414'))); await ende(c, g, 'echt')
        # 2. Mehrere Probleme mit eigenen Bereichen, auch nass, nur am Nachmittag und mit Waldgrenze
        c, g = await neu([prob('wind_slab',2400,a=['NW','N','NE']), prob('wet_snow',hi=1800,a=['SE','S','SW'],z='later'), prob('gliding_snow','treeline',a=None)]); t = await T(g,'surpare')
        pruef('drei Probleme, drei Zeilen', all(w in t for w in ('Triebschnee','Nassschnee','Gleitschnee','Nordwest über Nord bis Nordost, über 2400 m','Südost über Süd bis Südwest, unter 1800 m, am Nachmittag','alle Expositionen, über der Waldgrenze')), t); pruef('nass unter 1800 m trifft Surparé nicht', 'Ihr tiefster Punkt liegt auf' in t, t)
        t = await T(g,'rhein'); pruef('nass unter 1800 m trifft den Rheinweg', 'Diese Tour berührt den genannten Bereich' in t, t); await ende(c, g, 'mehrere')
        # 3. Höhe und Exposition zählen beide
        c, g = await neu([prob('wind_slab',2400,a=['N'])]); r = {i: await g.evaluate("i=>trifft(HANG[weg(i).gpx],bul('av')[0].p[0]).k", i) for i in ('juferhorn','rhein','panell')}; pruef('Juferhorn mit Nordhang drin, Talwege draussen', r == {'juferhorn':2,'rhein':0,'panell':0}, r)
        t = await T(g,'panell'); pruef('ausserhalb heisst nicht sicher', 'heisst nicht sicher' in t and 'keine Freigabe' in t, t)
        r = await g.evaluate("[[{l:'2600',a:[0]},{m:[2000,2500],e:{},s:'0oo'}],[{l:'2400',a:[1]},{m:[2000,2500],e:{},s:'0oo'}],[{l:'2400',a:[3]},{m:[2000,2500],e:{},s:'0oo'}],[{l:'3000',a:[0]},{m:[2000,2500],e:{},s:'0oo'}],[{l:'2400',a:[0]},{m:[2000,2500],e:{'0o':20},s:'0oo'}],[{u:'2400',a:[0]},{m:[2000,2500],e:{},s:'0ns'}]].map(([p,h])=>trifft(h,p).k)"); pruef('Rand: 200 m und ein Achtelkreis', r == [1,1,0,0,2,2], r); await ende(c, g, 'Bereich')
        # 4. Kein ausgewiesenes Problem, als leere Liste und als eigener Typ
        for P_ in ([], [{'problemType':'no_distinct_avalanche_problem','comment':'Einzelne Gefahrenstellen.'}]):
            c, g = await neu(P_); t = await T(g,'sascel'); pruef('kein Problem: klar gesagt, ohne Entwarnung', 'kein ausgeprägtes Lawinenproblem' in t and 'trotzdem möglich' in t and 'Bereich' not in t, t); t = await g.inner_text('#app'); pruef('Live ohne Problem', 'Kein ausgeprägtes Lawinenproblem' in t and (not P_ or 'Einzelne Gefahrenstellen.' in t)); await ende(c, g, 'ohne')
        # 5. Abgelaufen und ohne Netz: nie als aktuell
        c, g = await neu(None); g.a = None; await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-28T17:30:00+01:00')); await g.evaluate('frisch()'); await g.wait_for_function('!holt', timeout=60000); await g.evaluate('mal()'); t = await T(g,'sascel'); u = await g.inner_text('#app')
        pruef('Tour: abgelaufen, kein Problem genannt', 'nicht aktuell' in t and 'galt bis' in t and not re.search('Triebschnee|Altschnee', t), t); pruef('Live: abgelaufen, alles in der Vergangenheit', all(w in u for w in ('Abgelaufen','Damals gemeldete Probleme','galt bis','Rückblick')) and 'Nächste Ausgabe' not in u.split('Lawinen im Avers')[1].split('Nächste Postautos')[0], u[:900])
        await g.evaluate("S.tab='heute';mal()"); pruef('Heute nennt kein altes Problem', not re.search('Triebschnee|Altschnee', await g.inner_text('.law')), await g.inner_text('.law')); await g.evaluate("S.blatt='sascel';wegblatt('sascel');lawWissen('')"); pruef('Wissen markiert nichts Altes', 'Aktuell' not in await g.inner_text('#blatt')); await ende(c, g, 'abgelaufen')
        # 6. Noch keine Ausgabe für den Tag der Tour
        c, g = await neu(None); await g.evaluate("S.tag='2026-12-30'"); t = await T(g,'sascel'); pruef('Tag ohne Ausgabe: gesagt', 'bis heute 17 Uhr' in t and 'noch keine Ausgabe' in t and 'Lawinenproblem heute' not in t, t); await ende(c, g, 'später')
        # 7. Alter Speicher ohne Bulletintext, gar kein Bulletin
        c, g = await neu(None); await g.evaluate("delete L.b;mal()"); t = await T(g,'sascel'); pruef('alter Speicher: unbekannt', 'nicht bekannt' in t, t); pruef('alter Speicher lädt neu', await g.evaluate('!!lFaellig()')); await g.evaluate("L=null;mal();bulBlatt('rh');lawWissen('')"); await ende(c, g, 'leer')
        await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
