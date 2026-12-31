"""Alle Touren an allen Tagen: test_touren.py <chromium> <url> <bildordner>"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]
PRUEF = """()=>{const out=[],min=z=>+z.slice(0,2)*60+ +z.slice(3);
 for(const au of [false,true]) for(const sp of [false,true]){ LS.set('auto',au);LS.set('fruehT',Object.fromEntries(TAGE.map(d=>[d,!sp])));
  for(const d of TAGE.slice(1,6)) for(const a of WEGE.filter(a=>PLAN[a.id])){ const x=document.createElement('div'); x.innerHTML=ablauf(a.id,d); x.querySelectorAll('.res').forEach(e=>e.remove()); const t=[...x.querySelectorAll('time')].map(e=>e.textContent), k=[d,a.id,au?'auto':'bus',sp?'spaet':'frueh'].join(' ');
   if(/Kein Bus|undefined|NaN/.test(x.innerHTML)) out.push(k+' TEXT '+x.innerText.slice(0,200)); if(t.some(z=>!/^\\d\\d:\\d\\d$/.test(z))||t.some((z,i)=>i&&min(z)<min(t[i-1]))) out.push(k+' ZEIT '+t.join(' '));
   x.querySelectorAll('li').forEach((l,i,L)=>{const m=l.textContent.match(/an (\\d\\d:\\d\\d)/); if(m&&L[i+1]&&min(L[i+1].querySelector('time').textContent)<min(m[1])) out.push(k+' ANKUNFT '+m[1]+' vor '+L[i+1].textContent)});
   if(!au) for(const h of [420,480,540,600,660]){ const v={so:0,z:uhr(h)},p=plan(a.id,d,v),e=p.S; if(p.ok&&(e.some((s,i)=>i&&s.z<e[i-1].z)||e.some(s=>!s.z))) out.push(k+' SPAETER '+uhr(h)+' '+e.map(s=>s.z)) } } }
 LS.set('auto',false);LS.set('fruehT',{});
 // Ohne eigene Wahl startet nichts vor dem Frühstück, und alles endet vor der Dämmerung oder im Bus
 LS.set('spaet',false); for(const d of TAGE.slice(1,6)) for(const a of WEGE.filter(a=>PLAN[a.id]&&planbar(a,d))){ const p=plan(a.id,d); if(!p.ok||start(a.id,d)<'08:45') out.push(d+' '+a.id+' FRÜHSTÜCK '+start(a.id,d)); const e=p.S.filter(x=>x.z&&!x.bus).at(-1); if(p.S.length>2&&p.S.at(-1).bus&&e?.z>'16:30') out.push(d+' '+a.id+' DUNKEL '+e.z) } localStorage.removeItem('br.spaet'); for(const [x,y] of [['2026-12-29','2026-12-30'],['2026-12-29','2026-12-29']]){ LS.set('pin',{}); LS.set('fruehT',{}); setz(x,'dreib'); LS.set('fruehT',{[x]:'tour'}); x==y?setz(x,'bergalga'):setz(y,'dreib'); if(start(vorschlag(x),x)<'08:45') out.push('FRÜH HÄNGT '+x) } LS.set('pin',{}); LS.set('fruehT',{}); LS.set('zuletzt',{}); localStorage.removeItem('br.zuletzt'); return out}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage']); c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); pg = await c.new_page(); er = []; pg.set_default_timeout(8000)
        pg.on('pageerror', lambda e: er.append(str(e)[:300]))
        await pg.goto(URL+'?date=2026-12-26&time=18:00&flach=1#raus')
        await pg.wait_for_function("LS.get('lawine',null)?.reg&&LS.get('wetter',null)?.o.mat", timeout=30000)
        f = await pg.evaluate(PRUEF); print('Abläufe mit Fehler:', len(f)); print('\n'.join(f[:30]))
        print('Lawinen', await pg.evaluate("JSON.stringify(L.reg)"))
        print('Vorschlag', await pg.evaluate("(()=>{const t=performance.now();vm={};const r=verteile();return JSON.stringify(r)+' '+Math.round(performance.now()-t)+' ms'})()"))
        print('Feiertag', await pg.evaluate("ablauf('libi','2027-01-01').replace(/<[^>]+>/g,' ').replace(/ +/g,' ')"))
        for d, z in (('2026-12-28','19:00'),('2026-12-29','07:00')):
            q = await c.new_page(); q.on('pageerror', lambda e: er.append(str(e)[:300])); await q.goto(f'{URL}?date={d}&time={z}'); await q.wait_for_timeout(1500); await q.screenshot(path=f'{OUT}/heute_{d[-2:]}.png', full_page=True); await q.close()
        for i, n in (('libi','28'),('avers','29'),('rhein','30'),('flue','29'),('panell','31')):
            await pg.evaluate(f"S.tag=TAGE.find(d=>d.endsWith('-{n}'));$('#blatt').open&&$('#blatt').close();wegblatt('{i}')"); await pg.wait_for_timeout(1300)
            await pg.evaluate("$('#blatt').style.maxHeight='none';$('#blatt').style.position='absolute'"); h = await pg.evaluate("$('#blatt').scrollHeight")
            await pg.set_viewport_size({'width':390,'height':min(h,3200)}); await pg.wait_for_timeout(900); await pg.screenshot(path=f'{OUT}/tour_{i}.png'); await pg.set_viewport_size({'width':390,'height':844}); await pg.evaluate("$('#blatt').removeAttribute('style')")
        for i in ('obergada','macsur','cap','bles'):
            await pg.evaluate(f"$('#blatt').close();wegblatt('{i}')")
            for e in ('hang','wild'):
                if await pg.get_attribute(f'[data-lage={e}]','aria-pressed') == 'false': await pg.click(f'[data-lage={e}]')
            try: await pg.wait_for_function("[...document.querySelectorAll('.karte img')].every(i=>i.complete)", timeout=8000)
            except Exception: print(i, 'Kacheln laden noch')
            print('Kacheln', i, await pg.evaluate("(()=>{const x=[...document.querySelectorAll('.karte img')],k=x.filter(i=>!i.naturalWidth);return x.length+', kaputt '+k.length+' '+(k[0]?.src||'')})()"))
            await pg.locator('.karte').screenshot(path=f'{OUT}/karte_{i}.png')
        await pg.evaluate("$('#blatt').close();wegblatt('panell')")
        await pg.click('[data-lage=wild]'); await pg.wait_for_timeout(500); print('Ebene', await pg.evaluate("$('#lage').children.length"))
        await pg.fill('#profz','720'); print('Profil', await pg.text_content('#proft'))
        async with pg.expect_download() as dl: await pg.click('[data-gpx]')
        x = open(await (await dl.value).path()).read(); print('GPX', (await dl.value).suggested_filename, x.count('<trkpt'), x[:60].replace('\n',' '))
        await pg.click('[data-zu]')
        for t in ('morgen','schnee'):
            await pg.click(f'[data-fi={t}]'); await pg.wait_for_timeout(300); await pg.screenshot(path=f'{OUT}/raus_{t}.png', full_page=True)
        print('Breite', await pg.evaluate("document.documentElement.scrollWidth-innerWidth"), 'Fehler', er); await b.close(); return f or er
f = asyncio.run(main()); sys.exit(bool(f))
