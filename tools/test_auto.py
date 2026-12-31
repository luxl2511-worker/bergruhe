"""Rechnung mit dem Auto und Touren, die nur mit dem Auto gehen: test_auto.py <chromium> <url> <bildordner>"""
import asyncio, json, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []; R = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(R)); NUR = ['chamuotsch','suvretta','surgonda','chilchalp']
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
        await g.goto(URL+'?flach=1#raus'); await g.wait_for_function('L&&W')
        J = lambda s: g.evaluate(s)
        await J("LS.set('auto',true);S.tag='2026-12-29';1")
        x = await J("""TAGE.slice(1,6).flatMap(d=>WEGE.filter(a=>PLAN[a.id]).flatMap(a=>{const p=plan(a.id,d),f=[],m=zuMin;if(!p.ok)f.push('ZEIT');if(/Kein Bus|undefined|NaN/.test(JSON.stringify(p.S)))f.push('TEXT');
          p.S.forEach((s,i)=>{if(i&&s.z<p.S[i-1].z||i&&p.S[i-1].ank>s.z)f.push('Reihenfolge '+s.z);if(!s.bus&&/Bus|Haltestelle/.test(s.t))f.push('Bus im Text: '+s.t);const u=s.t.match(/(?:Bist du|pätestens) um (\\d\\d:\\d\\d)/);if(u&&u[1]<s.z&&!/umkehren/.test(s.t))f.push('Umkehr vor Ankunft '+s.t)});
          if(a.art!='drin'){const l=p.S.filter(s=>!s.bus).at(-1);if(a.g=='gipfel'&&l.z>'16:15')f.push('dunkel '+l.z)} if((p.S.find(s=>s.z)?.z<'08:45')!=nurFrueh(a.id,d))f.push('Start '+p.S[0].z); return f.map(q=>d+' '+a.id+' '+q)}))"""); pruef('Auto: jede Tour an jedem Tag schlüssig', not x, x[:8])
        x = await J("""WEGE.filter(a=>PLAN[a.id]).filter(a=>{const alt=nurFrueh(a.id,S.tag);if(!alt)return false;FRUEHA.splice(FRUEHA.indexOf(a.id),1);const ok=plan(a.id,S.tag).ok;FRUEHA.push(a.id);return ok}).map(a=>a.id)"""); pruef('Früh nur, was nach dem Frühstück nicht reicht', not x, x)
        x = await J("""WEGE.filter(a=>PLAN[a.id]).flatMap(a=>{const s=plan(a.id,S.tag).S.filter(s=>s.bus&&/^Fahren/.test(s.t));return s.filter(q=>{const [z]=[q.t.match(/<b>(.*?)<\\/b>/)[1]];const n=zuMin(q.ank)-zuMin(q.z);return !Object.entries(ORT).some(([k,v])=>v==z)||n<=0||!q.t.includes(' '+n+' Minuten')}).map(q=>a.id+q.t)})"""); pruef('Fahrzeit ist die Autozeit', not x, x)
        x = await J("['tscheisch','piot'].map(i=>[plan(i,S.tag).ok,start(i,S.tag),nurFrueh(i,S.tag),(wegblatt(i),$('#blatt').innerText)])"); [print('     ', q[:3], q[3][q[3].find('Bist du um'):][:45]) for q in x]
        pruef('Tscheischhorn und Piz Piot reichen nach dem Frühstück', all(q[0] and q[1] == '08:45' and not q[2] and 'Vor dem Frühstück' not in q[3] and 'reicht die Zeit' not in q[3] and 'um 12:30 nicht' not in q[3] for q in x), [q[:3] for q in x])
        x = await J("WEGE.filter(a=>a.achtung&&PLAN[a.id]).filter(a=>{const t=achtung(a,S.tag),z=t.match(/\\d\\d:\\d\\d/g)||[],p=plan(a.id,S.tag).S.map(s=>s.t).join(' ');return /Bus/.test(t)||/Bist du um/.test(t)&&z.some(q=>!p.includes(q))}).map(a=>a.id+' '+achtung(a,S.tag))"); pruef('Hinweis und Ablauf nennen dieselbe Umkehrzeit', not x, x)
        x = await J("['avers','rhein','rappa','juf'].map(i=>plan(i,S.tag).S.map(s=>s.t).join(' | '))"); pruef('Überschreitung: mit dem Postauto zurück zum Auto', all('Dort steht das Auto' in q for q in x), x)
        x = await J("(LS.set('schuhe',true),%s.map(i=>[i,planbar(weg(i),S.tag),lstufe(weg(i)),bul(weg(i)).map(b=>b.name)+'']))" % NUR); print('     ', x); pruef('Mit Auto: Lawinenstufe der Region bekannt', all(q[2] and q[3] for q in x), x)
        x = await J("%s.map(i=>{wegblatt(i);const t=$('#blatt').innerText;return [i,t]})" % NUR); W = {'chamuotsch':['L+','36 Grad','90 m','Julier','1 h 30'],'suvretta':['WS','36 Grad','100 m','Julier','1 h 30'],'surgonda':['WS-','40 Grad','240 m','Julier','Tageslicht nicht','07:20'],'chilchalp':['WS','39 Grad','Skidepot','A13','Tageslicht nicht','07:00','32']}
        for i, t in x: f = [q for q in W[i]+['Nur mit Auto','Dreitausender','ungeklärt','nur Mitglieder','Strassenzustand jetzt','Warnregion','Bist du um','–'] if q not in t]; pruef(f'Tourblatt {i}', not f, (f, t[:900]))
        # Ohne Auto nie von selbst, auch nicht bei gutem Wetter, früh und mit Schneeschuhen
        x = await J("""(()=>{LS.set('auto',false);const N=%s,f=[];const klar=JSON.parse(JSON.stringify(W));for(const o in W.o)W.o[o].h.cloud_cover=W.o[o].h.cloud_cover.map(()=>0),W.o[o].h.wind_gusts_10m=W.o[o].h.wind_gusts_10m.map(()=>5),W.o[o].h.snowfall=W.o[o].h.snowfall.map(()=>0),W.o[o].h.sunshine_duration=W.o[o].h.sunshine_duration.map(()=>3600);
          const auf=[];for(const au of [false,true])for(const fr of [false,true]){LS.set('auto',au);LS.set('fruehT',Object.fromEntries(TAGE.map(d=>[d,fr])));vm={};am={};const h=[];for(const d of TAGE.slice(1,6)){S.tag=d;h.push(verteile()[d],alternativen()[d]?.id,...[...(S.filter='passt',tourListe()).matchAll(/data-weg="(\\w+)"/g)].map(m=>m[1]),...[...fruehTipp(d).matchAll(/data-weg="(\\w+)"/g)].map(m=>m[1]));for(const i of N)if(planbar(weg(i),d))(au?auf:f).push('planbar '+i)}if(!au)f.push(...h.filter(i=>N.includes(i)))}
          S.filter='alle';LS.set('auto',false);LS.set('fruehT',{});W=klar;vm={};am={};S.tag='2026-12-29';return [f,[...new Set(auf)]]})()""" % NUR); pruef('Ohne Auto nie vorgeschlagen', not x[0], x[0]); pruef('Mit Auto bei klarem Wetter möglich', len(x[1]) == 4, x[1])
        x = await J("%s.map(i=>[anfahrt(weg(i),S.tag),(wegblatt(i),$('#blatt').innerText)])" % NUR); pruef('Ohne Auto: Strich beim Bus und Hinweis', all(q[0]['bus'] is None and q[0]['auto'] in (32, 90) and 'geht nur mit dem Auto' in q[1] for q in x), [q[0] for q in x])
        x = await J("(()=>{const b=L.b['CH-7114'];delete L.b['CH-7114'];const r=%s.map(i=>[lstufe(weg(i)),planbar(weg(i),S.tag)]);L.b['CH-7114']=b;const o=W.o.gug;delete W.o.gug;r.push([0,planbar(weg('chamuotsch'),S.tag)]);wegblatt('chamuotsch');W.o.gug=o;return r})()" % NUR[:3]); pruef('Alter Speicher ohne Julier: Stufe unbekannt statt Avers', all(q == [0, False] for q in x), x)
        x = await J("(()=>{const l=JSON.stringify(L),w=W.o.gug;delete L.b['CH-7114'];delete L.reg.ju;delete L.kern.ju;delete W.o.gug;const r=['chamuotsch','surgonda'].map(i=>{wegblatt(i);return $('#blatt').innerText});S.filter='drei';mal();S.filter='alle';mal();L=JSON.parse(l);W.o.gug=w;return r})()"); pruef('Blatt mit altem Speicher: kein aktuelles Bulletin', all('Kein aktuelles Lawinenbulletin' in q and 'undefined' not in q for q in x), [q[:500] for q in x])
        for i in ('chamuotsch','surgonda','piot'):
            await J(f"LS.set('auto',true);wegblatt('{i}')"); await g.evaluate("$('#blatt').style.maxHeight='none'"); await g.set_viewport_size({'width':390,'height':min(4000, await g.evaluate("$('#blatt').scrollHeight")+20)}); await g.wait_for_timeout(700); await g.screenshot(path=f'{OUT}/auto_{i}.png'); pruef(f'{i} nicht breiter als das Handy', await J("$('#blatt').scrollWidth<=innerWidth")); await g.set_viewport_size({'width':390,'height':844})
        print('     fehlende Teile im Paket 6:', await J("(()=>{const l=kacheln(),b=GEBIET.pop();const m=GEBIET,alt=new Set(kacheln());m.push(b);return l.filter(u=>!alt.has(u)).length})()"))
        pruef('keine Skriptfehler', not er, er); await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
