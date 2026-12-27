"""Browsertest: test.py <chromium> <url> <bildordner> [offline]"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        sem = asyncio.Semaphore(3)
        async def shot(name, q, tab='heute', full=True, act=None, dark=False, w=390):
            async with sem:
                c = await b.new_context(viewport={'width':w,'height':844}, device_scale_factor=1, locale='de-CH', timezone_id='Europe/Zurich', color_scheme='dark' if dark else 'light', service_workers='block')
                pg = await c.new_page(); er = []
                pg.on('pageerror', lambda e: er.append(str(e)[:300])); pg.on('console', lambda m: er.append(m.text[:200]) if m.type == 'error' else None)
                await pg.goto(f'{URL}?{q}#{tab}')
                try: await pg.wait_for_function("localStorage['br.lawine']&&localStorage['br.wetter']", timeout=25000)
                except Exception: er.append('Live-Daten fehlen')
                await pg.wait_for_timeout(900)
                info = await pg.evaluate("({ov:document.documentElement.scrollWidth-innerWidth,h1:document.querySelector('h1')?.textContent,plan:document.querySelector('.schild b')?.textContent,bus:[...document.querySelectorAll('.ablauf li')].map(x=>x.innerText.replace(/\\n/g,' ')).slice(0,9)})")
                if act: await act(pg)
                await pg.wait_for_timeout(500)
                if full:
                    await pg.evaluate("(async()=>{for(let y=0;y<document.body.scrollHeight;y+=600){scrollTo(0,y);await new Promise(r=>setTimeout(r,120))}scrollTo(0,0)})()"); await pg.wait_for_timeout(1200)
                await pg.screenshot(path=f'{OUT}/{name}.png', full_page=full); print(name, info, er); await c.close()
        async def blatt(pg): await pg.click('.schild')
        async def atem(pg): await pg.click('[data-atemmin="3"]'); await pg.click('[data-atem="3"]'); await pg.wait_for_timeout(9500)
        J = [shot('vorher','date=2026-12-25&time=13:00'), shot('raus','date=2026-12-28','raus'), shot('essen','date=2026-12-28','essen'), shot('ruhe','date=2026-12-30','ruhe'), shot('live','date=2026-12-29&time=10:25','live'),
             shot('blatt','date=2026-12-28&time=10:25',full=False,act=blatt), shot('atem','date=2026-12-28',tab='ruhe',full=False,act=atem), shot('nacht','date=2026-12-28&time=21:00',full=False,dark=True), shot('klein','date=2027-01-01&time=12:00',w=320)]
        J += [shot(f'tag{d[-2:]}', f'date={d}&time=10:20') for d in ('2026-12-27','2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01','2027-01-02')]
        await asyncio.gather(*J); await b.close()
asyncio.run(main())
