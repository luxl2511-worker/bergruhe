"""Offiziell oder nicht bestätigt, Taltouren der Gastgeberin, wilde Ideen: test_regel.py <chromium> <url> <bildordner>"""
import asyncio, json, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []
SLF, WET = [(pathlib.Path(__file__).parent/'proben'/n).read_text() for n in ('slf.json','wetter.json')]; N = {2:'moderate',3:'considerable',4:'high'}
def bulletin(s):
    b = json.loads(SLF)
    for x in b['bulletins']:
        x['publicationTime'], x['nextUpdate'], x['validTime'] = '2026-12-27T16:00:00Z','2026-12-28T07:00:00Z',{'startTime':'2026-12-27T16:00:00Z','endTime':'2026-12-28T16:00:00Z'}
        for r in x['dangerRatings']: r['mainValue'] = N[s]
    return json.dumps(b)
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
def antwort(t):
    async def f(r): await r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'})
    return f
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        async def lauf(s):
            c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300])); await g.clock.set_fixed_time(datetime.fromisoformat('2026-12-27T18:00:00+01:00'))
            for u, t in (('**/aws.slf.ch/**', bulletin(s)), ('**/api.open-meteo.com/**', WET)): await g.route(u, antwort(t))
            await g.goto(URL+'?flach=1#raus'); await g.wait_for_function('L&&W')
            if s == 3:
                x = await g.evaluate("WEGE.filter(a=>offi(a)&&a.art!='drin'&&a.id!='schneeschuh'&&!/^https/.test(OFF[a.id][1]||a.link?.[1]||'')).map(a=>a.id)"); pruef('jede offizielle Tour hat eine Quelle', not x, x)
                x = await g.evaluate("Object.keys(OFF).filter(i=>!weg(i))"); pruef('keine Quelle ohne Tour', not x, x)
                x = await g.evaluate("WEGE.filter(a=>a.gpx&&!TOUR[a.gpx]&&!GPX[a.gpx]).map(a=>a.id)"); pruef('jede Spur ist da', not x, x)
                x = await g.evaluate("""WEGE.filter(a=>a.art!='drin').map(a=>{wegblatt(a.id);const t=$('#blatt').innerText;$('#blatt').close();const n=t.includes('Nicht bestätigt: vor Ort fragen oder mit Guide'),q=t.includes('Offiziell: ');return a.id=='eis'||a.id=='schneeschuh'||(offi(a)?q&&!n:n&&!q)?'':a.id}).filter(Boolean)"""); pruef('Blatt: Quelle oder Warndreieck', not x, x)
                x = await g.evaluate("""WEGE.filter(a=>a.art!='drin'&&a.id!='eis'&&a.id!='schneeschuh').filter(a=>{const e=document.createElement('div');e.innerHTML=ampelKurz(a,TAGE[1])+'<i></i>';const t=e.innerText||e.textContent;return !/Lawinenstufe 3|Kein aktuelles Lawinenbulletin/.test(t)||t.includes('Nicht bestätigt')==offi(a)||!offi(a)&&!e.querySelector('.drei path')||e.lastElementChild.tagName!='I'}).map(a=>a.id)"""); pruef('3D-Karte: Einordnung und Stufe an jeder Tour', not x, x)
                x = await g.evaluate("['juf','bergalga','avers'].flatMap(i=>TAGE.slice(1,6).filter(d=>!planbar(weg(i),d)||!plan(i,d).ok||start(i,d)<'08:45').map(d=>i+d))"); pruef('Taltouren an jedem Tag nach dem Frühstück möglich', not x, x)
                x = await g.evaluate("['juf','bergalga','avers'].map(i=>{wegblatt(i);const t=$('#blatt').innerText;$('#blatt').close();return t.includes('Tipp der Gastgeberin')&&t.includes('Vermutlich Tipp')==(i=='bergalga')&&t.includes('Steilhänge')&&(t.match(/Postauto nach/g)||[]).length>1})"); pruef('Tipp, Hänge und Bus stehen im Blatt', all(x), x)
                x = await g.evaluate("(()=>{LS.set('schuhe',true);const r={};for(const i of ['zwoelfi','chlin','juferalp','sufersee','dorfwald','rappalohn'])r[i]=TAGE.slice(1,6).filter(d=>plan(i,d,null).ok).map(d=>d.slice(8));return r})()"); print('     Tage, an denen die Zeit reicht', x); pruef('neue offizielle Touren an Werktagen möglich', all(len(v) >= 4 for v in x.values()), x); pruef('Lohn am 1.1. nicht', '01' not in x['zwoelfi']+x['rappalohn'], x)
                NEU = "['sascel','wissberg','maerc','tscheisch','juferhorn','mittlerwiss','surpare','piot','chamuotsch','suvretta','surgonda','chilchalp','wannagrat','valserberg','wenglis','safierberg','mittaghorn','praezer','schluechtli','fulhorn']"
                x = await g.evaluate("(T=>{S.tag='2026-12-29';try{return "+NEU+r""".flatMap(i=>{const a=weg(i),f=[];wegblatt(i);const t=$('#blatt').innerText,h=$('#blatt').innerHTML;$('#blatt').close();if(!t.includes('SAC '+a.wt))f.push('Grad');const q=OFF[i][1]||a.link[1];if(!h.includes(a.link[1])||!h.includes(q)||!/tourenportal\/\d+\/(ski|schneeschuh)touren\/\d+$/.test(q))f.push('Link');if(i!='praezer'&&!/nur für (Mitglieder|SAC)|nur Mitglieder/.test(t))f.push('Mitglieder');const n=TAGE.slice(1,5).filter(d=>!plan(i,d,null).ok);if(n.length)f.push('ZEIT '+n);for(const d of TAGE.slice(1,5)){const s=plan(i,d,null).S.at(-2);if(s.z>'16:05')f.push('spät '+s.z)}const fr=nurFrueh(i,'2026-12-29');if(fr!=(start(i,'2026-12-29')<'08:00'))f.push('früh');if(fr&&!a.nurAuto&&(plan(i,'2027-01-01',null).ok||!t.includes('Vor dem Frühstück')))f.push('Feiertag');if(fr&&!wach('2026-12-29')&&planbar(a,'2026-12-29'))f.push('ohne Wahl früh');return f.map(y=>i+' '+y)})}finally{S.tag=T}})(S.tag)"""); pruef('Plan 17: Grad, Quelle, Zeit und Hinweis an jeder neuen Tour', not x, x)
                x = await g.evaluate("WEGE.filter(a=>a.frei&&/^(Ski|Schneeschuh)tour des SAC/.test(OFF[a.id]?.[0]||'')&&!a.wt).map(a=>a.id)"); pruef('jede SAC-Tour nennt ihren Grad', not x, x)
                x = await g.evaluate("(()=>{const f=S.filter,t=S.tab;S.tab='raus';S.filter='drei';mal();const r=[[...document.querySelectorAll('.touren:not([data-alt]) .weg [data-weg]')].map(e=>e.dataset.weg).sort(),WEGE.filter(a=>+(a.name.match(/(\\d{4})\\s?m/)?.[1]||0)>=3000).map(a=>a.id).sort(),obenIds(S.tag)];S.filter=f;S.tab=t;mal();return r})()"); pruef('Filter 3000er zeigt genau die Dreitausender', x[1] == ['chamuotsch','chilchalp','piot','piotue','surgonda','surpare','suvretta','tscheisch'] and x[0] == [i for i in x[1] if i not in x[2]], x)
                x = await g.evaluate("(()=>{wegblatt('piot');const t=$('#blatt').innerText;$('#blatt').close();return t})()"); pruef('Piz Piot: Messwerte und Schlüsselstelle', all(q in x for q in ('Dreitausender','47 Grad','110 m','46 %','Weg des SAC','ungeklärt','WS+')), x[:700])
                x = await g.evaluate("['tscheisch','surpare'].map(i=>{wegblatt(i);const t=$('#blatt').innerText;$('#blatt').close();return t})"); pruef('Dreitausender: Kennzeichen, Messwerte, Ungeklärtes', all('Dreitausender' in t and 'ungeklärt' in t and 'nur Mitglieder' in t for t in x) and '38 Grad' in x[0] and '150 m' in x[0] and '40 Grad auf 40 m' in x[1] and '80 %' in x[1] and 'Felsblöcke' in x[1], x[1][:900])
                x = await g.evaluate("verteile()['2026-12-28']"); pruef('28.12. bleibt Avers', x == 'avers', x)
                x = await g.evaluate("WEGE.filter(a=>PLAN[a.id]).flatMap(a=>TAGE.slice(1,6).filter(d=>!plan(a.id,d,null).ok).map(d=>a.id+' '+d.slice(8)))"); print('     Zeit reicht nicht:', x)
                await g.click('[data-fi=idee]'); await g.wait_for_timeout(300); t = await g.inner_text('#app'); n = await g.locator('article.weg').count(); pruef('eigene Gruppe mit Warndreieck', n == await g.evaluate("WEGE.filter(a=>a.g=='idee').length") >= 3 and 'schlägt sie nie von selbst vor' in t and await g.locator('article.weg .warn .drei').count() == n, [n, await g.locator('article.weg .warn .drei').count(), await g.evaluate('S.filter+S.tab+S.tag'), 'nie von selbst' in t, t[-300:]]); await g.screenshot(path=f'{OUT}/ideen.png', full_page=True)
                pruef('nicht breiter als das Handy', await g.evaluate('document.documentElement.scrollWidth-innerWidth') <= 0)
            for sch in ('false','true'):
                for au in ('false','true'):
                    x = await g.evaluate("""([s,u])=>{LS.set('schuhe',s);LS.set('auto',u);const f=[],alle=new Set(),nimm=(w,i,d)=>{const a=weg(i);if(!a)return;alle.add(i);if(!offi(a)||a.g=='idee')f.push(w+' '+d+' '+i);if(PLAN[i]&&!plan(i,d,null).ok)f.push(w+' ZEIT '+d+' '+i)};
                      for(const d of TAGE.slice(1,6)){ nimm('oben',verteile()[d],d); nimm('zweite',alternativen()[d]?.id,d); S.tag=d; for(const m of (S.filter='passt',tourListe()).matchAll(/data-(?:weg|pin|tausch|setz)="([a-z]+)"/g)) nimm('andere',m[1],d); for(const m of (fruehTipp(d)||'').matchAll(/data-[a-z]+="([a-z]+)"/g)) nimm('früh',m[1],d); for(const a of WEGE) if(planbar(a,d)&&!offi(a)) f.push('planbar '+a.id) }
                      S.filter='alle';return [f,[...alle],WEGE.filter(a=>a.frei&&TAGE.slice(1,6).some(d=>planbar(a,d))).map(a=>a.id)]}""", [sch == 'true', au == 'true']); pruef(f'Stufe {s}, Schneeschuhe {sch}, Auto {au}: nur Offizielles von selbst, Zeit reicht', not x[0], x[0]); print('     gezeigt', x[1], 'frei', x[2])
                    if s == 4: pruef('Stufe 4: keine Bergtour', not x[2], x[2])
                    elif sch == 'true': pruef(f'Stufe {s}: neue Skitouren planbar', {'zwoelfi','chlin'} <= set(x[2]), x[2])
            if s == 4: pruef('Stufe 4: Idee bleibt rot', await g.evaluate("LS.set('auto',false),wegblatt('grattguma'),!!$('#blatt .hinweis.rot')&&$('#blatt').innerText.includes('Nicht bestätigt')"))
            pruef(f'Stufe {s}: keine Skriptfehler', not er, er); await c.close()
        await asyncio.gather(*(lauf(s) for s in (2,3,4))); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
