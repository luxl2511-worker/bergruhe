"""Altes Kartenpaket (Version 5 oder 6) wird still ergänzt: test_nachladen.py <chromium> <url> <bildordner>"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; fehl = []
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
# Paket nachstellen: alle Adressen liegen als kleine Datei im Speicher, ohne die n zuletzt genannten
PAKET = """async n=>{ await caches.delete(KSP); const c=await caches.open(KSP), l=kacheln(), neu=l.filter(u=>/vorschau\\/(piot|chamuotsch|surgonda)\\.jpg/.test(u)), rest=l.filter(u=>!neu.includes(u)), weg=[...neu,...rest.filter(u=>/^karte|^\\.\\/karte/.test(u)&&/vorschau/.test(u)).slice(0,Math.max(0,n-neu.length))], fehlt=new Set(weg.length>=n?weg:[...weg,...rest.slice(-(n-weg.length))]);
 for(let i=0;i<l.length;i+=200) await Promise.all(l.slice(i,i+200).filter(u=>!fehlt.has(u)).map(u=>c.put(u,new Response('x')))); LS.set('karten',1); LS.set('kartenV',5); return [l.length,fehlt.size,neu.length] }"""
FEHLT = "(async()=>{const d=new Set((await (await caches.open(KSP)).keys()).map(r=>r.url));return kacheln().filter(u=>!d.has(new URL(u,location.href).href)).length})()"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--disable-dev-shm-usage'])
        c = await b.new_context(viewport={'width':390,'height':844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:300]))
        await c.route(lambda u: not u.startswith('http://127.0.0.1'), lambda r: r.fulfill(body='x', headers={'access-control-allow-origin':'*'}) if any(x in r.request.url for x in ('tile','wmts','geo.admin','.pbf','.png','.jpeg')) else r.abort())
        await g.goto(URL+'?flach=1#raus'); await g.wait_for_function("typeof nachladen=='function'")
        x = await g.evaluate(PAKET, 5); print('     ', x); pruef('Ausgangslage: Version 5, wenige fehlen, auch neue Bilder', x[1] == 5 and x[2] == 3 and await g.evaluate(FEHLT) == 5, x)
        t = await g.evaluate("[ladText(),kartenDa()]"); print('     ', t); pruef('Text gibt das alte Paket nicht als vollständig aus', not t[1] and 'Neues Kartenpaket' in t[0][0], t)
        await c.set_offline(True); await g.evaluate("nachladen()"); pruef('ohne Netz passiert nichts', await g.evaluate("LS.get('kartenV',1)") == 5); await c.set_offline(False)
        await g.evaluate("nachladen()"); v = await g.evaluate("LS.get('kartenV',1)"); f = await g.evaluate(FEHLT); pruef('mit Netz ist das Paket danach vollständig, Version 7', v == 7 and f == 0 and await g.evaluate("!!kartenDa()"), (v, f))
        n = await g.evaluate("(async()=>(await (await (await caches.open(KSP)).match('karte/vorschau/piot.jpg'))?.blob())?.size)()"); pruef('das neue Bild ist echt geladen', (n or 0) > 10000, n)
        x = await g.evaluate(PAKET, 260); await g.evaluate("nachladen()"); pruef('fehlt viel, lädt nichts von selbst', await g.evaluate("LS.get('kartenV',1)") == 5 and await g.evaluate(FEHLT) == 260, x)
        x = await g.evaluate(PAKET, 120); await g.evaluate("LS.set('kartenV',6)"); await g.evaluate("nachladen()"); pruef('Paket 6 holt den Julier still nach', await g.evaluate("LS.get('kartenV',1)") == 7 and await g.evaluate(FEHLT) == 0, x)
        x = await g.evaluate(PAKET, 5); await g.reload(); await g.wait_for_function("typeof LS=='object'&&LS.get('kartenV',1)==7", timeout=40000); pruef('nach dem Start läuft es von selbst', True)
        pruef('keine Skriptfehler', not er, er); await b.close(); print('ALLES GRÜN' if not fehl else 'FEHL', fehl); sys.exit(bool(fehl))
asyncio.run(main())
