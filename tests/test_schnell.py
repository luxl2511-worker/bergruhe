"""Schnelles Tippen: test_schnell.py <chromium> <url> <bildordner>
Schliesst ein Blatt und tippt im selben Augenblick weiter, bevor der Verlauf des Browsers geantwortet hat. Der letzte Tipp muss gelten."""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL = sys.argv[1:3]; fehl = []
def pruef(n, ok, info=''): print(('gut    ' if ok else 'FEHLER ')+n, '' if ok else info, flush=True); ok or fehl.append(n)
ZU = {'Escape': "document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape',bubbles:true}));document.querySelector('#blatt').dispatchEvent(new Event('cancel',{cancelable:true}))",
      'Dialog zu': "document.querySelector('#blatt').close()", 'Knopf': "document.querySelector('#blatt [data-zu]').click()", 'Browser': 'history.back()', 'App': 'zuAlles()'}
DANN = {'Tab Essen': ("document.querySelector('nav [data-tab=essen]').click()", ['essen', []]), 'andere Tour': ("wegblatt('piot')", ['raus', ['tour:piot']]),
        'Tab, dann Tour': ("document.querySelector('nav [data-tab=essen]').click();wegblatt('piot')", ['essen', ['tour:piot']]), 'Ausrüstung, dann zu, dann Tab': ("geraet();zuAlles();document.querySelector('nav [data-tab=live]').click()", ['live', []])}
STAND = "()=>({tab:S.tab,st:Ort.st.map(v=>v.art+(v.id?':'+v.id:'')),n:Ort.n,h:history.state?.n,ht:history.state?.tab,offen:!!document.querySelector('#blatt').open,name:document.querySelector('#blatt h1')?.textContent,gewaehlt:document.querySelector('#app').dataset.tab,reist})"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox'])
        for zu, js in ZU.items():
            for dann, (js2, soll) in DANN.items():
                c = await b.new_context(viewport={'width':390,'height':844}, service_workers='block', reduced_motion='reduce'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:200])); await g.route(lambda u: not u.startswith(URL), lambda r: r.abort())
                await g.goto(URL+'#heute'); await g.wait_for_function("!!Ort&&!!history.state?.st"); await g.evaluate("document.querySelector('nav [data-tab=raus]').click()"); await g.wait_for_timeout(100); await g.evaluate("wegblatt('bles')"); await g.wait_for_timeout(300)
                
                # Auf history.back() antwortet der Browser erst nach dem laufenden Skript. Ein Finger ist frühestens 50 ms später da
                if zu == 'Browser': await g.evaluate('()=>new Promise(f=>{'+js+';setTimeout(()=>{'+js2+';f()},50)})')
                else: await g.evaluate('()=>{'+js+';'+js2+'}')
                await g.wait_for_timeout(1200); z = await g.evaluate(STAND); n = f'{zu}, sofort {dann}'
                pruef(n, [z['tab'], z['st']] == soll and z['offen'] == bool(soll[1]) and z['gewaehlt'] == soll[0] and z['h'] == z['n'] and z['ht'] == soll[0] and not z['reist'] and not er, (z, er))
                if soll[1]: # Zurück führt danach in denselben Tab ohne Blatt
                    await g.go_back(); await g.wait_for_timeout(500); z = await g.evaluate(STAND); pruef(n+', dann Zurück', [z['tab'], z['st'], z['offen']] == [soll[0], [], False] and z['h'] == z['n'], z)
                await c.close()
        await b.close()
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', len(fehl)); sys.exit(bool(fehl))
