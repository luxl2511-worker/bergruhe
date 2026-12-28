"""Piz Piot: Überschreitung, Vergleich der Wege, Lawinenstufe 3, Zeiten vom 30.12. bis 1.1.: test_piot.py <chromium> <url> <bildordner>"""
import asyncio, json, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []; R = pathlib.Path(__file__).resolve().parent; TAGE = ['2026-12-30','2026-12-31','2027-01-01']
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
def antwort(t):
    async def f(r): await r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'})
    return f
def bulletin():
    b = json.loads((R/'proben/slf.json').read_text())
    for x in b['bulletins']: x['publicationTime'], x['nextUpdate'], x['validTime'] = '2026-12-29T07:00:00Z','2026-12-29T16:00:00Z',{'startTime':'2026-12-29T07:00:00Z','endTime':'2026-12-30T16:00:00Z'}
    return json.dumps(b)
# Bestes Wetter, Schneeschuhe da, früh los erlaubt: dann entscheidet nur noch die Lawinenstufe
KLAR = "()=>{for(const o in W.o){const h=W.o[o].h;h.cloud_cover=h.cloud_cover.map(()=>0);h.wind_gusts_10m=h.wind_gusts_10m.map(()=>5);h.snowfall=h.snowfall.map(()=>0);h.sunshine_duration=h.sunshine_duration.map(()=>3600)}LS.set('schuhe',true);LS.set('fruehT',Object.fromEntries(TAGE.map(d=>[d,true])))}"
STUFE = """([i,s])=>{const a=weg(i);for(const r of regT(a))(L.b[r]??={...L.b['CH-5233']}).st=s;L.reg.av=s; /* die Probe kennt das Bergell (CH-7211) nicht */ vm={};am={};return TAGE.slice(1,6).map(d=>{S.tag=d;return {d,s:lstufe(a),pb:planbar(a,d),oben:[verteile()[d],alternativen()[d]?.id,...(andere(),[...document.querySelectorAll('#blatt [data-weg]')].map(e=>e.dataset.weg))].includes(i)}})}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage']); c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300]))
        await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-29T10:00:00+01:00'))
        for u, t in (('**/aws.slf.ch/**', bulletin()), ('**/api.open-meteo.com/**', (R/'proben/wetter.json').read_text())): await g.route(u, antwort(t))
        await g.goto(URL+'?flach=1#raus'); await g.wait_for_function('L&&W'); J = g.evaluate
        ZEIT = """d=>{S.tag=d;const p=plan('piotue',d),z=p.S.filter(s=>!s.bus),q=i=>(z[i]?.t.match(/um (\\d\\d:\\d\\d)/)||[])[1];wegblatt('piotue');return {ok:p.ok,S:p.S.map(s=>[s.z,s.ank||'']),los:z[0]?.z,joch:z[1]?.z,kehrJ:q(1),gipfel:z[2]?.z,kehrG:q(2),juf:z[3]?.z,frueh:nurFrueh('piotue',d),t:$('#blatt').innerText}}"""
        for au in (False, True):
            await J("au=>{LS.set('auto',au);vm={};am={}}", au)
            for d in TAGE:
                x = await J(ZEIT, d); n = f"{'Auto' if au else 'Bus'} {d[8:]}.{d[5:7]}."; print('     ', n, x['ok'], x['S'], x['kehrJ'], x['kehrG'])
                if not au and d == '2027-01-01': pruef(n+': der Tag reicht nicht, und das steht da', not x['ok'] and 'An diesem Tag reicht die Zeit für diese Tour nicht' in x['t'], x['t'][:300]); continue
                m = lambda z: int(z[:2])*60+int(z[3:])
                pruef(n+': Zeiten schlüssig', x['ok'] and m(x['joch'])-m(x['los']) >= 160 and m(x['gipfel'])-m(x['joch']) >= 60 and m(x['juf'])-m(x['gipfel']) >= 130 and x['joch'] < x['kehrJ'] and x['gipfel'] < x['kehrG'], x)
                pruef(n+': auch nach der Umkehrzeit vor der Dämmerung zurück', m(x['kehrG'])+135 <= m('16:15') and x['juf'] < x['S'][-1][0], x)
                pruef(n+': Hinweis nennt dieselben Umkehrzeiten', f"Bist du um {x['kehrJ']} nicht auf dem Piotjoch oder um {x['kehrG']} nicht oben" in x['t'], x['t'][:200])
                pruef(n+': Start', (x['S'][0] == ['08:45','09:15'] and not x['frueh']) if au else (x['S'][0] == ['07:20','07:53'] and x['frueh'] and 'Startet vor dem Frühstück' in x['t']), x['S'][0])
            await J("d=>{S.tag=d}", TAGE[0]); t = (await J("(wegblatt('piotue'),$('#blatt').innerText)")).replace('\u00a0',' ').replace('\u00ad','')
            f = [q for q in ['Dreitausender','47 Grad','42 Grad','39 Grad','110 m','50 %','Steigeisen und Pickel','Wechten','ungeklärt','Welcher Weg?','Am wenigsten steiles Gelände hat der Weg des SAC','480 m','670 m','900 m','1200 m','Umkehrpunkt','2840 m','Nur Gelände','Ab Lawinenstufe 3','selbst gerechnet','Juferjoch','ZS','12,7','Offiziell'] if q not in t]; pruef('Tourblatt vollständig', not f, (f, t[:1500]))
            pruef('nirgends sicher genannt', 'sichere Route' not in t and 'sicherste' not in t)
        t = (await J("(wegblatt('piot'),$('#blatt').innerText)")).replace('\u00ad',''); pruef('Vergleich steht auch beim Weg des SAC', 'Welcher Weg?' in t and 'Überschreitung ansehen' in t and 'Schlüsselstelle' in t, t[:900])
        await g.click('#blatt [data-weg=piotue]'); await g.wait_for_timeout(700); pruef('Tipp führt vom Vergleich zur Überschreitung', 'als Überschreitung' in await J("$('#blatt h1').innerText"))
        for i in ('piotue','piot'): await J("i=>wegblatt(i)", i); await g.set_viewport_size({'width':360,'height':740}); pruef(i+': nicht breiter als 360', await J("$('#blatt').scrollWidth<=innerWidth")); await g.set_viewport_size({'width':390,'height':844})
        await J("$('#blatt').close()"); await J('('+KLAR+')()')
        for au in (False, True):
            await J("au=>LS.set('auto',au)", au); n = 'Auto' if au else 'Bus'
            for i in ('piotue','piot'):
                for s in (2, 3, 4):
                    x = await J(STUFE, [i, s]); pb = [q['d'][5:] for q in x if q['pb']]
                    if s == 2: pruef(f'{n} {i}: Stufe 2 lässt sie zu', '12-30' in pb and ('01-01' in pb) == au, x)
                    else: pruef(f'{n} {i}: Stufe {s} nie vorgeschlagen', all(q['s'] >= s for q in x) and not pb and not any(q['oben'] for q in x), x)
        x = await J("(()=>{const a=weg('piotue');for(const r of regT(a))L.b[r].st=2;L.reg.av=2;L.b[regT(a)[1]].st=3;const r=[regT(a),lstufe(a),planbar(a,S.tag)];S.filter='drei';L.b[regT(a)[0]].st=3;mal();r.push([...document.querySelectorAll('.weg')].filter(e=>e.querySelector('[data-weg=piotue]')).map(e=>e.innerText)[0]||'');S.filter='alle';return r})()")
        pruef('Stufe 3 in nur einer der beiden Regionen genügt', x[0][:1] == ['CH-5233'] and x[1] == 3 and x[2] is False, x); pruef('Liste sagt es', 'Bei Lawinenstufe 3 nicht' in x[3], x[3])
        for i in ('piotue','piot'):
            x = await J("""i=>{const a=weg(i),[r0,r1]=regT(a),R=()=>TAGE.slice(1,6).some(d=>(vm={},am={},planbar(a,d)));L.b[r0].st=2;L.b[r1].st=2;L.reg.av=2;const da=R(),b=L.b[r1];L.b[r0].st=3;L.reg.av=3;delete L.b[r1];const ohne=[lstufe(a),R()];L.b[r1]=b;L.b[r0].st=2;L.reg.av=2;const bis=L.bis;L.bis='2026-12-28T16:00:00Z';const alt=[lAlt(),R()];L.bis=bis;return {da,ohne,alt}}""", i)
            pruef(i+': fehlt eine Region oder ist das Bulletin alt, kein Vorschlag', x == {'da':True,'ohne':[0,False],'alt':[True,False]}, x)
        x = await J("[!!hat3d('piotue'),weg('piot').grp==weg('piotue').grp,TOUR.piotue.w[0],TOUR.piotue.w.at(-1),TOUR.piotue.p.map(q=>q[1])]"); pruef('Karte hat die Runde, gleiche Gruppe', x[0] and x[1] and abs(x[2][0]-x[3][0]) < .001 and abs(x[2][1]-x[3][1]) < .001 and max(x[4]) > 3000, x[:4])
        pruef('keine Skriptfehler', not er, er); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
