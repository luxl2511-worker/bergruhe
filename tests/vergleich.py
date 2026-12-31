"""Schreibt Pläne, Umkehrzeiten, Vorschläge und das HTML aller Ansichten in eine JSON-Datei, zum Vergleich zweier Stände: vergleich.py <chromium> <url> <ausgabe.json>
Wetter, Bulletin und Uhr sind gestellt, darum sind zwei Läufe desselben Stands gleich."""
import asyncio, json, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, AUS = sys.argv[1:4]; UHR = sys.argv[4:] or ['10:00','18:30']
H = pathlib.Path(__file__).resolve().parent; P = H/'proben'
RECHNUNG = """([au,fr,sch])=>{const r={};{LS.set('auto',au);LS.set('schuhe',sch);LS.set('fruehT',Object.fromEntries(TAGE.map(x=>[x,fr])));
 for(const d of TAGE){S.tag=d;const k=[au?'auto':'bus',fr?'früh':'normal',sch?'schuhe':'ohne',d].join(' ');const V=vorschlag(d),Z=zweite(d);r[k]={vorschlag:V,zweite:Z||null,touren:Object.fromEntries(WEGE.map(a=>{const q={planbar:planbar(a,d),punkte:+punkte(a,d).toFixed(6),stufe:lstufe(a),geht:geht(a,d)};
  if(!sch&&PLAN[a.id]){const p=plan(a.id,d);Object.assign(q,{S:p.S.map(s=>[s.z,s.ank||'',s.t]),ok:p.ok,u:p.u||null,grund:p.grund||'',start:start(a.id,d)||'',achtung:achtung(a,d),wissen:wissen(a,d),warum:warum(a,d),anfahrt:(x=>x&&[x.o,x.auto,x.bus])(anfahrt(a,d))})}return [a.id,q]}))}}}
 for(const k of ['auto','schuhe','fruehT'])localStorage.removeItem('br.'+k);return r}"""
ANSICHT = """()=>{const r={},sauber=h=>h.replace(/\\?t=\\d+/g,'');S.q='';for(const d of TAGE){S.tag=d;for(const t of Object.keys(TAB)){S.tab=t;r[t+' '+d]=sauber(TAB[t][2]())}}
 S.tab='raus';for(const f of Object.keys(FI)){S.filter=f;for(const s of ['eig','auto','hm','stufe']){LS.set('sort',{k:s});r['liste '+f+' '+s]=tourListe()}}S.filter='alle';localStorage.removeItem('br.sort');
 const blatt=(n,f)=>{try{f();r['blatt '+n]=sauber($('#blatt .in').innerHTML)}catch(e){r['blatt '+n]='FEHLER '+e}};for(const d of ['2026-12-30','2027-01-01']){S.tag=d;for(const a of WEGE)blatt(a.id+' '+d,()=>wegblatt(a.id))}
 for(const e of ESSEN)blatt('essen '+e.id,()=>essblatt(e.id));for(const [n,f] of Object.entries({geraet:()=>geraet(),tiere:()=>tiere(),dunkel:()=>dunkel(),pass:()=>pass(),cirqa:()=>cirqa()}))blatt(n,f);$('#blatt').close();return r}"""
def antwort(t):
    async def f(r): await r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'})
    return f
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage','--disable-gpu','--renderer-process-limit=1']); aus = {}
        for uhr in UHR:
            c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300])); await g.clock.set_fixed_time(datetime.fromisoformat(f'2026-12-28T{uhr}:00+01:00')); g.set_default_timeout(240000)
            await g.route(lambda u: not u.startswith(URL), lambda r: r.abort())
            for u, n in (('**/aws.slf.ch/**','slf'), ('**/api.open-meteo.com/**','wetter')):
                await g.route(u, antwort((P/f'{n}.json').read_text()))
            await g.goto(URL+'?flach=1#raus'); await g.wait_for_function('L&&W'); await g.wait_for_function('!holt')
            aus[uhr] = {'rechnung': {k: v for x in [(a, f, s) for a in (False, True) for f in (False, True) for s in (False, True)] for k, v in (await g.evaluate(RECHNUNG, list(x))).items()}, 'ansicht': await g.evaluate(ANSICHT), 'fehler': er}; print(uhr, len(aus[uhr]['rechnung']), 'Tage', len(aus[uhr]['ansicht']), 'Ansichten', er); await c.close()
        await b.close(); pathlib.Path(AUS).write_text(json.dumps(aus, ensure_ascii=False, sort_keys=True))
asyncio.run(main())
