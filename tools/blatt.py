import asyncio,sys
from playwright.async_api import async_playwright
CH,URL,OUT=sys.argv[1:4]; ids=sys.argv[4:]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(executable_path=CH,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c=await b.new_context(viewport={'width':390,'height':844},timezone_id='Europe/Zurich',service_workers='block');g=await c.new_page();g.on('pageerror',lambda e:print('FEHLER',e))
        for x in ids:
            i,_,q=x.partition('@'); d,_,js=q.partition('@'); await g.goto(f'{URL}?date={d or "2026-12-29"}&time=08:00#{i if i in ("heute","raus","live") else "raus"}',wait_until='domcontentloaded'); await g.wait_for_function('L&&W',timeout=30000); await g.wait_for_timeout(500)
            if js: await g.evaluate(js)
            if i not in ('heute','raus','live'):
                await g.evaluate(f"wegblatt('{i}')"); await g.evaluate("$('#blatt').style.maxHeight='none'"); h=await g.evaluate("$('#blatt').scrollHeight"); await g.set_viewport_size({'width':390,'height':h+20}); await g.wait_for_timeout(900); await g.screenshot(path=f'{OUT}/b_{i}.png'); await g.set_viewport_size({'width':390,'height':844}); print(i,h, (await g.inner_text('#blatt .ablauf') if await g.locator('#blatt .ablauf').count() else '').replace('\n',' '))
            else: await g.wait_for_timeout(900); await g.screenshot(path=f'{OUT}/b_{i}.png',full_page=True)
        await b.close()
asyncio.run(main())
