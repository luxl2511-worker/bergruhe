// Lädt Karten für unterwegs auf das Gerät und füllt fehlende Teile still nach.
import { WEGE } from './inhalt.js';
import { LS } from './kern.js';
import { R } from './wetter.js';
import { I } from './teile.js';
import { hat3d } from './karte3d.js';
import { EB } from './flach.js';

/* Kacheln rund um die Spuren in den Speicher legen, den auch sw.js liest */
const KSP = 'bergruhe-karten-1';
function kacheln() {
  const u = new Set(['karte/karte.js', 'karte/netz-1.json', 'karte/maplibre-gl.mjs', 'karte/maplibre-gl-worker.mjs', 'karte/maplibre-gl.css']),
    xy = (a, o, z) => {
      const n = 2 ** z,
        r = (a * Math.PI) / 180;
      return [Math.floor(((o + 180) / 360) * n), Math.floor(((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2) * n)];
    };
  for (let z = 10; z <= 13; z++) {
    const [a, b] = xy(46.84, 9.16, z),
      [c, d] = xy(46.38, 9.66, z);
    for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) u.add(`karte/schnee/${z}/${i}/${j}.jpg`);
  }
  for (const z of [10, 11]) {
    const [a, b] = xy(46.9, 9.05, z),
      [c, d] = xy(46.15, 10, z);
    for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) u.add(`karte/weit/${z}/${i}/${j}.jpg`);
  }
  Object.keys(FOTO).forEach(k => u.add(`karte/fotos/${k}.jpg`));
  WEGE.filter(a => hat3d(a.id)).forEach(a => u.add(`karte/vorschau/${a.id}.jpg`));
  const D = 'https://tiles.mapterhorn.com/',
    G = 'https://wmts.geo.admin.ch/1.0.0/';
  for (let z = 5; z <= 12; z++) {
    const [a, b] = xy(z < 12 ? 47.05 : 46.93, z < 12 ? 8.8 : 9.1, z),
      [c, d] = xy(z < 12 ? 46.05 : 46.32, z < 12 ? 10.2 : 9.84, z);
    for (let i = a; i <= c; i++) for (let j = b; j <= d; j++) u.add(`${D}${z}/${i}/${j}.webp`);
  }
  const lage = (e, k, x) => u.add(`${G}${e}/default/current/3857/${k}.${x}`);
  // Ganzes Gebiet, nicht nur Streifen um die Touren. Grenzen und Messung: daten/netz.md
  for (const [w, s, o, n] of GEBIET)
    for (let z = 10; z <= 15; z++) {
      const [a, b] = xy(n, w, z),
        [c, d] = xy(s, o, z);
      for (let i = a; i <= c; i++)
        for (let j = b; j <= d; j++) {
          const k = `${z}/${i}/${j}`;
          lage('ch.swisstopo.pixelkarte-farbe-winter', k, 'jpeg');
          if (z < 15) {
            lage(EB.hang, k, 'png');
            lage(EB.wild, k, 'png');
          }
          if (z == 13) u.add(`${D}${k}.webp`);
        }
    }
  WEGE.filter(a => a.gpx).forEach(a =>
    (TOUR[a.gpx]?.w || GPX[a.gpx]).forEach(([p, q]) => {
      for (const z of [13, 14, 15])
        for (const [e, f] of [
          [0, 0],
          [0.004, 0],
          [-0.004, 0],
          [0, 0.006],
          [0, -0.006],
        ]) {
          const k = `${z}/${xy(p + e, q + f, z).join('/')}`;
          lage('ch.swisstopo.pixelkarte-farbe-winter', k, 'jpeg');
        }
    }),
  );
  return [...u];
}
const GEBIET = [
    [9.38, 46.38, 9.67, 46.57],
    [9.15, 46.49, 9.42, 46.61],
    [9.14, 46.43, 9.25, 46.55],
    [9.34, 46.55, 9.53, 46.69],
    [9.42, 46.76, 9.57, 46.84],
    [9.51, 46.675, 9.61, 46.77],
    [9.53, 46.575, 9.62, 46.64],
    [9.29, 46.72, 9.38, 46.785],
    [9.3, 46.655, 9.41, 46.71],
    [9.34, 46.705, 9.41, 46.74],
    [9.76, 46.61, 9.82, 46.64],
    [9.725, 46.465, 9.785, 46.515],
  ],
  KARTENV = 7;
export const kartenDa = () => LS.get('karten', 0) && LS.get('kartenV', 1) >= KARTENV;
const ladText = () => {
  const t = LS.get('kartenP', 0);
  return laedt
    ? ['Laden anhalten', 'Lädt.']
    : kartenDa()
      ? ['Karten neu prüfen', 'Das ganze Gebiet ist gespeichert und geht ohne Netz.']
      : t
        ? ['Karten weiter laden', `${t} % sind da. Es geht dort weiter, wo du angehalten hast.`]
        : LS.get('karten', 0)
          ? [
              'Neues Kartenpaket laden',
              'Neu ist das ganze Gebiet mit allen Wegen und den Schneeschuhtouren. Bis zu 150 MB, was schon da ist, bleibt. Am besten im WLAN.',
            ]
          : [
              'Karten aufs Handy laden',
              'Ganzes Gebiet: Avers, Val Ferrera, Schams, Rheinwald, Dreibündenstein, San Bernardino. Rund 150 MB und sechs Minuten, am besten im WLAN.',
            ];
};
export const ladZeile = () =>
  `<button class="zeile" data-speichern>${I('laed')}<span><b class="ladt">${ladText()[0]}</b><small class="ladmsg" role="status">${ladText()[1]}</small></span>${I('rechts')}</button>`;
let laedt = 0,
  halten = 0;
export async function speichern() {
  if (!('caches' in window)) return;
  if (laedt) {
    halten = 1;
    return;
  }
  laedt = 1;
  halten = 0;
  const sag = (t, k) => {
    document.querySelectorAll('.ladmsg').forEach(e => (e.textContent = t));
    document.querySelectorAll('.ladt').forEach(e => (e.textContent = k || ladText()[0]));
  };
  sag('Prüfe, was schon da ist.');
  navigator.storage?.persist?.();
  let wach;
  try {
    wach = await navigator.wakeLock?.request('screen');
  } catch {}
  let weg = 0,
    by = 0,
    f = 0,
    n = 1,
    voll = 0,
    sperr = 0,
    slot = 0;
  const takt = async () => {
    slot = Math.max(slot + 65, Date.now());
    await new Promise(r => setTimeout(r, slot - Date.now()));
  }; // geo.admin.ch erlaubt 1200 Anfragen je Minute, hier sind es höchstens 920
  try {
    const c = await caches.open(KSP),
      da = new Set((await c.keys()).map(r => r.url)),
      alle = kacheln(),
      l = alle.filter(u => /\/(berg\.js|maplibre[^/]*)$/.test(u) || !da.has(new URL(u, location.href).href));
    n = alle.length;
    f = n - l.length;
    const stand = () => sag(`${Math.floor((f / n) * 100)} % geladen, ${R(by / 1e6)} MB neu. Lass die App offen.`);
    stand();
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        while (l.length && !halten && !voll && !sperr) {
          const u = l.pop(),
            g = u.includes('geo.admin.ch');
          try {
            if (g) await takt();
            let r = await fetch(u, { signal: AbortSignal.timeout(25000) });
            if (r.status == 429) {
              slot = Date.now() + 30000;
              await takt();
              r = await fetch(u);
            }
            if (r.status == 403 && g) sperr = 1;
            if (r.ok) {
              const k = r.clone();
              by += (await r.arrayBuffer()).byteLength;
              try {
                await c.put(u, k);
                f++;
              } catch {
                voll = 1;
                weg++;
              }
            } else if (r.status == 404 && !g) f++;
            else weg++;
          } catch {
            weg++;
          }
          if ((f + weg) % 12 == 0) stand();
          if (weg > 60 && !navigator.onLine) halten = 1;
        }
      }),
    );
    weg += l.length;
  } catch {
    weg = weg || 1;
  }
  wach?.release?.();
  laedt = 0;
  if (!weg) {
    LS.set('karten', Date.now());
    LS.set('kartenV', KARTENV);
    LS.set('kartenP', 0);
    sag('Fertig. Das ganze Gebiet geht jetzt auch ohne Netz.');
  } else {
    LS.set('kartenP', Math.floor((f / n) * 100));
    sag(
      voll
        ? 'Der Speicher des Handys reicht nicht. Mach Platz und tipp noch einmal.'
        : sperr
          ? 'Der Kartendienst macht gerade Pause. Versuch es in einer Stunde noch einmal.'
          : halten
            ? `Angehalten bei ${Math.floor((f / n) * 100)} %. Tipp noch einmal, dann geht es weiter.`
            : `${weg} von ${n} Teilen fehlen. Tipp noch einmal, dann lädt der Rest.`,
      'Karten weiter laden',
    );
  }
}

// Paket 5 und 6 fehlen nur neue Vorschaubilder und die Kacheln am Julier, zusammen rund 160 Teile. Fehlt mehr, hat das Handy aufgeräumt, dann fragt der Knopf
export async function nachladen() {
  if (!LS.get('karten', 0) || ![5, 6].includes(LS.get('kartenV', 1)) || !navigator.onLine || laedt || !('caches' in window)) return;
  const da = new Set((await (await caches.open(KSP)).keys()).map(r => r.url));
  if (kacheln().filter(u => !da.has(new URL(u, location.href).href)).length <= 200) await speichern();
}
