"""Ohne Netz: test_offline.py <chromium> <url> <bildordner>. Laedt einmal, kappt das Netz, laedt neu."""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        c = await b.new_context(viewport={'width':390,'height':844}, timezone_id='Europe/Zurich'); pg = await c.new_page(); er = []
        pg.on('pageerror', lambda e: er.append(str(e)))
        await pg.goto(URL+'?date=2026-12-29&time=09:00'); await pg.wait_for_function("localStorage['br.lawine']&&localStorage['br.wetter']", timeout=25000)
        await pg.evaluate('navigator.serviceWorker.ready.then(()=>1)'); await pg.wait_for_timeout(1500)
        await pg.click('[data-tab=ruhe]'); await pg.fill('#buch','Schnee.'); await pg.click('[data-klang=bach]')
        await c.set_offline(True); await pg.reload(); await pg.wait_for_timeout(1500)
        print('offline titel:', await pg.text_content('h1'), '| tagebuch:', await pg.input_value('#buch'))
        await pg.click('[data-tab=heute]'); print('plan:', await pg.text_content('.schild b'), '|', (await pg.locator('.rand:last-child p.klein').last.text_content())[-90:], '| Titelbild', await pg.evaluate("document.querySelector('.sz')?.dataset.bild||document.querySelector('.buehne').className"))
        await pg.click('[data-tag="2026-12-30"]'); assert await pg.locator('[data-alt]').count() == 1; await pg.click('[data-rangl]'); l = await pg.eval_on_selector_all('[data-rang] .schild b','x=>x.map(y=>y.textContent)'); print('alle Touren:', l); assert len(l) == 10
        await pg.click('button[data-tab=raus]'); await pg.click('[data-fi=drin]'); print('drin:', await pg.eval_on_selector_all('.schild b','x=>x.map(y=>y.textContent)'))
        await pg.evaluate("wegblatt(['bad','cap'].find(i=>i!=vorschlag(S.tag)))"); await pg.click('[data-pin]'); print('eingeplant:', await pg.text_content('.schild b'))
        await pg.evaluate("wegblatt('libi')"); print('tour offline:', (await pg.inner_text('#blatt .hinweis'))[:60].replace('\n',' '), '|', await pg.locator('#blatt .ablauf li').count(), 'Schritte |', await pg.text_content('#proft')); await pg.click('[data-zu]')
        await pg.click('[data-tab=live]'); await pg.wait_for_timeout(700); print('tafel:', (await pg.inner_text('#tafel'))[:130].replace('\n',' '))
        await pg.click('[data-auto="1"]'); await pg.click('[data-tab=heute]'); print('auto:', (await pg.inner_text('.ablauf'))[:160].replace('\n',' '))
        c2 = await b.new_context(viewport={'width':390,'height':844}); p2 = await c2.new_page(); p2.on('pageerror', lambda e: er.append('leer '+str(e)))
        await p2.route('**/*', lambda r: r.continue_() if r.request.url.startswith(URL) else r.abort()); 
        for t in ('heute','raus','essen','ruhe','live'):
            await p2.goto(f'{URL}?date=2026-12-30#{t}'); await p2.reload(); await p2.wait_for_timeout(400); print('ohne Daten', t, await p2.text_content('h1'))
        await p2.goto(URL+'?date=2027-01-05'); print('nach Reise:', await p2.text_content('h2')); print('Fehler:', er); await b.close()
asyncio.run(main())
