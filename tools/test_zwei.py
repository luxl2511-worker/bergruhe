"""Zwei Empfehlungen je Tag bei jedem Wetter: test_zwei.py <chromium> <url> <ordner>"""
import asyncio, json, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]
P = pathlib.Path(__file__).parent/'proben'; SLF, WET = (P/'slf.json').read_text(), json.loads((P/'wetter.json').read_text()); N = {2:'moderate',3:'considerable',4:'high'}; fehl = []
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, info if not ok else ''); ok or fehl.append(n)
def bull(s):
    b = json.loads(SLF)
    for x in b['bulletins']:
        x['publicationTime'], x['nextUpdate'], x['validTime'] = '2026-12-27T16:00:00Z','2026-12-28T07:00:00Z',{'startTime':'2026-12-27T16:00:00Z','endTime':'2026-12-28T16:00:00Z'}
        for r in x['dangerRatings']: r['mainValue'] = N[s]
    return json.dumps(b)
def wetter(art):
    w = json.loads(json.dumps(WET))
    for o in w:
        h = o['hourly']; n = len(h['time'])
        if art == 'sturm': h['wind_gusts_10m'] = [85]*n; h['cloud_cover'] = [95]*n; h['sunshine_duration'] = [0]*n; h['snowfall'] = [.4]*n
        if art == 'klar': h['wind_gusts_10m'] = [12]*n; h['cloud_cover'] = [5]*n; h['sunshine_duration'] = [3600]*n; h['snowfall'] = [0]*n; h['rain'] = [0]*n
    return json.dumps(w)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        async def lauf(name, stufe, art, schuhe=False, netz=True):
            c = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)))
            await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-27T18:30:00+01:00')); K = {'access-control-allow-origin':'*'}
            async def ant(r, t): await (r.fulfill(body=t, content_type='application/json', headers=K) if netz else r.abort())
            await g.route('**/aws.slf.ch/**', lambda r: ant(r, bull(stufe))); await g.route('**/api.open-meteo.com/**', lambda r: ant(r, wetter(art)))
            await g.goto(URL+'?flach=1', wait_until='domcontentloaded')
            if netz: await g.wait_for_function('L&&W')
            if schuhe: await g.evaluate("LS.set('schuhe',true)")
            v = await g.evaluate("""(()=>{const V=verteile(),A=alternativen();return TAGE.slice(1,6).map(d=>{S.tag=d;S.tab='heute';mal();const n=$('#app').querySelectorAll('[data-alt]').length;const t=weg(V[d]),a=weg(A[d]?.id);
              S.tab='raus';S.filter='alle';mal();const heute=obenIds(d),L=[...document.querySelectorAll('[data-rang] .schild')].map(x=>x.dataset.weg);
              S.ganz=1;mal();const G=[...document.querySelectorAll('[data-rang] .schild')].map(x=>x.dataset.weg);S.ganz=0;return {teilt:heute.length==2&&heute[0]==t.id&&heute[1]==a?.id&&G.length==WEGE.length-2&&!G.some(i=>heute.includes(i)),d,t:t.id,a:a?.id,g:A[d]?.g,n,plan:!!a&&planbar(a,d)&&offi(a),geht:!!a&&geht(a,d),bahn:!!a&&BAHN[a.id]&&BAHN[a.id]==BAHN[t.id],grund:!!a&&!!anders(t,a,d),frueh:!!a&&(start(a.id,d)||'09')>='08:45',rang:L.length,erst:L.every((x,i)=>i<1||!planbar(weg(x),d)||planbar(weg(L[i-1]),d))}})})()""")
            print(name, [(x['d'][5:], x['t'], x['a'], x['g']) for x in v]); alle = {x['t'] for x in v}
            pruef(f'{name}: jeden Tag genau eine Alternative', all(x['n'] == 1 and x['a'] and x['a'] != x['t'] for x in v), v)
            pruef(f'{name}: Touren zeigt nur die anderen', all(x['teilt'] for x in v), v)
            pruef(f'{name}: erlaubt, machbar, nach dem Frühstück', all(x['plan'] and x['geht'] and x['frueh'] for x in v), v)
            pruef(f'{name}: andere Bahn und echter Grund', all(not x['bahn'] and x['grund'] for x in v), v)
            pruef(f'{name}: höchstens eine Wiederholung', sum(x['a'] in alle for x in v) <= (1 if stufe < 4 and art != 'sturm' else 5), v)
            if art == 'klar': pruef('klar: kein Tag im Dorf', 'dorftag' not in alle, alle); ms = await g.evaluate("(()=>{vm={};am={};const a=performance.now();verteile();alternativen();return performance.now()-a})()"); print('      Rechenzeit', round(ms), 'ms')
            pruef(f'{name}: Liste nach Eignung', all(x['rang'] == 10 and x['erst'] for x in v), v)
            if art == 'sturm' or stufe == 4: pruef(f'{name}: keine Gondel, nichts Offenes', await g.evaluate("I=>I.every(i=>weg(i).art!='offen'&&!BAHN[i])", [i for x in v for i in (x['t'], x['a'])]), v)
            pruef(f'{name}: keine Skriptfehler', not er, er); await g.evaluate("S.tag='2026-12-29';S.tab='heute';mal(1)"); await g.screenshot(path=f'{OUT}/zwei_{name}.png', full_page=True)
            await g.click('[data-pin]'); pruef(f'{name}: Alternative einplanen', await g.evaluate("vorschlag('2026-12-29')") == v[1]['a'] and await g.locator('[data-alt]').count() == 1); await c.close()
        async def pass_():
            c = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)))
            await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-27T18:30:00+01:00')); K = {'access-control-allow-origin':'*'}
            await g.route('**/aws.slf.ch/**', lambda r: r.fulfill(body=bull(3), content_type='application/json', headers=K)); await g.route('**/api.open-meteo.com/**', lambda r: r.fulfill(body=wetter('klar'), content_type='application/json', headers=K))
            await g.goto(URL+'?flach=1', wait_until='domcontentloaded'); await g.wait_for_function('L&&W'); await g.evaluate("S.tag='2026-12-29';wegblatt('sarnrund')")
            t = await g.inner_text('#blatt'); pruef('Pass: Sarneralprunde gratis', 'einmal gratis mit dem Via Mia Pass' in t and '15:50' in t, t[:300]); await g.click('#blatt [data-passk=sarn]')
            t = await g.inner_text('#blatt'); pruef('Pass: benutzt, dann normaler Preis', 'schon benutzt' in t and 'CHF 19' in t and 'einmal gratis' not in t and 'im Pass gratis' not in t, t[:300])
            await g.screenshot(path=f'{OUT}/zwei_pass.png'); await g.evaluate("wegblatt('tguma')"); pruef('Pass: gilt für alle Touren der Bahn', 'schon benutzt' in await g.inner_text('#blatt'))
            await g.evaluate('pass()'); t = await g.inner_text('#blatt'); pruef('Pass: Liste merkt es', t.count('Schon benutzt') == 1, t); await g.screenshot(path=f'{OUT}/zwei_passliste.png'); await g.click('#blatt [data-passk=sarn]'); pruef('Pass: rückgängig', 'Schon benutzt' not in await g.inner_text('#blatt'))
            v = await g.evaluate("(()=>{const r={};for(const d of TAGE.slice(1,6)){const v=verteile()[d],a=alternativen()[d];r[d]=[v,a.id]}return r})()"); print('Bahnen vorher', v)
            r = await g.evaluate("(()=>{const o=[];for(const d of TAGE.slice(1,6))for(const a of WEGE.filter(a=>BAHN[a.id]&&planbar(a,d))){LS.set('steht',{[d]:[BAHN[a.id]]});o.push([d,a.id,planbar(a,d),verteile()[d]==a.id,alternativen()[d]?.id==a.id]);LS.set('steht',{})}return o})()")
            pruef('Bahn steht: ihre Touren sind an dem Tag weg', len(r) > 5 and not any(x[2] or x[3] or x[4] for x in r), r)
            await g.evaluate("S.tag='2026-12-29';wegblatt('sarnrund')"); await g.click('#blatt [data-steht]'); t = await g.inner_text('#blatt'); pruef('Bahn steht: Schalter am Blatt', 'doch' in t and await g.evaluate("!planbar(weg('sarnrund'),'2026-12-29')&&planbar(weg('sarnrund'),'2026-12-30')"), t[:200])
            pruef('Pass: keine Skriptfehler', not er, er); await c.close()
        await asyncio.gather(pass_(), lauf('normal',3,''), lauf('schuhe',3,'klar',True), lauf('sturm',3,'sturm')); await asyncio.gather(lauf('stufe4',4,''), lauf('ohne_netz',3,'',netz=False)); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
