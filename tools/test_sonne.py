"""Schattenkarte gegen die vorberechneten Sonnenzeiten: test_sonne.py <chromium> <url> <bildordner> [tour ... alle]"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; TOUREN = sys.argv[4:] or ["faller","dreib","libi","avers","alle"]
VERGLEICH = """id=>{const w=TOUR[TOUR[id]?id:weg(id).gpx],P=w.w,s=[0];for(let i=1;i<P.length;i++)s.push(s[i-1]+Math.hypot((P[i][0]-P[i-1][0])*111.2,(P[i][1]-P[i-1][1])*76.5));const L=s.at(-1),K=w.p.at(-1)[0],i=document.querySelector('.sonne input');let gut=0,n=0;
 for(let t=500;t<=960;t+=60){i.value=t;i.oninput();for(const q of w.p){const x=q[0]/K*L;let j=1;while(j<s.length-1&&s[j]<x)j++;const f=(x-s[j-1])/(s[j]-s[j-1]||1),a=P[j-1][0]+(P[j][0]-P[j-1][0])*f,b=P[j-1][1]+(P[j][1]-P[j-1][1])*f;n++;gut+=(!!inSonne(q,t))==bergSonne(a,b)}}return Math.round(gut/n*1000)/10}"""
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        c = await b.new_context(viewport={'width':390,'height':844}, reduced_motion='reduce', service_workers='block', timezone_id='Europe/Zurich'); pg = await c.new_page(); er = []; pg.set_default_timeout(20000)
        pg.on('pageerror', lambda e: er.append(str(e)[:300])); await pg.goto(URL+'?date=2026-12-29&time=08:00#raus')
        for i in [t for t in TOUREN if t != "alle"]:
            await pg.evaluate("i=>berg('tour:'+i)", i); await pg.wait_for_function("i=>!!window.bergKarte&&document.querySelector('#berg h2')?.textContent==weg(i).name", arg=i)
            await pg.click('[data-sonne]'); await pg.wait_for_selector('.sonne:not([hidden])'); print(i, await pg.evaluate(VERGLEICH, i), '% gleich'); await pg.click('[data-bergzu]'); await pg.wait_for_function('!window.bergKarte')
        if 'alle' in TOUREN:
            await pg.evaluate("berg('alle')"); await pg.wait_for_function("!!window.bergKarte&&document.querySelector('#berg h2')?.textContent=='Alle Touren'"); await pg.click('[data-sonne]'); await pg.wait_for_selector('.sonne:not([hidden])')
            await pg.evaluate("(()=>{const i=document.querySelector('.sonne input');i.value=570;i.oninput()})()"); await pg.wait_for_timeout(2500); await pg.screenshot(path=f'{OUT}/sonne_alle.png'); print('alle', await pg.text_content('.stand')); await pg.click('[data-sonne]'); print('aus', await pg.is_hidden('.sonne'), await pg.evaluate("bergKarte.getLayoutProperty('schatten','visibility')"), 'Fehler', er)
        print('Fehler', er)
        await b.close()
asyncio.run(main())
