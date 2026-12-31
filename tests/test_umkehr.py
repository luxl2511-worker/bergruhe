"""Umkehrzeiten mit dem Auto, für alle Touren an drei Tagen nachgerechnet: test_umkehr.py <chromium> <url> <bildordner>
Die Erwartung rechnet dieses Skript selbst aus PLAN und UMKEHR (src/inhalt.js), nicht mit planAuto()."""
import asyncio, json, pathlib, re, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; R = pathlib.Path(__file__).resolve().parent; fehl = []; TAGE = ['2026-12-30','2026-12-31','2027-01-01']
KEHR = re.compile(r'(?:Bist du um|[Ss]pätestens um|Kehr um) (\d\d(?::\d\d| Uhr))')
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
mi = lambda z: int(z[:2])*60 + (int(z[3:5]) if z[2:3] == ':' else 0)
uhr = lambda m: f'{m//60:02}:{m%60:02}'
def grenzen(bis, bus, termin, heim):
    """(Ende mit Reserve, Ende ohne). Tageslicht 16:15 mit 30 Minuten Reserve, Bahn und Bus ohne zweite Reserve"""
    g = [(15*60+45, 16*60+15)] + ([(mi(bis),)*2] if bis else []) + ([(mi(bus)-10,)*2] if bus else []) + ([(mi(termin)-heim-30, mi(termin)-heim)] if termin else [])
    return min(a for a, _ in g), min(b for _, b in g)
def soll(e, termin=''):
    """Erwartete Umkehrzeiten einer Tour in der Reihenfolge des Ablaufs"""
    fest = [(i, s) for i, s in enumerate(e['P']) if s and s[0] and s[0][0] != '+']; genau = bool(fest) and all(len(s) > 2 and s[2] for _, s in fest); aus = []; an = [z for z, t in e['S'] if KEHR.search(t)] # geplante Ankunft an jedem Umkehrpunkt
    for i, s in enumerate(e['P']):
        if not s or not KEHR.search(s[1]): continue
        rel = s[0][0] == '+'; U = e['U']
        if e['fuss']: aus.append(KEHR.search(s[1])[1]); continue # ab Haus: das Auto ändert nichts
        if genau and not rel:
            nach = [q for j, q in fest if j > i]; letzt = (nach or [s])[-1]; bis = letzt[3] if len(letzt) > 3 else None; rueck = sum(q[2] for q in nach); unten = sum(int(q[0][1:]) for q in e['P'][i+1:] if q and q[0][0] == '+') or (15 if bis else 0); bus = None
        else: bis, rueck, bus = U.get('bis'), U['min'], e['bus']; unten = U.get('heim', 0) + (15 if bis else 0)
        weich, hart = grenzen(bis, bus, termin, e['heim'] + unten); k = weich - rueck
        if not rel: k = max(k, min(hart - rueck, mi(an[len(aus)]) + 10))
        aus.append(uhr(k//5*5))
    return aus
HOL = """([d,au,fr])=>{LS.set('auto',au);LS.set('fruehT',Object.fromEntries(TAGE.map(x=>[x,fr])));S.tag=d;return WEGE.filter(a=>PLAN[a.id]).map(a=>{const p=plan(a.id,d),P=schritte(a.id,d),o=(P.find(s=>s.bus||s.ziel)||{}),k=o.bus?o.bus[1]:o.ziel?o.ziel[0].split('_')[0]:'inn',U=UMKEHR[a.id]||null;
  return {id:a.id,nur:!!a.nurAuto,ok:p.ok,P:P.map(s=>s.bus||s.ziel?null:s),fuss:!P.some(s=>s.bus||s.ziel),S:p.S.map(s=>[s.z,s.t]),heim:k=='inn'?0:k=='spu'?75:AUTOZEIT.min[k],U,bus:U?.bus&&BUS[typ(d)].down.map(x=>x.pue&&x.juf).filter(x=>x&&x<='16:15').at(-1),a:achtung(a,d),w:wissen(a,d).join(' '),grund:p.grund||''}})}"""
def antwort(t):
    async def f(r): await r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'})
    return f
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage']); c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300]))
        await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-29T10:00:00+01:00'))
        for u, n in (('**/aws.slf.ch/**','slf'), ('**/api.open-meteo.com/**','wetter')): await g.route(u, antwort((R/f'proben/{n}.json').read_text()))
        await g.goto(URL+'?flach=1#raus'); await g.wait_for_function('L&&W'); J = g.evaluate
        kehr = lambda e: [z for _, t in e['S'] for z in KEHR.findall(t)]
        for d in TAGE:
            T = '19:00' if d == '2026-12-31' else ''; bus = {e['id']: e for e in await J(HOL, [d, False, False])}
            x = [(i, kehr(e)) for i, e in bus.items() if not e['nur'] and kehr(e) != [z for s in e['P'] if s for z in KEHR.findall(s[1])]]; pruef(f'{d} Postauto: Umkehrzeiten wie im Plan', not x, x)
            pruef(f'{d} Grosshorn mit Bus 13:15', kehr(bus['grosshorn']) == ['13:15'], kehr(bus['grosshorn']))
            for fr in (False, True):
                n = f"{d} Auto{' früh' if fr else ''}"; A = await J(HOL, [d, True, fr]); m = [e for e in A if kehr(e)]
                x = [e['id'] for e in m if not e['U'] and not e['fuss'] and any(s and KEHR.search(s[1]) and (s[0][0] == '+' or len(s) < 3) for s in e['P'])]; pruef(f'{n}: Rückweg überall bekannt', not x, x)
                x = [(e['id'], kehr(e), soll(e, T)) for e in m if kehr(e) != soll(e, T)]; pruef(f'{n}: {len(m)} Touren mit Umkehrzeit nachgerechnet', len(m) > 40 and not x, x)
                x = [e['id'] for e in A if not e['ok']]; pruef(f'{n}: keine Tour fällt weg', not x, x)
                x = [(e['id'], kehr(e), z) for e in m for z in KEHR.findall(e['a']+' '+e['w']) + re.findall(r'oder um (\d\d:\d\d)', e['a']) if z not in kehr(e)]; pruef(f'{n}: Ablauf, Hinweis und Gut zu wissen gleich', not x, x)
                x = [(e['id'], e['grund']) for e in m if not e['fuss'] and e['grund'] not in ('licht','bahn','bus')]; pruef(f'{n}: nur Licht, Bahn oder Bus zum Auto begrenzen', not x, x)
                q = {e['id']: e for e in A}; pruef(f'{n}: Grosshorn 13:45', kehr(q['grosshorn']) == ['13:45'], kehr(q['grosshorn']))
                if not fr: pruef(f'{n}: Val Madris dreht um 12:45 um', ['12:45', 'Umkehren, auch wenn die Alp noch nicht erreicht ist'] in q['bles']['S'], q['bles']['S'])
        # Fester späterer Punkt zieht die Umkehrzeit vor, für jede Tour, die danach noch reicht
        d = TAGE[0]; vor = {e['id']: kehr(e) for e in await J(HOL, [d, True, False])}; weit = 0
        for T in ('15:45','17:00'):
            await J("([d,t])=>LS.set('termin',{[d]:t})", [d, T]); A = [e for e in await J(HOL, [d, True, False]) if kehr(e)]
            x = [(e['id'], kehr(e), soll(e, T)) for e in A if kehr(e) != soll(e, T)]; pruef(f'Termin {T}: alle nachgerechnet', not x, x)
            x = [(e['id'], vor[e['id']], kehr(e)) for e in A if any(k > v for k, v in zip(kehr(e), vor[e['id']]))]; pruef(f'Termin {T}: nie später als ohne', not x, x); fr = [e for e in A if kehr(e) < vor[e['id']]]; print('     vorgezogen:', len(fr), 'reicht nicht:', [e['id'] for e in A if not e['ok']]); weit += len(fr)
            x = [(e['id'], e['S'][-1]) for e in A if e['ok'] and any(mi(k) > mi(T) for k in kehr(e))]; pruef(f'Termin {T}: Umkehr vor dem Termin', not x, x)
            if T == '15:45': q = next(e for e in A if e['id'] == 'grosshorn'); pruef('Grosshorn mit Termin 15:45: 12:50', kehr(q) == ['12:50'] and q['ok'] and q['grund'] == 'termin', (kehr(q), q['ok'], q['grund']))
        pruef('Termin zieht Umkehrzeiten vor', weit > 40, weit)
        await J("LS.set('termin',{'2026-12-30':'14:00'})"); q = {e['id']: e['ok'] for e in await J(HOL, [d, True, False])}; pruef('Termin 14:00: Grosshorn reicht nicht mehr', not q['grosshorn'])
        pruef('andere Tage bleiben', [kehr(e) for e in await J(HOL, [TAGE[2], True, False]) if e['id'] == 'grosshorn'] == [['13:45']])
        # Im Tourblatt: Feld, Ablauf, Hinweis
        await J("([d])=>{LS.set('termin',{});LS.set('auto',true);LS.set('fruehT',{});S.tag=d;wegblatt('chlin')}", [d]); t = await g.inner_text('#blatt'); pruef('Blatt nennt 13:40 in Ablauf und Hinweis', t.count('Bist du um 13:40 nicht oben') == 2 and 'nach dem Tageslicht' in t, t[:600])
        await g.fill('#termin', '16:00'); await g.dispatch_event('#termin', 'change'); t = await g.inner_text('#blatt'); pruef('Termin im Blatt zieht beide Zeiten vor', t.count('Bist du um 13:00 nicht oben') == 2 and '13:40' not in t and 'um 16:00 in Innerferrera' in t, re.findall(r'.{0,30}nicht oben', t))
        pruef('Feld nicht breiter als das Handy', await J("$('#blatt').scrollWidth<=innerWidth")); await g.locator('#termin').scroll_into_view_if_needed(); await g.wait_for_timeout(300); await g.screenshot(path=f'{OUT}/umkehr.png')
        await g.fill('#termin', ''); await g.dispatch_event('#termin', 'change'); pruef('Termin gelöscht: wieder 13:40', (await g.inner_text('#blatt')).count('Bist du um 13:40 nicht oben') == 2)
        await J("LS.set('auto',false);wegblatt('chlin')"); t = await g.inner_text('#blatt'); pruef('Mit Postauto kein Feld, 13:30', 'noch etwas vor' not in t and t.count('Bist du um 13:30 nicht oben') == 2)
        pruef('keine Skriptfehler', not er, er); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
