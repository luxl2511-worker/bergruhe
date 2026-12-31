"""Tagebuch, das sich selbst schreibt: test_spur.py <chromium> <url> <bildordner>
intervals.icu wird nachgestellt. Geprüft: falscher Schlüssel, Verbindung, Werte, Route, ohne Netz, Trennen, GPX, Kalender."""
import asyncio, base64, json, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]
KEY = 'test-schluessel'
WELL = [{'id': f'2026-12-{t}', 'sleepSecs': 24000 + t * 60, 'sleepScore': 78, 'hrv': 52, 'restingHR': 56, 'steps': 7000} for t in range(16, 27)] + \
       [{'id': '2026-12-28', 'sleepSecs': 29400, 'sleepScore': 88, 'hrv': 61, 'restingHR': 51, 'steps': 24310}, {'id': '2026-12-29', 'sleepSecs': None, 'restingHR': None, 'steps': 120}]
AKT = [{'id': 'i1', 'start_date_local': '2026-12-28T09:12:00', 'type': 'Hike', 'name': 'Avers', 'distance': 14870, 'total_elevation_gain': 482, 'moving_time': 16500, 'average_heartrate': 104},
       {'id': 'i2', 'start_date_local': '2026-12-28T18:05:00', 'type': 'Walk', 'name': '<img src=x onerror=alert(1)>', 'distance': 0, 'moving_time': 1500},
       {'id': 'i3', 'start_date_local': '2026-12-28T20:05:00', 'type': 'Fremd', 'name': '<img src=x onerror="window.boese=1">', 'moving_time': 600}]
WEG = [[46.55 + i * .0004, 9.30 - i * .0006] for i in range(300)]
GPX = '<?xml version="1.0"?><gpx><trk><trkseg>' + ''.join(f'<trkpt lat="{46.5+i*.001}" lon="9.5"><ele>{1500+i*5}</ele><time>2026-12-30T{8+i//60:02}:{i%60:02}:00Z</time></trkpt>' for i in range(90)) + '</trkseg></trk></gpx>'
fehl = []
def soll(name, ist, wert=True):
    ok = ist == wert if not callable(wert) else bool(wert(ist)); print('gut   ' if ok else 'FALSCH', name, '' if ok else repr(ist)[:300]); ok or fehl.append(name)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = await b.new_context(viewport={'width': 390, 'height': 844}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block', accept_downloads=True); pg = await c.new_page(); pg.set_default_timeout(30000)
        er, ruf, netz = [], [], {'an': True}; pg.on('pageerror', lambda e: er.append(str(e)[:300]))
        async def iv(r):
            q = r.request; kopf = {'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization'}
            if not netz['an']: return await r.abort()
            if q.method == 'OPTIONS': return await r.fulfill(status=200, headers=kopf)
            ruf.append(q.url); u = q.url.split('/api/v1/')[1]
            if q.headers.get('authorization') != 'Basic ' + base64.b64encode(('API_KEY:' + KEY).encode()).decode(): return await r.fulfill(status=401, headers=kopf, body='{}')
            if '/wellness' in u: d = WELL
            elif '/activities' in u: d = AKT
            elif u.startswith('activity/i1/map'): d = {'bounds': [], 'latlngs': WEG[:5] + [None] + WEG[5:]}
            elif u.startswith('activity/i1/streams'): d = [{'type': 'altitude', 'data': [1400 + i % 200 for i in range(900)]}, {'type': 'heartrate', 'data': [90 + i % 40 for i in range(900)]}]
            elif 'map' in u: return await r.fulfill(status=404, headers=kopf, body='{}')
            else: d = []
            await r.fulfill(status=200, headers=kopf, content_type='application/json', body=json.dumps(d))
        await c.route('https://intervals.icu/**', iv)
        await pg.goto(URL + '?date=2026-12-28&time=21:30&flach=1#ruhe'); await pg.wait_for_selector('#tagebuch')
        soll('ohne Schlüssel kein Aufruf', len(ruf), 0)
        await pg.click('[data-cirqa]'); await pg.fill('#ivkey', 'falsch'); await pg.click('[data-ivan]'); await pg.wait_for_function("/kennt diesen/.test($('#ivmsg').textContent)")
        soll('falscher Schlüssel bleibt nicht liegen', await pg.evaluate("LS.get('iv',null)"), None)
        await pg.fill('#ivkey', KEY); await pg.click('[data-ivan]'); await pg.wait_for_selector('#blatt .hinweis.ok'); t = await pg.inner_text('#blatt .hinweis'); soll('Bestätigung nennt Zahlen', t, lambda x: '12 Nächte und 3 Aktivitäten' in x)
        soll('Schlüssel nie in einer Adresse', any(KEY in u for u in ruf), False); await pg.screenshot(path=f'{OUT}/sp_verbunden.png'); await pg.click('[data-zu]'); await pg.wait_for_selector('#blatt', state='hidden')
        m = (await pg.inner_text('.mess')).replace('\n', ' '); soll('Werte des Tages', m, lambda x: all(w in x for w in ('14,9 km', '482 m', '24 310', '8 h 10', '51')))
        soll('Satz aus Messwerten', await pg.inner_text('#app'), lambda x: '5 Schläge langsamer als vor der Reise' in x); soll('fremder Name bleibt Text', await pg.evaluate('window.boese||0'), 0)
        await pg.locator('#tagebuch').scroll_into_view_if_needed(); await pg.screenshot(path=f'{OUT}/sp_tag.png', full_page=True)
        await pg.click('[data-gang=i1]'); await pg.wait_for_selector('#gangrest .karte polyline'); soll('Route, Höhe und Puls', await pg.locator('#gangrest .verlauf').count(), 2); await pg.wait_for_timeout(1500); await pg.screenshot(path=f'{OUT}/sp_route.png'); await pg.click('[data-zu]'); await pg.wait_for_selector('#blatt', state='hidden')
        await pg.click('[data-gang=i2]'); await pg.wait_for_function("/keine Route/.test($('#gangrest').textContent)"); print('gut    Aktivität ohne GPS'); await pg.click('[data-zu]'); await pg.wait_for_selector('#blatt', state='hidden')
        await pg.click('[data-tab=heute]'); soll('Heute zeigt Aufgezeichnetes', await pg.inner_text('#app'), lambda x: 'Aufgezeichnet' in x and '14,9 km' in x); await pg.screenshot(path=f'{OUT}/sp_heute.png', timeout=60000)
        netz['an'] = False; await pg.reload(); await pg.click('[data-tab=ruhe]'); await pg.wait_for_selector('.mess'); await pg.click('[data-gang=i1]'); await pg.wait_for_selector('#gangrest .karte polyline'); print('gut    ohne Netz: Tag und Route da'); await pg.click('[data-zu]'); await pg.wait_for_selector('#blatt', state='hidden')
        await pg.click('[data-tag="2026-12-29"]'); soll('Schritte allein reichen', await pg.inner_text('.mess'), lambda x: '120' in x and 'null' not in x); await pg.click('[data-tag="2026-12-31"]'); soll('Zukunft', await pg.inner_text('#app'), lambda x: 'Dieser Tag kommt noch' in x)
        await pg.click('.zeile[data-cirqa]'); await pg.set_input_files('#gpxein', files=[{'name': 'x.gpx', 'mimeType': 'application/gpx+xml', 'buffer': b'kein gpx'}]); await pg.wait_for_function("/keine Spur/.test($('#ivmsg').textContent)"); print('gut    kaputte Datei')
        await pg.set_input_files('#gpxein', files=[{'name': 'x.gpx', 'mimeType': 'application/gpx+xml', 'buffer': GPX.encode()}]); await pg.wait_for_selector('.mess'); soll('GPX liegt am richtigen Tag', [await pg.evaluate('S.tag'), (await pg.inner_text('.mess')).replace('\n', ' ')], lambda x: x[0] == '2026-12-30' and '9,9 km' in x[1] and '1 h 29' in x[1])
        await pg.click('.zeile[data-cirqa]'); await pg.click('[data-ivaus]'); soll('Trennen löscht Schlüssel und Daten', await pg.evaluate("[LS.get('iv',null),LS.get('ivd',null),Object.keys(localStorage).filter(k=>/^br.spur.i/.test(k)).length]"), [None, None, 0]); await pg.click('[data-zu]'); await pg.wait_for_selector('#blatt', state='hidden')
        await pg.evaluate("S.tag='2026-12-28';S.tab='heute';mal(1)")
        async with pg.expect_download() as dl: await pg.click('[data-kal]')
        roh = open(await (await dl.value).path(), 'rb').read(); x = roh.decode().replace('\r\n ', ''); n = await pg.evaluate("document.querySelectorAll('.ablauf .bus').length")
        soll('Kalender: Wecker je Bus', [x.count('BEGIN:VALARM'), x.count('TRIGGER:-PT15M')], [n, n]); z = await pg.inner_text('.ablauf li time >> nth=0'); u = f"{int(z[:2]) - 1:02}{z[3:]}00Z"; soll('Kalender: erste Zeit in UTC', 'DTSTART:20261228T' + u in x); soll('Kalender: Zeilen höchstens 75 Byte', max(len(l) for l in roh.split(b'\r\n')) <= 75)
        print('Seitenfehler', er); await b.close(); sys.exit(1 if fehl or er else 0)
asyncio.run(main())
