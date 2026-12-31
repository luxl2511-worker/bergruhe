"""Ausrüstung je Tour: test_geraet.py <chromium> <url> <bildordner> [390|320|3d], ohne Angabe alles"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; NUR = sys.argv[4:] or ['390', '320', '3d']
PRUEF = """()=>{const f=[];for(const a of WEGE){ if(!a.ger?.length||a.ger.some(k=>!GER[k])) {f.push(a.id+' ohne Angabe');continue}
  const s=a.ger.includes('schuhe'); if(s!=!!LEIHE[a.leih]) f.push(a.id+' Verleih');
  if(a.mit) for(const [k,w] of [['schuhe','Schneeschuhe'],['spikes','Spikes'],['lvs','LVS']]) if(a.ger.includes(k)!=a.mit.some(m=>m.includes(w))) f.push(a.id+' passt nicht zu Mitnehmen: '+k);
  if(!!a.wt!=(s&&a.g=='gipfel')&&!(a.wt&&a.frei&&s)) f.push(a.id+' Gipfel ohne Schneeschuhe'); if(/^WT/.test(a.wt||'')&&!a.ger.includes('lvs')) f.push(a.id+' WT ohne Lawinenset');
  wegblatt(a.id); const t=$('#blatt .ger')?.innerText||''; if(t.includes('Schneeschuhe nötig')!=s) f.push(a.id+' Blatt'); if(s!=$('#blatt').innerText.includes('Schneeschuhe holen')) f.push(a.id+' Blatt Verleih'); $('#blatt').close(); }
 return f}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); er = []; bad = 0
        for teil in NUR:
            w = 320 if teil == '320' else 390; dunkel = w == 320
            c = await b.new_context(viewport={'width':w,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block', color_scheme='dark' if dunkel else 'light'); pg = await c.new_page(); pg.set_default_timeout(15000)
            pg.on('pageerror', lambda e: er.append(str(e)[:300])); await pg.goto(URL+'?date=2026-12-26&time=10:00'+('' if teil == '3d' else '&flach=1')+'#raus'); await pg.wait_for_function("localStorage['br.lawine']&&localStorage['br.wetter']", timeout=30000); await pg.wait_for_timeout(800)
            if teil == '3d':
                await pg.evaluate("berg('alle')"); await pg.wait_for_selector('#berg .leiste article', timeout=40000); k = await pg.evaluate("(()=>{const M=[...document.querySelectorAll('#berg button.mk.ha')];return [M.length,M.filter(e=>{e.click();const t=document.querySelector('#berg .leiste').innerText;return !t.includes('Du brauchst')}).map(e=>e.textContent)]})()"); print('3D-Karten ohne Angabe:', k[1], 'von', k[0]); k = len(k[1]) + (k[0] < 50); bad += k; await pg.wait_for_timeout(2500); await pg.screenshot(path=f'{OUT}/ger_3d.png')
                await c.close(); continue
            f = await pg.evaluate(PRUEF); print(w, 'Fehler in den Daten:', f); bad += len(f)
            for k, bed in (('schnee',"a.ger.includes('schuhe')"),('ohne',"!a.ger.includes('schuhe')&&a.art!='drin'")):
                await pg.click(f'[data-fi={k}]'); ist = await pg.eval_on_selector_all('article.weg .schild','x=>x.map(e=>e.dataset.weg).sort()'); soll = await pg.evaluate(f"WEGE.filter(a=>({bed})&&!obenIds(S.tag).includes(a.id)).map(a=>a.id).sort()"); print(k, len(ist), 'gleich' if ist==soll else ('FALSCH',ist,soll)); bad += ist!=soll
                await pg.evaluate("document.querySelector('[data-fi]').scrollIntoView()"); await pg.wait_for_timeout(700); await pg.screenshot(path=f'{OUT}/ger_{k}_{w}.png')
            await pg.click('[data-fi=morgen]'); print('Marken Sonnenaufgang', await pg.locator('.licht .ger').count())
            await pg.click('[data-geraet]'); n = await pg.locator('#blatt .gz').count(); print('Übersicht', n, 'Touren, quer', await pg.evaluate("[document.documentElement.scrollWidth-innerWidth,$('#blatt').scrollWidth-$('#blatt').clientWidth]"))
            await pg.evaluate("$('#blatt').style.maxHeight='none'"); h = await pg.evaluate("$('#blatt').scrollHeight"); await pg.set_viewport_size({'width':w,'height':h+20}); await pg.screenshot(path=f'{OUT}/ger_blatt_{w}.png'); await pg.set_viewport_size({'width':w,'height':844}); await pg.evaluate("$('#blatt').removeAttribute('style')")
            await pg.click('#blatt .gz >> nth=0'); await pg.wait_for_timeout(500); print('Tour aus Übersicht:', await pg.text_content('#blatt h1'), '|', (await pg.inner_text('#blatt .ger')).replace('\n',', ')); await pg.screenshot(path=f'{OUT}/ger_tour_{w}.png')
            await pg.evaluate("$('#blatt').close();setz('2026-12-28','panell');S.tag='2026-12-28';S.tab='heute';mal(1)"); print('Heute:', (await pg.inner_text('#app .ger')).replace('\n',', ')); await pg.evaluate("document.querySelector('.poster').scrollIntoView()"); await pg.wait_for_timeout(700); await pg.screenshot(path=f'{OUT}/ger_heute_{w}.png')
            await c.close()
        print('Fehler', er); await b.close(); sys.exit(1 if bad or er else 0)
asyncio.run(main())
