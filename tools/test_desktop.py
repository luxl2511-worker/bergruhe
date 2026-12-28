"""Desktop: Breiten, Überlappung, Zeilenlänge, Maus, Tastatur und 3D-Karte: test_desktop.py <chromium> <url> <bildordner> [2d|3d]"""
import asyncio, sys
from playwright.async_api import async_playwright
CH, URL, OUT = sys.argv[1:4]; TEIL = sys.argv[4:] or ['2d','3d']; fehl = []; Q = '?date=2026-12-29&time=11:20'
def pruef(n, ok, info=''): print('ok  ' if ok else 'FEHLER', n, '' if ok else info, flush=True); ok or fehl.append(n)
# Text ausserhalb des Fensters oder unter der Leiste, zu lange Zeilen, waagrechte Scroller
SEHEN = """()=>{const R=document.querySelector('#blatt[open]')||document.querySelector('main'),V=document.documentElement.clientWidth,ru=document.querySelector('#blatt[open]')?0:document.querySelector('#tabs').getBoundingClientRect().right,r={quer:document.documentElement.scrollWidth-V,raus:[],lang:[],scroll:[]};
 for(const e of R.querySelectorAll('*')){const s=getComputedStyle(e);if(s.display=='none'||s.visibility=='hidden'||e.closest('.nur,svg'))continue;const b=e.getBoundingClientRect();if(!b.width||!b.height)continue;
  if((b.left<ru-1||b.right>V+1)&&!e.closest('.karte'))r.raus.push(e.className||e.tagName);if(/auto|scroll/.test(s.overflowX)&&e.scrollWidth>e.clientWidth+1)r.scroll.push(e.className||e.tagName);
  if(e.matches('p,small,li:not(.ablauf li),.ablauf li>div')&&e.textContent.length>90){const c=document.createRange();c.selectNodeContents(e);const z=c.getClientRects().length;if(b.width/parseFloat(s.fontSize)>44&&z)r.lang.push(Math.round(b.width/parseFloat(s.fontSize))+' '+e.textContent.slice(0,40))}}
 const T=[...R.querySelectorAll('h1,h2,h3,b,small,p,time,button')].filter(e=>!e.children.length&&e.textContent.trim()&&!e.closest('.nur,.buehne,.wann,.tage,.poster,svg')&&getComputedStyle(e).visibility!='hidden').map(e=>[e,e.getBoundingClientRect()]).filter(x=>x[1].width&&x[1].height);r.ueber=[];
 for(let i=0;i<T.length;i++)for(let j=i+1;j<Math.min(T.length,i+60);j++){const a=T[i][1],b=T[j][1],x=Math.min(a.right,b.right)-Math.max(a.left,b.left),y=Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top);if(x>3&&y>4)r.ueber.push(T[i][0].textContent.slice(0,30)+' / '+T[j][0].textContent.slice(0,30))}
 r.scroll=r.scroll.filter(c=>c!='bild');return r}"""
async def seite(p, teil):
    b = await p.chromium.launch(executable_path=CH, args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-dev-shm-usage'])
    c = await b.new_context(viewport={'width':1280,'height':800}, locale='de-CH', timezone_id='Europe/Zurich', service_workers='block', reduced_motion='reduce'); g = await c.new_page(); er = []; g.on('pageerror', lambda e: er.append(str(e)[:200])); J = g.evaluate
    await g.goto(URL+Q+'#heute'); await g.wait_for_function('L&&W', timeout=25000); warte = g.wait_for_timeout
    await teil(g, g.evaluate, g.wait_for_timeout)
    pruef('keine Skriptfehler', not er, er); await b.close()
async def flach(g, J, warte):
    for w, h in ((1280,800),(1440,900),(1920,1080)):
        await g.set_viewport_size({'width':w,'height':h})
        for t in ('heute','raus','essen','ruhe','live','suche','piotue','libi','essb'):
            await J("t=>{$('#blatt').open&&$('#blatt').close();S.q=t=='suche'?'piot':'';S.tab={suche:'raus',piotue:'raus',libi:'raus',essb:'essen'}[t]||t;mal(1);if(TOUR[t])wegblatt(t);if(t=='essb')essblatt('post')}", t); await warte(250)
            x = await J(SEHEN); pruef(f'{w} {t}: nichts quer, nichts ausserhalb, keine Überlappung, Zeilen lesbar', x['quer'] <= 0 and not x['raus'] and not x['scroll'] and not x['ueber'] and not x['lang'], x)
            if t == 'heute':
                await warte(600); y = await J("(()=>{const h=$('.buehne'),g=$('.gipfel'),r=h.getBoundingClientRect(),w=$('.wann').getBoundingClientRect(),l=Szene.lageB(h.clientWidth,h.clientHeight),[,v]=g.dataset.g.split(',').map(Number);return {soll:(l.oben+v*l.hb)*r.height,ist:g.getBoundingClientRect().bottom-r.top,hoch:r.height,unten:w.bottom,rand:$('main>.rand').getBoundingClientRect().left-r.right}})()")
                pruef(f'{w}: Gipfelschild sitzt auf dem Gipfel, Bühne füllt die Höhe, Inhalt daneben', abs(y['soll']-y['ist']) < 3 and abs(y['hoch']-h) < 2 and y['unten'] <= h and y['rand'] >= 0, y)
        await J("$('#blatt').open&&$('#blatt').close()")
    await g.set_viewport_size({'width':1280,'height':800}); await J("S.q='';S.tab='heute';mal(1)")
    # Tastatur
    await J("document.activeElement.blur()"); await g.focus('#tabs [data-tab=heute]'); await g.keyboard.press('Tab'); await g.keyboard.press('Enter'); await warte(150)
    x = await J("[S.tab,document.activeElement.dataset.tab,getComputedStyle(document.activeElement).outlineStyle,parseFloat(getComputedStyle(document.activeElement).outlineWidth)]"); pruef('Tab und Enter wechseln den Bereich, der Fokus bleibt sichtbar auf dem Knopf', x == ['raus','raus','solid',3], x)
    await g.focus('.tage button:nth-child(4)'); await g.keyboard.press('Enter'); await warte(100); x = await J("[S.tag,document.activeElement.dataset.tag]"); pruef('Tag mit Enter gewählt, Fokus bleibt', x[0] == x[1] == '2026-12-30', x)
    aus = []
    for _ in range(45):
        await g.keyboard.press('Tab'); y = await J("(()=>{const e=document.activeElement,s=getComputedStyle(e),r=e.getBoundingClientRect();return [e.outerHTML.slice(0,60),e==document.body||s.outlineStyle=='solid'&&parseFloat(s.outlineWidth)>=3||e.type=='range',r.top>=-1&&r.bottom<=innerHeight+1||r.height>innerHeight]})()"); (y[1] and y[2]) or aus.append(y)
    pruef('45 Schritte mit Tab: Fokus immer sichtbar', not aus, aus[:3])
    await g.focus('.weg button'); await g.keyboard.press('Enter'); await warte(200); auf = await J("$('#blatt').open"); await g.keyboard.press('Escape'); await warte(300); x = await J("[$('#blatt').open,document.activeElement.matches('.weg button')]"); pruef('Enter öffnet das Blatt, Escape schliesst es, Fokus zurück', auf and x == [False, True], [auf, x])
    await g.click('#suche'); await g.keyboard.type('piot'); await g.keyboard.press('Enter'); await warte(100); x = await J("[document.activeElement.id,document.querySelectorAll('[data-treffer] .weg').length]"); pruef('Suche: zwei Treffer, Feld behält den Fokus', x == ['suche', 2], x)
    # Maus
    await J("S.q='';mal(1);S.tab='raus'"); z = g.locator('.zeile[data-tiere]').first; await z.scroll_into_view_if_needed(); v = await z.evaluate("e=>getComputedStyle(e).backgroundColor"); await z.hover(); await warte(250); n = await z.evaluate("e=>getComputedStyle(e).backgroundColor"); pruef('Hover tönt die Zeile', v != n, [v, n])
    await J("wegblatt('libi')"); await g.mouse.click(230, 400); await warte(350); pruef('Klick daneben schliesst das Blatt', not await J("$('#blatt').open"))
async def karte(g, J, warte):
    # 3D-Karte
    await J("berg('tour:libi')"); await g.wait_for_function("window.bergKarte?.isStyleLoaded()&&bergKarte.areTilesLoaded()&&document.querySelector('.leiste article')", timeout=60000); await warte(1500)
    for w, h in ((1920,1080),(1440,900),(1280,800)):
        await g.set_viewport_size({'width':w,'height':h}); await g.wait_for_function('([w,h])=>innerWidth==w&&Math.abs(document.querySelector("#berg .unten").getBoundingClientRect().bottom-h)<2&&bergKarte.getContainer().clientWidth==w', arg=[w,h], timeout=20000); await warte(900)
        x = await J("(()=>{const q=s=>document.querySelector('#berg '+s).getBoundingClientRect(),o=q('.oben'),u=q('.unten'),e=q('.ebenen'),l=document.querySelector('#berg .leiste'),A=[...l.children].map(a=>a.getBoundingClientRect());return {oben:o.bottom<=u.top+1,neben:e.left>=u.right-1&&e.right<=innerWidth,hoch:u.bottom<=innerHeight+1,quer:l.scrollWidth-l.clientWidth,ueber:A.some((a,i)=>i&&a.top<A[i-1].bottom-1),n:A.length,frei:innerWidth-u.right}})()")
        pruef(f'{w} Karte: Spalte links, Knöpfe rechts, nichts überlappt', x['oben'] and x['neben'] and x['hoch'] and x['quer'] <= 0 and not x['ueber'] and x['n'] > 1 and x['frei'] > 700, x); await g.screenshot(path=f'{OUT}/desk_karte_{w}.png', timeout=60000)
    LAGE = "(()=>{const c=bergKarte.getCenter();return [bergKarte.getZoom(),c.lng,c.lat]})()"
    x = await J("(()=>{const W=TOUR.libi.w.map(p=>bergKarte.project([p[1],p[0]]));return [Math.min(...W.map(p=>p.x)),Math.max(...W.map(p=>p.x)),innerWidth]})()"); pruef('Spur liegt im freien Teil rechts der Spalte', x[0] > 408 and x[1] < x[2], x)
    a = await J(LAGE); await g.mouse.move(1000, 600); await g.mouse.wheel(0, -400); await warte(1500); n = await J(LAGE); pruef('Mausrad zoomt', n[0] > a[0]+.2, [a, n])
    await g.mouse.down(); await g.mouse.move(850, 520, steps=4); await g.mouse.up(); await warte(1200); m = await J(LAGE); pruef('Ziehen verschiebt', abs(m[1]-n[1])+abs(m[2]-n[2]) > .001, [n, m])
    await J("document.querySelector('#berg .leiste>article:nth-child(2)').focus()"); await g.keyboard.press('Enter'); await warte(1500); k = await J(LAGE); x = await J("document.querySelector('#berg .leiste>article:nth-child(2)').classList.contains('an')"); pruef('Enter auf einer Karte wählt den Halt und fliegt hin', x and k != m, [x, m, k])
    await g.click('.maplibregl-ctrl-zoom-in'); await warte(900); pruef('Plus zoomt', (await J(LAGE))[0] > k[0]+.3)
    await g.focus('.maplibregl-canvas'); r = await J(LAGE); await g.keyboard.press('ArrowRight'); await warte(900); pruef('Pfeiltaste verschiebt die Karte', (await J(LAGE))[1] != r[1])
    await g.keyboard.press('Escape'); await warte(300); pruef('Escape schliesst die Karte', not await J("document.querySelector('#berg').open"))
async def main():
    async with async_playwright() as p:
        if '2d' in TEIL: await seite(p, flach)
        if '3d' in TEIL: await seite(p, karte)
asyncio.run(main()); print('FEHLER' if fehl else 'ALLES GRÜN', fehl); sys.exit(bool(fehl))
