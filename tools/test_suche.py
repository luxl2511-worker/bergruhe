"""Suche im Tab Touren, Empfehlungen nur unter Heute: test_suche.py <chromium> <url> <bildordner>"""
import asyncio, json, pathlib, sys
from datetime import datetime
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []; P = pathlib.Path(__file__).parent/'proben'
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
IDS = "[...document.querySelectorAll('#tourl .touren .weg [data-weg]')].map(e=>e.dataset.weg)"
# Eingabe, muss dabei sein, darf nicht dabei sein, höchstens so viele
FAELLE = [('Juferhorn',['juferhorn'],[],1),('juferhorn',['juferhorn'],[],1),('JUFERHORN',['juferhorn'],[],1),('jufer horn',['juferhorn'],[],3),('praezer',['praezer'],[],3),('Präzer',['praezer'],[],3),('prazer',['praezer'],[],3),('hureli',['huereli'],[],4),('Hüreli',['huereli'],[],4),
  ('Juferhron',['juferhorn'],[],3),('Grosshron',['grosshorn'],[],3),('Wisberg',['wissberg'],[],4),('Surgnda',['surgonda'],[],2),('Tscheishhorn',['tscheisch'],[],2),('surpare',['surpare'],[],1),('Rheinwald',['rhein','mittaghorn'],['avers'],30),('Splügen',['rodel','tanatz'],['avers'],30),('spluegen',['rodel'],['avers'],30),
  ('Heinzenberg',['tguma'],['avers'],12),('Schneeschuhe',['panell','roggi'],['avers','libi'],99),('3000er',['piot','surgonda'],['grosshorn'],9),('Dreitausender',['piot'],['grosshorn'],9),('Gipfel Rheinwald',['mittaghorn'],['wissberg','rhein'],20),('Nufenen',['rhein'],[],20),('  piot ',['piot','piotue'],[],2),('Juferjoch',['piotue'],[],2)]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        async def seite(netz, wann='2026-12-28T10:00:00+01:00', dunkel=False):
            c = await b.new_context(viewport={'width':360,'height':740}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block', has_touch=True, color_scheme='dark' if dunkel else 'light'); g = await c.new_page(); g.er = []; g.on('pageerror', lambda e: g.er.append(str(e)[:300]))
            await g.clock.set_fixed_time(datetime.fromisoformat(wann)); await g.route(lambda u: not u.startswith(URL.split('?')[0].rstrip('/')), lambda r: r.abort())
            if netz:
                for u, n in (('**/aws.slf.ch/**','slf-regionen.json'), ('**/api.open-meteo.com/**','wetter.json')): await g.route(u, lambda r, q, t=(P/n).read_text(): r.fulfill(body=t, content_type='application/json', headers={'access-control-allow-origin':'*'}))
            await g.goto(URL+'?flach=1#raus'); await g.wait_for_selector('#suche')
            if netz: await g.wait_for_function('L&&W')
            await g.wait_for_timeout(500); return g
        async def lauf(netz):
            n = 'mit Netz' if netz else 'ohne Netz'; g = await seite(netz, dunkel=not netz)
            for q, da, weg, hoechst in FAELLE:
                await g.fill('#suche', q); w = await g.evaluate(IDS); pruef(f'{n}: «{q}» ({len(w)})', all(x in w for x in da) and not any(x in w for x in weg) and len(w) <= hoechst, w)
            for q in ('Zermatt','Matterhorn','Pizza','xyzxyz'):
                await g.fill('#suche', q); pruef(f'{n}: «{q}» findet nichts und sagt es', not await g.evaluate(IDS) and 'Keine Tour passt' in await g.inner_text('.fund'), await g.evaluate(IDS))
            await g.fill('#suche', '<b>"&'); pruef(n+': Sonderzeichen brechen nichts', await g.locator('.fund b').count() == 0 and await g.input_value('#suche') == '<b>"&')
            alle = await g.evaluate("WEGE.length"); await g.fill('#suche', 'ju'); pruef(n+': zwei Buchstaben zeigen nicht alles', 0 < len(await g.evaluate(IDS)) < alle/2, len(await g.evaluate(IDS)))
            # Jede Tour ist über ihren Namen zu finden, auch ohne Umlaute und mit Umschrift
            r = await g.evaluate("""(()=>{const f=[];for(const a of WEGE) for(const q of [a.name,a.name.toLowerCase(),a.name.replace(/ä/g,'ae').replace(/ö/g,'oe').replace(/ü/g,'ue'),a.name.normalize('NFD').replace(/[\\u0300-\\u036f]/g,'')]) if(!suche(q).has(a.id)) f.push(q);
              for(const a of WEGE) for(const w of worte(a.name).filter(w=>w.length>5)) for(let i=1;i<w.length;i++) if(!suche(w.slice(0,i)+w.slice(i+1)).size) f.push(w+' ohne '+i); return f})()""")
            pruef(n+': jeder Name geht, auch mit einem fehlenden Buchstaben', not r, r[:10])
            await g.click('[data-leer]'); pruef(n+': leeren mit einem Tipp', await g.input_value('#suche') == '' and await g.evaluate("document.activeElement.id") == 'suche' and await g.locator('[data-rang]').count() == 1 and not await g.is_visible('[data-leer]'))
            t = ''
            for z in 'Präzer':
                await g.keyboard.type(z); t += z; await g.evaluate('ruhig()'); ok = await g.evaluate("document.activeElement.id=='suche'&&$('#suche').value") == t; ok or pruef(f'{n}: Fokus bleibt bei {t}', False)
            pruef(n+': Tippen behält Fokus und Text, auch bei neuen Daten', await g.input_value('#suche') == t and 'praezer' in await g.evaluate(IDS))
            m = await g.evaluate("[$('.such button').offsetWidth>=44&&$('.such button').offsetHeight>=44&&$('#suche').offsetHeight>=44,parseFloat(getComputedStyle($('#suche')).fontSize)>=16,document.documentElement.scrollWidth<=360,$('#tourl').getBoundingClientRect().top]"); pruef(n+': Masse passen, Treffer im Bild', all(m[:3]) and m[3] < 480, m)
            await g.evaluate("document.activeElement.blur();scrollTo(0,0)"); await g.set_viewport_size({'width':360,'height':420}); await g.evaluate("S.q='';mal()"); await g.tap('#suche'); await g.wait_for_timeout(1200); await g.keyboard.type('Präzer'); await g.wait_for_timeout(200)
            m = await g.evaluate("[$('#tourl .weg b').getBoundingClientRect().bottom,innerHeight,$('.such').getBoundingClientRect().top,$('main>.tage').getBoundingClientRect().bottom]"); pruef(n+': Treffer über der Tastatur, Feld frei', m[0] <= m[1] and m[2] >= m[3], m); await g.screenshot(path=f'{OUT}/tastatur_{netz}.png'); await g.set_viewport_size({'width':360,'height':740})
            pruef(n+': Rega und 112 bleiben beim Suchen sichtbar', await g.locator('.nursuche a[href="tel:1414"]').is_visible() and await g.locator('.nursuche a[href="tel:112"]').is_visible())
            await g.screenshot(path=f'{OUT}/suche_{netz}.png'); await g.keyboard.press('Enter'); pruef(n+': Enter schliesst die Tastatur', await g.evaluate("document.activeElement.id") != 'suche')
            await g.evaluate("$('.filter [data-fi=drin]').click()"); pruef(n+': Filter ohne Treffer sagt es', 'Im Filter Schlechtes Wetter passt nichts' in await g.inner_text('.fund')); await g.click('[data-ueberall]'); pruef(n+': ein Tipp sucht überall', 'praezer' in await g.evaluate(IDS) and await g.evaluate("S.filter") == 'alle')
            f = await g.evaluate("""(()=>{const o=[];S.q='horn';for(const k in FI) for(const s in SORT) for(const ab of [false,true]){LS.set('sort',{k:s,ab});S.filter=k;mal();const w="""+IDS+""",z=w.map(i=>sortZahl(weg(i),s,S.tag)),v=z.filter(x=>x!=null),soll=WEGE.filter(a=>suche('horn').has(a.id)&&FILTER[k](a)).length;
              if(w.length!=soll||s!='eig'&&(!z.every((x,i)=>(i<v.length)==(x!=null))||!v.every((x,i)=>!i||(ab?v[i-1]>=x:v[i-1]<=x)))) o.push([k,s,ab,w.length,soll])}LS.set('sort',{k:'eig'});S.filter='alle';S.q='';mal();return o})()"""); pruef(n+': mit jedem Filter und jeder Sortierung', not f, f[:5])
            # Heute und Touren teilen sich die Liste
            r = await g.evaluate("""(()=>{const o=[];for(const d of TAGE){S.tag=d;S.tab='heute';mal();const ob=obenIds(d),zu=[...document.querySelectorAll('[data-top],[data-alt]:not(:has([data-am]))')].map(e=>e.dataset.top||e.dataset.alt).filter((x,i,l)=>l.indexOf(x)==i),H=$('[data-top]')?.closest('.rand');
              const st=['[data-top]','[data-alt]'].every(q=>{const e=document.querySelector(q);if(!e)return true;const a=weg(e.dataset.top||e.dataset.alt),t=e.innerText;return (a.art=='drin'||/Lawinenstufe/.test(t))&&t.includes(fakten(a)[0])&&(!anfahrt(a,d)||!!e.querySelector('.anf'))}), darum=(H?.innerText.match(/Darum:/g)||[]).length;
              S.tab='raus';S.ganz=1;const F={};for(const k in FI){S.filter=k;mal();const w=[...new Set("""+IDS+""")],soll=WEGE.filter(FILTER[k]).map(a=>a.id).filter(i=>!ob.includes(i));F[k]=k=='morgen'?!w.length&&!ob.some(i=>document.querySelector(`#tourl [data-weg="${i}"]`)):(k=='schnee'||w.length==soll.length)&&w.every(i=>soll.includes(i))&&soll.every(i=>w.includes(i))&&!document.querySelector('#app .empf,#app [data-alt],#app [data-top]')&&![...document.querySelectorAll('#tourl .touren')].some(e=>!e.children.length)}
              S.filter='alle';const such=ob.every(i=>{S.q=weg(i).name;mal();const e=document.querySelector(`#tourl [data-weg="${i}"]`);return e&&e.innerText.includes('Steht unter Heute')});S.q='';mal();o.push({d,ob,zu,st,darum,F,such})}S.tag=TAGE[2];mal();return o})()""")
            for x in r:
                soll = 0 if x['d'] == '2026-12-27' else 1 if x['d'] == '2027-01-02' else 2
                pruef(f"{n}: {x['d']} Heute zeigt {x['ob']}", len(x['ob']) == soll and set(x['ob']) == set(x['zu']) and x['st'] and (soll < 2 or x['darum'] >= 2), x); pruef(f"{n}: {x['d']} Touren zeigt genau die anderen, die Suche alle", all(x['F'].values()) and x['such'], x)
            await g.evaluate("S.tag=TAGE[2];S.tab='raus';S.ganz=1;mal(1)"); o = await g.evaluate('obenIds(S.tag)'); await g.screenshot(path=f'{OUT}/touren_{netz}.png')
            x = await g.evaluate("WEGE.find(a=>a.haupt&&planbar(a,S.tag)&&!obenIds(S.tag).includes(a.id)&&!Object.values(verteile()).includes(a.id)).id"); await g.evaluate("i=>{setz(S.tag,i);mal()}", x); w, o2 = await g.evaluate(IDS), await g.evaluate('obenIds(S.tag)')
            pruef(n+': andere Empfehlung, alte Tour wieder in der Liste', o2[0] == x and x not in w and o[0] in w+o2[1:] and all(i in w for i in o if i not in o2), (o, o2)); await g.evaluate("LS.set('pin',{});S.tag=TAGE[3];mal()"); o3 = await g.evaluate('obenIds(S.tag)'); w = await g.evaluate(IDS); pruef(n+': anderer Tag, andere Liste', all(i in w for i in o if i not in o3) and not any(i in w for i in o3), (o, o3))
            await g.click('.ohnesuche [data-tab=heute]'); pruef(n+': Zeile führt zu Heute', await g.locator('[data-top]').count() == 1); await g.click('[data-top] .schild'); pruef(n+': Top-Tour öffnet das Blatt', await g.evaluate("$('#blatt').open&&S.blatt==obenIds(S.tag)[0]")); await g.evaluate("$('#blatt').close()"); await g.wait_for_timeout(300)
            await g.click('[data-alt] .schild'); pruef(n+': Alternative öffnet das Blatt', await g.evaluate("$('#blatt').open&&S.blatt==obenIds(S.tag)[1]")); await g.evaluate("$('#blatt').close()"); await g.wait_for_timeout(300); await g.screenshot(path=f'{OUT}/heute_{netz}.png', full_page=True)
            await g.evaluate("S.q='piot';0"); await g.click('[data-rangl]'); pruef(n+': Weitere Touren öffnet die Liste ohne Suche', await g.input_value('#suche') == '' and await g.locator('[data-rang]').count() == 1); k = await g.evaluate("Object.keys(localStorage).sort()"); pruef(n+': kein neuer Speicher', not [x for x in k if 'such' in x or x == 'br.q'], k)
            pruef(n+': keine Skriptfehler', not g.er, g.er); await g.context.close()
        await asyncio.gather(lauf(1), lauf(0))
        g = await seite(1, '2026-12-28T19:00:00+01:00'); await g.evaluate("S.tab='heute';mal(1)"); await g.screenshot(path=f'{OUT}/heute_abend.png', full_page=True); await g.context.close()
        # Speicher aus der alten Fassung bleibt, wie er war
        g = await seite(1); alt = {'pin':{'2026-12-30':'libi'},'sort':{'k':'hm','ab':True},'auto':True,'fruehT':{'2026-12-31':True},'schuhe':True,'buch':{'2026-12-27':'Test'},'pass':{'sarn':True}}
        await g.evaluate("o=>{for(const k in o)LS.set(k,o[k])}", alt); await g.reload(); await g.wait_for_selector('#suche'); await g.fill('#suche','horn'); await g.click('[data-leer]'); neu = await g.evaluate("k=>Object.fromEntries(k.map(x=>[x,LS.get(x,null)]))", list(alt)); pruef('alter Speicher bleibt heil', neu == alt, json.dumps(neu)); await g.context.close()
        await b.close(); print('ALLES GRÜN' if not fehl else 'FEHL', fehl); sys.exit(bool(fehl))
asyncio.run(main())
