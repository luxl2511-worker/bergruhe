// Gebaut von tools/build.py aus src/karte/, hier nichts ändern
import * as M from './maplibre-gl.mjs';
// Gemeinsamer Zustand der 3D-Karte und Rechnen entlang einer Spur.

const G = 'https://wmts.geo.admin.ch/1.0.0/',
  D = document.getElementById('berg'),
  q = s => D.querySelector(s);
const FARBE = { gipfel: '#d1461f', tag: '#c4165f', schnee: '#7a2fb0', halb: '#0b6b73', morgen: '#c4165f', idee: '#8a6100' };
window.spurFarbe = g => FARBE[g] || FARBE.tag; // für die Tests
const km = (a, b) => Math.hypot((a[0] - b[0]) * 111.2, (a[1] - b[1]) * 111.2 * Math.cos((a[0] * Math.PI) / 180));
const ll = p => [p[1], p[0]],
  dez = (x, n = 1) => x.toFixed(n).replace('.', ',');
// Alles, was mehrere Teile der Karte ändern
const Z = {
  m: null,
  tour: null,
  spur: null,
  len: null,
  marken: [],
  flug: null,
  halte: [],
  leise: 0,
  ich: null,
  wache: null,
  gewaehlt: null,
  passt: null,
  nochmal: 0,
  punkte: null,
  kopf: null,
  hier: 0,
  folgt: 0,
  ort0: null,
  popup: null,
};

const spurVon = id => {
  const g = weg(id)?.gpx;
  return g && (TOUR[g]?.w || GPX[g]);
};
function strecke(w) {
  const s = [0];
  for (let i = 1; i < w.length; i++) s.push(s[i - 1] + km(w[i - 1], w[i]));
  return s;
}
function ort(w, s, x) {
  x = Math.max(0, Math.min(s.at(-1), x));
  let i = 1;
  while (i < s.length - 1 && s[i] < x) i++;
  const f = (x - s[i - 1]) / (s[i] - s[i - 1] || 1);
  return [w[i - 1][0] + (w[i][0] - w[i - 1][0]) * f, w[i - 1][1] + (w[i][1] - w[i - 1][1]) * f];
}
function hoehe(id, x) {
  const p = TOUR[id]?.p;
  if (!p) return null;
  const f = (x / Z.len.at(-1)) * p.at(-1)[0];
  let i = 1;
  while (i < p.length - 1 && p[i][0] < f) i++;
  const a = p[i - 1],
    b = p[i],
    t = Math.min(1, Math.max(0, (f - a[0]) / (b[0] - a[0] || 1)));
  return Math.round(a[1] + (b[1] - a[1]) * t);
}
function halteVon(id) {
  const w = spurVon(id),
    s = w && strecke(w),
    p = TOUR[id]?.p;
  let ab = 0;
  return (HALTE[id] || []).map(k => {
    const o = ORTE[k];
    let x = null,
      pos = o.p;
    if (pos == 'hoch') {
      const h = p.reduce((a, b) => (b[1] > a[1] ? b : a));
      x = (h[0] / p.at(-1)[0]) * s.at(-1);
      pos = ort(w, s, x);
    } else if (w) {
      let best = 9;
      w.forEach((v, i) => {
        const d = km(v, pos);
        if (s[i] >= ab - 0.05 && d < best - 0.03) {
          best = d;
          x = s[i];
        }
      });
    }
    if (x != null) ab = x;
    return { k, ...o, pos, x };
  });
}

// Quellen, Farben und Schichten der Karte.

// Fehlt ohne Netz eine Geländekachel, wird sie aus der nächstgröberen hochgerechnet. Eine Lücke lässt MapLibre sonst nach dem nächsten Sprung alles leer zeichnen.
const DEM = (z, x, y, signal) =>
  fetch(`https://tiles.mapterhorn.com/${z}/${x}/${y}.webp`, { signal }).then(r => {
    if (!r.ok) throw Error('Gelände ' + r.status);
    return r.arrayBuffer();
  });
M.addProtocol('gelaende', async ({ url }, ab) => {
  const [z, x, y] = url.split('://')[1].split('/').map(Number);
  try {
    return { data: await DEM(z, x, y, ab.signal) };
  } catch (e) {
    if (ab.signal.aborted) throw e;
    for (let k = 1; k <= 5 && z - k >= 5; k++) {
      let roh;
      try {
        roh = await DEM(z - k, x >> k, y >> k, ab.signal);
      } catch {
        continue;
      }
      const b = await createImageBitmap(new Blob([roh]), { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }),
        N = b.width,
        c = document.createElement('canvas');
      c.width = c.height = N;
      const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(b, 0, 0);
      const s = g.getImageData(0, 0, N, N).data,
        I = g.createImageData(N, N),
        d = I.data,
        T = N / 2 ** k,
        ox = (x & ((1 << k) - 1)) * T,
        oy = (y & ((1 << k) - 1)) * T,
        h = (i, j) => {
          const q = (Math.min(N - 1, Math.max(0, j)) * N + Math.min(N - 1, Math.max(0, i))) * 4;
          return s[q] * 256 + s[q + 1] + s[q + 2] / 256;
        };
      for (let j = 0, q = 0; j < N; j++)
        for (let i = 0; i < N; i++, q += 4) {
          const u = ox + (i + 0.5) / 2 ** k - 0.5,
            v = oy + (j + 0.5) / 2 ** k - 0.5,
            a = Math.floor(u),
            o = Math.floor(v),
            f = u - a,
            w = v - o,
            H = (h(a, o) * (1 - f) + h(a + 1, o) * f) * (1 - w) + (h(a, o + 1) * (1 - f) + h(a + 1, o + 1) * f) * w;
          d[q] = H >> 8;
          d[q + 1] = H & 255;
          d[q + 2] = (H % 1) * 256;
          d[q + 3] = 255;
        }
      g.putImageData(I, 0, 0);
      return { data: await (await new Promise(r => c.toBlob(r, 'image/png'))).arrayBuffer() };
    }
    throw e;
  }
});
const SC = document.createElement('canvas');
SC.width = SC.height = 2;
const HIMMEL = {
  'sky-color': '#6fa6c9',
  'horizon-color': '#e9f1f4',
  'fog-color': '#e3ecef',
  'sky-horizon-blend': 0.7,
  'horizon-fog-blend': 0.7,
  'fog-ground-blend': 0.75,
};
// Wegenetz: durchgezogen heisst signalisiert im Winter, gestrichelt heisst Sommerweg oder Route ohne Signalisation
const leerFC = () => ({ type: 'FeatureCollection', features: [] });
const NETZ = {
  s: ['#6a4a2c', 'Sommerweg'],
  r: ['#7a2fb0', 'Schneeschuhroute ohne Signalisation'],
  w: ['#0a7a4b', 'Winterwanderweg'],
  t: ['#7a2fb0', 'Schneeschuhtrail'],
};
const breit = (a, b) => ['interpolate', ['linear'], ['zoom'], 10, a, 15, b],
  NL = ['netz-rand', 'netz-s', 'netz-r', 'netz-w', 'netz-t'];
const netzLagen = () => [
  {
    id: 'netz-rand',
    type: 'line',
    source: 'netz',
    layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#fff', 'line-opacity': ['match', ['get', 'a'], 's', 0.8, 1], 'line-width': breit(1.6, 8) },
  },
  ...['s', 'r', 'w', 't'].map(a => ({
    id: 'netz-' + a,
    type: 'line',
    source: 'netz',
    filter: ['==', ['get', 'a'], a],
    ...(a == 's' ? { minzoom: 11 } : {}),
    layout: { visibility: 'none', 'line-join': 'round', ...(a == 'w' || a == 't' ? { 'line-cap': 'round' } : {}) },
    paint: {
      'line-color': NETZ[a][0],
      'line-width': a == 's' ? breit(0.8, 3.4) : a == 'r' ? breit(1.2, 4) : breit(1.8, 5),
      ...(a == 's' ? { 'line-dasharray': [3, 1.6] } : a == 'r' ? { 'line-dasharray': [1, 1.4] } : {}),
    },
  })),
  {
    id: 'wahl',
    type: 'line',
    source: 'wahl',
    layout: { 'line-join': 'round', 'line-cap': 'round' },
    paint: { 'line-color': '#1f6fd0', 'line-width': breit(4, 9), 'line-opacity': 0.55 },
  },
];
const stil = () => ({
  version: 8,
  sources: {
    dem: {
      type: 'raster-dem',
      tiles: ['gelaende://{z}/{x}/{y}'],
      encoding: 'terrarium',
      tileSize: 512,
      maxzoom: 13,
      attribution: 'Gelände © Mapterhorn, swisstopo',
    },
    dem2: { type: 'raster-dem', tiles: ['gelaende://{z}/{x}/{y}'], encoding: 'terrarium', tileSize: 512, maxzoom: 13 },
    schnee: {
      type: 'raster',
      tiles: [new URL('schnee/{z}/{x}/{y}.jpg', import.meta.url).href.replace(/%7B/g, '{').replace(/%7D/g, '}')],
      tileSize: 256,
      minzoom: 10,
      maxzoom: 13,
      bounds: [9.16, 46.38, 9.66, 46.84],
      attribution: 'Schnee vom 16.12.2026: Copernicus Sentinel-2',
    },
    weit: {
      type: 'raster',
      tiles: [new URL('weit/{z}/{x}/{y}.jpg', import.meta.url).href.replace(/%7B/g, '{').replace(/%7D/g, '}')],
      tileSize: 256,
      minzoom: 10,
      maxzoom: 11,
      bounds: [9.05, 46.15, 10.0, 46.9],
    },
    luft: {
      type: 'raster',
      tiles: [G + 'ch.swisstopo.swissimage/default/current/3857/{z}/{x}/{y}.jpeg'],
      tileSize: 256,
      maxzoom: 17,
      attribution: 'Luftbild © swisstopo',
    },
    karte: {
      type: 'raster',
      tiles: [G + 'ch.swisstopo.pixelkarte-farbe-winter/default/current/3857/{z}/{x}/{y}.jpeg'],
      tileSize: 256,
      maxzoom: 15,
      attribution: 'Karte © swisstopo',
    },
    hang: {
      type: 'raster',
      tiles: [G + 'ch.swisstopo.hangneigung-ueber_30/default/current/3857/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 14,
      attribution: 'Hänge © swisstopo',
    },
    wild: {
      type: 'raster',
      tiles: [G + 'ch.bafu.wrz-wildruhezonen_portal/default/current/3857/{z}/{x}/{y}.png'],
      tileSize: 256,
      maxzoom: 14,
      attribution: 'Wildruhe © BAFU',
    },
    schatten: {
      type: 'canvas',
      canvas: SC,
      animate: false,
      coordinates: [
        [9.4, 46.6],
        [9.5, 46.6],
        [9.5, 46.5],
        [9.4, 46.5],
      ],
    },
    netz: { type: 'geojson', data: leerFC(), tolerance: 0.6, attribution: 'Wege: swisstopo, ASTRA' },
    wahl: { type: 'geojson', data: leerFC() },
    wege: { type: 'geojson', data: leerFC() },
  },
  layers: [
    { id: 'grund', type: 'background', paint: { 'background-color': '#e6edee' } },
    { id: 'weit', type: 'raster', source: 'weit', paint: { 'raster-fade-duration': 0 } },
    { id: 'schnee', type: 'raster', source: 'schnee', paint: { 'raster-fade-duration': 150, 'raster-brightness-min': 0.1, 'raster-contrast': 0.1 } },
    {
      id: 'nah',
      type: 'raster',
      source: 'luft',
      minzoom: 13,
      paint: {
        'raster-saturation': -1,
        'raster-brightness-min': 0.5,
        'raster-contrast': 0.45,
        'raster-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 0.24, 15.2, 0.45],
      },
    },
    {
      id: 'relief',
      type: 'hillshade',
      source: 'dem2',
      paint: {
        'hillshade-exaggeration': 0.2,
        'hillshade-illumination-direction': 165,
        'hillshade-shadow-color': '#2c4a66',
        'hillshade-highlight-color': '#ffffff',
        'hillshade-accent-color': '#5b7890',
      },
    },
    { id: 'karte', type: 'raster', source: 'karte', layout: { visibility: 'none' } },
    { id: 'luft', type: 'raster', source: 'luft', layout: { visibility: 'none' } },
    { id: 'hang', type: 'raster', source: 'hang', layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.6 } },
    { id: 'wild', type: 'raster', source: 'wild', layout: { visibility: 'none' }, paint: { 'raster-opacity': 0.6 } },
    {
      id: 'schatten',
      type: 'raster',
      source: 'schatten',
      layout: { visibility: 'none' },
      paint: { 'raster-opacity': 0.62, 'raster-fade-duration': 0 },
    },
    ...netzLagen(),
    {
      id: 'rand',
      type: 'line',
      source: 'wege',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': '#fff', 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 4, 15, 9] },
    },
    {
      id: 'spur',
      type: 'line',
      source: 'wege',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: { 'line-color': ['get', 'f'], 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 2.4, 15, 5.5] },
    },
  ],
  terrain: { source: 'dem', exaggeration: 1.15 },
  sky: HIMMEL,
});

// Bewegt die Kamera und passt eine Spur ins Bild.

const ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches;
const flieg = o => (ruhig ? Z.m.jumpTo(o) : Z.m.flyTo({ duration: 1800, essential: true, ...o }));
const rand = () =>
  desktop()
    ? { top: 80, bottom: 40, left: 408 + 44, right: 60 }
    : { top: 150, bottom: Math.min(q('.unten').offsetHeight + 16, Z.m.getContainer().clientHeight * 0.55), left: 44, right: 44 };
// Kamera so setzen, dass alle Punkte im freien Teil zwischen Knöpfen und Karten liegen. Gemessen wird am geneigten Bild.

function alles(pts, sofort, b = Z.tour ? (KAM[Z.tour]?.b ?? 0) : 0, pitch = Z.tour ? 58 : 48) {
  Z.passt = () => rechne(pts, b, pitch, true);
  Z.nochmal = 2;
  rechne(pts, b, pitch, sofort);
}
// Eigene Projektion mit den Geländehöhen, denn m.project rechnet bis zum nächsten Bild mit der alten Höhe
function rechne(pts, bearing, pitch, sofort) {
  const K = Z.m.getContainer(),
    R = rand(),
    W = K.clientWidth,
    H = K.clientHeight,
    w = W - R.left - R.right,
    h = Math.max(90, H - R.top - R.bottom),
    G = Math.PI / 180,
    F = 1.5 * H,
    b = bearing * G,
    n = pitch * G,
    A = pts.length > 90 ? pts.filter((_, i) => i % Math.ceil(pts.length / 60) == 0) : pts;
  const q = (la, lo) => Z.m.queryTerrainElevation([lo, la]) ?? 0,
    mitte = v => (Math.min(...v) + Math.max(...v)) / 2,
    my = 111320,
    zmax = pts.length < 4 ? 12.9 : 13.6,
    zoom = D => Math.log2((F * 40075016 * Math.cos(la * G)) / (512 * D));
  let la = mitte(A.map(p => p[0])),
    lo = mitte(A.map(p => p[1])),
    D = 20000;
  const mx = my * Math.cos(la * G),
    hh = A.map(p => q(...p)),
    D0 = (F * 40075016 * Math.cos(la * G)) / 512,
    dmin = D0 / 2 ** zmax,
    dmax = D0 / 2 ** 9;
  for (let k = 0; k < 30; k++) {
    const g = q(la, lo),
      s = A.map((p, i) => {
        const e = (p[1] - lo) * mx,
          o = (p[0] - la) * my,
          f = e * Math.sin(b) + o * Math.cos(b),
          z = hh[i] - g,
          t = Math.max(D * 0.05, D + f * Math.sin(n) - z * Math.cos(n));
        return [(F * (e * Math.cos(b) - o * Math.sin(b))) / t, (-F * (f * Math.cos(n) + z * Math.sin(n))) / t];
      }),
      x = s.map(v => v[0]),
      y = s.map(v => v[1]);
    const r = (((mitte(x) - (R.left + w / 2 - W / 2)) * D) / F) * 0.6,
      v = ((-(mitte(y) - (R.top + h / 2 - H / 2)) * D) / F / Math.cos(n)) * 0.5;
    lo += (r * Math.cos(b) + v * Math.sin(b)) / mx;
    la += (v * Math.cos(b) - r * Math.sin(b)) / my;
    D = Math.max(dmin, Math.min(dmax, D * Math.max((Math.max(...x) - Math.min(...x) + 1) / w, (Math.max(...y) - Math.min(...y) + 1) / h) ** 0.6));
  }
  // Liegt die Route hinter einem Berg, dann steiler von oben schauen
  const g = q(la, lo),
    ce = lo * mx - Math.sin(b) * Math.sin(n) * D,
    co = la * my - Math.cos(b) * Math.sin(n) * D,
    kh = g + Math.cos(n) * D;
  const zu =
    A.filter((p, i) => {
      const h = hh[i] + 25;
      for (let k = 1; k < 40; k++) {
        const f = k / 40;
        if (q(p[0] + (co / my - p[0]) * f, p[1] + (ce / mx - p[1]) * f) > h + (kh - h) * f + 15) return true;
      }
      return false;
    }).length / A.length;
  if (pitch > 28 && zu > 0.03) return rechne(pts, bearing, pitch - 10, sofort);
  const z = { center: [lo, la], zoom: zoom(D), bearing, pitch, padding: { top: 0, bottom: 0, left: 0, right: 0 } };
  if (sofort || ruhig) Z.m.jumpTo(z);
  else flieg(z);
}
// Blickrichtung je Tour: talaufwärts oder zum schönsten Berg
const KAM = {
  pradasch: { b: 310 },
  dreib: { b: 20 },
  sanb: { b: 10 },
  rappa: { b: 330 },
  faller: { b: 25 },
  suretta: { b: 150 },
  avers: { b: 125 },
  obergada: { b: 60 },
  rhein: { b: 250 },
  libi: { b: 300 },
  tanatzfrueh: { b: 195 },
  schams: { b: 5 },
  panell: { b: 30 },
  flue: { b: 110 },
  bles: { b: 170 },
  cap: { b: 150 },
  macsur: { b: 200 },
  bergalga: { b: 165 },
  juf: { b: 125 },
  puertjuppa: { b: 125 },
  wald: { b: 190 },
  schlitten: { b: 150 },
  ausser: { b: 20 },
};
function hin(p) {
  Z.passt = null;
  flieg({ center: ll(p), zoom: 14.1, pitch: 60, bearing: Z.m.getBearing(), padding: { top: 60, bottom: rand().bottom, left: links(), right: 0 } });
}

// Die Karten am unteren Rand mit Tour, Halt oder Gasthaus.

const bildVon = o =>
  o.f && FOTO[o.f]
    ? `<figure><img src="karte/fotos/${o.f}.jpg" alt="${esc(FOTO[o.f].t)}" loading="lazy" onerror="this.parentNode.remove()"><figcaption>${esc(FOTO[o.f].t)}. Foto: <a href="${esc(FOTO[o.f].q)}" target="_blank" rel="noopener">${esc(FOTO[o.f].a)}, ${esc(FOTO[o.f].l)}</a></figcaption></figure>`
    : o.b
      ? `<figure><img src="${esc(o.b)}" alt="${esc(o.n || o.name)}" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.remove()"><figcaption>Bild: ${esc(o.q)}</figcaption></figure>`
      : '';
function halteKarte(h, i) {
  const z = h.x != null && TOUR[Z.tour] ? hoehe(Z.tour, h.x) : null,
    e = h.e && ESSEN.find(x => x.id == h.e);
  return `<article data-i="${i}">${bildVon(h)}<div class="tx"><h3>${h.n}</h3><p class="leise">${[h.x != null && `Kilometer ${dez(h.x)}`, z && z + ' m'].filter(Boolean).join(', ')}</p><p>${h.t}</p>${h.c != null ? `<button class="knopf" data-cam="${h.c}">So sieht es gerade aus</button>` : ''}${e ? `<button class="knopf" data-ess="${e.id}">${e.name}</button>` : ''}${h.u ? `<a class="knopf" href="${h.u[1]}" target="_blank" rel="noopener">${h.u[0]}</a>` : ''}</div></article>`;
}
function essKarte(e) {
  const [c, t] = offen(e, S.tag);
  return `<article>${bildVon({ ...e, n: e.name, b: e.bild })}<div class="tx"><h3>${e.name}</h3><p class="leise">${e.ort}. ${WTL[wtag(S.tag)]}: <span class="${c}">${t}</span></p><button class="knopf" data-ess="${e.id}">Speisen und Zeiten</button></div></article>`;
}
const NOETIG = {
  schuhe: 'Schneeschuhe',
  spikes: 'Spikes',
  lvs: 'Lawinenset',
  schlitten: 'Schlitten',
  eis: 'Steigeisen und Pickel',
  frag: 'Spikes, nach Neuschnee vorher fragen',
  nichts: 'nichts',
};
const braucht = a => (a.ger ? `<p><b>Du brauchst: ${a.ger.map(k => NOETIG[k] || k).join(', ')}</b></p>` : '');
function tourKarte(a) {
  return `<article><figure><img src="karte/vorschau/${a.id}.jpg" alt="" loading="lazy" onerror="this.parentNode.remove()"></figure><div class="tx"><h3>${a.name}</h3><p class="leise">${[a.zeit, a.km && dez(a.km) + ' km', a.hm && a.hm + ' m hinauf', a.frei && offi(a) && 'ohne Tafeln am Weg'].filter(Boolean).join(', ')}</p>${offi(a) ? '' : `<p><b class="wd">${DREI}Nicht bestätigt</b></p>`}${a.gast ? `<p>${gastTipp(a)}</p>` : ''}${braucht(a)}<p>${a.kurz}</p><button class="knopf" data-weg="${a.id}">Tour ansehen</button></div></article>`;
}

// Desktop: die Karten stehen links untereinander. Dort wählt ein Klick oder Enter, nicht das Scrollen
const desktop = () => matchMedia('(min-width:1024px)').matches,
  links = () => (desktop() ? 408 : 0);
function setzLeiste(h, wahl) {
  const l = q('.leiste');
  l.innerHTML = h;
  l.scrollLeft = l.scrollTop = 0;
  l._w = wahl;
  if (desktop())
    [...l.children].forEach((e, i) => {
      e.tabIndex = 0;
      e.classList.toggle('an', !i);
    });
  let t;
  l.onscroll = () => {
    clearTimeout(t);
    if (desktop()) return;
    t = setTimeout(() => {
      if (Z.leise || Z.flug) return;
      const i = mitte(l);
      if (i != l._i) {
        l._i = i;
        wahl(i);
      }
    }, 140);
  };
  l._i = 0;
}
const mitte = l => {
  const c = l.scrollLeft + l.clientWidth / 2;
  let b = 0,
    d = 1e9;
  [...l.children].forEach((e, i) => {
    const x = Math.abs(e.offsetLeft + e.offsetWidth / 2 - c);
    if (x < d) {
      d = x;
      b = i;
    }
  });
  return b;
};
function zuKarte(i) {
  const l = q('.leiste'),
    e = l.children[i];
  if (!e) return;
  l._i = i;
  D.querySelectorAll('.mk.an').forEach(x => x.classList.remove('an'));
  if (desktop()) {
    [...l.children].forEach(x => x.classList.toggle('an', x == e));
    const o = e.offsetTop - l.offsetTop;
    if (o < l.scrollTop || o + e.offsetHeight > l.scrollTop + l.clientHeight) l.scrollTo({ top: o - 12, behavior: ruhig ? 'instant' : 'smooth' });
    return;
  }
  Z.leise++;
  l.scrollTo({ left: e.offsetLeft - (l.clientWidth - e.offsetWidth) / 2, behavior: ruhig ? 'instant' : 'smooth' });
  setTimeout(() => {
    const z = e.offsetLeft - (l.clientWidth - e.offsetWidth) / 2;
    if (l._i == i && Math.abs(l.scrollLeft - Math.max(0, Math.min(z, l.scrollWidth - l.clientWidth))) > 40) l.scrollLeft = z;
    setTimeout(() => Z.leise--, 300);
  }, 800);
  D.querySelectorAll('.mk.an').forEach(x => x.classList.remove('an'));
}

// Ansicht einer einzelnen Tour.

function zeigTour(id, sofort) {
  leer();
  for (const l of ['hang', 'wild']) Z.m.setPaintProperty(l, 'raster-opacity', 0.6);
  Z.tour = id;
  const a = weg(id),
    w = spurVon(id);
  Z.spur = w;
  Z.len = w && strecke(w);
  Z.halte = halteVon(id);
  linien([id]);
  const pts = w || Z.halte.map(h => h.pos);
  Z.halte.forEach((h, i) =>
    marke(h.pos, `<b>${h.n}</b>`, 'ha', () => {
      halt();
      zuKarte(i + 1);
      nah(i);
    }),
  );
  gipfel(pts, 5);
  q('h2').textContent = a.name;
  q('.flug').hidden = !w;
  setzWechsel(wechselTour(id, true));
  ebene('hang', !!a.frei);
  ebene('wild', !!a.wild);
  ebene('netz', true);
  const s = TOUR[id] && TOUR[id].p.map(p => p[1]);
  setzLeiste(
    `<article data-i="0"><div class="tx"><h3>${a.name}</h3><p class="leise">${[a.zeit, a.km && dez(a.km) + ' km', a.hm && a.hm + ' m hinauf', s && `höchster Punkt ${Math.max(...s)} m`].filter(Boolean).join(', ')}</p>${ampelKurz(a, S.tag)}${Z.halte.length > 1 ? `<p>${desktop() ? 'Darunter steht' : 'Wisch weiter, dann siehst du'}, was am Weg liegt.</p>` : offi(a) ? `<p>${a.kurz}</p>` : ''}</div></article>` +
      Z.halte.map((h, i) => halteKarte(h, i + 1)).join(''),
    i => (i ? nah(i - 1) : alles(pts)),
  );
  q('.stand').textContent = '';
  alles(pts, sofort);
}
function nah(i) {
  const h = Z.halte[i];
  if (!h) return;
  Z.passt = null;
  const b = h.x != null ? richtung(h.x) : (KAM[Z.tour]?.b ?? 0);
  flieg({ center: ll(h.pos), zoom: 14.1, pitch: 64, bearing: b, padding: { top: 60, bottom: rand().bottom, left: links(), right: 0 } });
  Z.marken.forEach((k, j) => j < Z.halte.length && k.getElement().classList.toggle('an', j == i));
}
const richtung = x => {
  const L = Z.len.at(-1),
    a = ort(Z.spur, Z.len, x > L - 0.3 ? x - 0.6 : x),
    b = ort(Z.spur, Z.len, x > L - 0.3 ? x : x + 0.6);
  return (Math.atan2((b[1] - a[1]) * Math.cos((a[0] * Math.PI) / 180), b[0] - a[0]) * 180) / Math.PI;
};

// Sonnenlauf: Schatten des Geländes je Uhrzeit.

/* Sonnenlauf: Schatten der Berge aus dem Höhenmodell, für jede Uhrzeit auf dem Gerät gerechnet */
let an_sonne = false,
  lauf = null,
  H = null,
  nr = 0;
const mx = o => (o + 180) / 360,
  my = a => {
    const s = Math.sin((a * Math.PI) / 180);
    return 0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI);
  },
  zuLat = y => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI;
function sonnenstand(tag, min, la, lo) {
  const G = Math.PI / 180,
    d = (Date.parse(tag) - Date.UTC(2000, 0, 1)) / 864e5 - 0.5 + (min - 60) / 1440,
    g = (357.529 + 0.98560028 * d) * G,
    l = (280.459 + 0.98564736 * d + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * G,
    e = 23.439 * G,
    ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)),
    de = Math.asin(Math.sin(e) * Math.sin(l)),
    h = (280.46062 + 360.98564737 * d + lo) * G - ra;
  return {
    hoch: Math.asin(Math.sin(la * G) * Math.sin(de) + Math.cos(la * G) * Math.cos(de) * Math.cos(h)) / G,
    az: (Math.atan2(-Math.sin(h), Math.tan(de) * Math.cos(la * G) - Math.sin(la * G) * Math.cos(h)) / G + 360) % 360,
  };
}
async function hoehen(pts) {
  const Z = 11,
    n = 2 ** Z,
    a = pts.map(p => p[0]),
    o = pts.map(p => p[1]),
    r = 0.07; // rund 7 km Rand, damit auch die Berge im Süden Schatten werfen
  const x0 = Math.floor(mx(Math.min(...o) - r) * n),
    x1 = Math.floor(mx(Math.max(...o) + r) * n),
    y0 = Math.floor(my(Math.max(...a) + 0.02) * n),
    y1 = Math.floor(my(Math.min(...a) - r) * n),
    K = 256,
    B = (x1 - x0 + 1) * K,
    T = (y1 - y0 + 1) * K,
    h = new Float32Array(B * T);
  let fehlt = 0;
  await Promise.all(
    Array.from({ length: (x1 - x0 + 1) * (y1 - y0 + 1) }, async (_, i) => {
      const x = i % (x1 - x0 + 1),
        y = (i / (x1 - x0 + 1)) | 0;
      try {
        const b = await createImageBitmap(await (await fetch(`https://tiles.mapterhorn.com/${Z}/${x0 + x}/${y0 + y}.webp`)).blob(), {
            colorSpaceConversion: 'none',
            premultiplyAlpha: 'none',
          }),
          c = document.createElement('canvas');
        c.width = c.height = 512;
        const k = c.getContext('2d', { willReadFrequently: true });
        k.drawImage(b, 0, 0);
        const d = k.getImageData(0, 0, 512, 512).data;
        for (let j = 0; j < K; j++)
          for (let l = 0; l < K; l++) {
            const q = (j * 2 * 512 + l * 2) * 4;
            h[(y * K + j) * B + x * K + l] = d[q] * 256 + d[q + 1] + d[q + 2] / 256 - 32768;
          }
      } catch {
        fehlt++;
      }
    }),
  );
  const la = (Math.min(...a) + Math.max(...a)) / 2;
  return {
    h,
    B,
    T,
    fehlt,
    la,
    lo: (Math.min(...o) + Math.max(...o)) / 2,
    m: (40075016.7 * Math.cos((la * Math.PI) / 180)) / n / K,
    x0: x0 / n,
    y0: y0 / n,
    x1: (x1 + 1) / n,
    y1: (y1 + 1) / n,
    S: new Float32Array(B * T),
  };
}
// Zeile für Zeile von der Sonne weg: Schattenhöhe = höchster Punkt davor minus Gefälle des Lichtstrahls
function werfen(min) {
  const { h, B, T, S, m: M } = H,
    s = sonnenstand(S0, min, H.la, H.lo),
    G = Math.PI / 180,
    ex = Math.sin(s.az * G),
    ey = -Math.cos(s.az * G),
    t = Math.tan(Math.max(s.hoch, -1) * G),
    quer = Math.abs(ex) > Math.abs(ey),
    N = quer ? B : T,
    Q = quer ? T : B,
    dir = (quer ? ex : ey) > 0 ? 1 : -1,
    f = (quer ? ey : ex) / Math.abs(quer ? ex : ey),
    fall = M * Math.hypot(1, f) * t,
    id = quer ? (a, b) => b * B + a : (a, b) => a * B + b;
  for (let k = 0; k < N; k++) {
    const a = dir > 0 ? N - 1 - k : k,
      v = a + dir;
    for (let b = 0; b < Q; b++) {
      const i = id(a, b);
      if (!k) {
        S[i] = -1e4;
        continue;
      }
      const c = b + f,
        b0 = Math.floor(c),
        g = c - b0;
      if (b0 < 0 || b0 + 1 >= Q) {
        S[i] = -1e4;
        continue;
      }
      const p = id(v, b0),
        q = id(v, b0 + 1);
      S[i] = Math.max(h[p], S[p]) * (1 - g) + Math.max(h[q], S[q]) * g - fall;
    }
  }
  return s;
}
let S0;
function maleSonne() {
  if (!Z.m || !H) return;
  const r = q('.sonne input'),
    min = +r.value,
    s = werfen(min),
    { h, S, B, T } = H,
    c = SC.getContext('2d'),
    I = c.createImageData(B, T),
    d = I.data;
  for (let i = 0, j = 0; i < B * T; i++, j += 4) {
    d[j] = 20;
    d[j + 1] = 38;
    d[j + 2] = 78;
    d[j + 3] = s.hoch < -0.8 ? 255 : Math.max(0, Math.min(255, (S[i] - h[i]) * 8));
  }
  c.putImageData(I, 0, 0);
  const src = Z.m.getSource('schatten');
  src.play();
  src.pause();
  const tief = Math.max(0, Math.min(1, (s.hoch + 6) / 12)),
    mi = (a, b) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * tief))})`;
  Z.m.setPaintProperty('schatten', 'raster-opacity', 0.8 - 0.24 * tief);
  Z.m.setPaintProperty('relief', 'hillshade-illumination-direction', Math.round(s.az));
  Z.m.setPaintProperty('relief', 'hillshade-exaggeration', 0.25 + 0.15 * tief);
  Z.m.setSky({
    ...HIMMEL,
    'sky-color': mi([44, 62, 104], [111, 166, 201]),
    'horizon-color': mi([238, 170, 120], [233, 241, 244]),
    'fog-color': mi([176, 170, 186], [227, 236, 239]),
  });
  let t = `${uhr(min)} Uhr`;
  if (Z.spur) {
    const P = TOUR[Z.tour]?.p;
    if (P) {
      let n = 0;
      P.slice(1).forEach((v, i) => {
        if (inSonne(v, min) && inSonne(P[i], min)) n += v[0] - P[i][0];
      });
      t += `: ${Math.round((n / P.at(-1)[0]) * 100)} % des Wegs in der Sonne`;
    }
  }
  q('.stand').textContent = t;
}
// Für die Tests: liegt der Punkt nach der Schattenkarte in der Sonne?
window.bergSonne = (la, lo) => {
  const x = Math.floor(((mx(lo) - H.x0) / (H.x1 - H.x0)) * H.B),
    y = Math.floor(((my(la) - H.y0) / (H.y1 - H.y0)) * H.T),
    i = y * H.B + x;
  return H.S[i] < H.h[i] + 8;
};
async function sonneAn() {
  halt();
  const k = ++nr,
    b = q('[data-sonne]');
  an_sonne = true;
  b.setAttribute('aria-pressed', 'true');
  q('.stand').textContent = 'Rechne die Schatten.';
  const p =
      Z.spur || (Z.halte.length ? Z.halte.map(x => x.pos) : Z.tour ? [[46.5, 9.45]] : WEGE.filter(a => spurVon(a.id)).flatMap(a => spurVon(a.id))),
    x = await hoehen(p);
  if (k != nr || !Z.m) return;
  if (x.fehlt) {
    sonneAus();
    q('.stand').textContent = 'Dafür fehlt gerade das Netz.';
    return;
  }
  H = x;
  S0 = S.tag;
  SC.width = x.B;
  SC.height = x.T;
  Z.m.getSource('schatten').setCoordinates([
    [x.x0 * 360 - 180, zuLat(x.y0)],
    [x.x1 * 360 - 180, zuLat(x.y0)],
    [x.x1 * 360 - 180, zuLat(x.y1)],
    [x.x0 * 360 - 180, zuLat(x.y1)],
  ]);
  Z.m.setLayoutProperty('schatten', 'visibility', 'visible');
  const e = q('.sonne'),
    i = e.querySelector('input');
  e.hidden = false;
  i.value = Math.min(...(TOUR[Z.tour]?.p || []).map(v => v[2] || 600), 600);
  i.oninput = () => {
    laufAus();
    maleSonne();
  };
  maleSonne();
  if (Z.passt) Z.passt();
  if (!ruhig) laufAn();
}
function sonneAus() {
  nr++;
  laufAus();
  if (!an_sonne) return;
  an_sonne = false;
  H = null;
  const e = q('.sonne');
  if (e) e.hidden = true;
  q('[data-sonne]')?.setAttribute('aria-pressed', 'false');
  const s = q('.stand');
  if (s) s.textContent = '';
  if (Z.m?.getLayer('schatten')) {
    Z.m.setLayoutProperty('schatten', 'visibility', 'none');
    Z.m.setPaintProperty('relief', 'hillshade-illumination-direction', 165);
    Z.m.setPaintProperty('relief', 'hillshade-exaggeration', 0.2);
    Z.m.setSky(HIMMEL);
  }
}
function laufAn() {
  const i = q('.sonne input'),
    b = q('[data-tagab]');
  if (+i.value >= +i.max - 4) i.value = i.min;
  b.textContent = 'Pause';
  b.setAttribute('aria-pressed', 'true');
  let vor = null,
    w = +i.value,
    z = 0;
  const tick = t => {
    if (!lauf || !Z.m) return;
    if (vor != null) w += Math.min(120, t - vor) * 0.028;
    vor = t;
    if (t - z > 45) {
      z = t;
      i.value = w;
      maleSonne();
    }
    if (w >= +i.max) {
      laufAus();
      return;
    }
    lauf = requestAnimationFrame(tick);
  };
  lauf = requestAnimationFrame(tick);
}
function laufAus() {
  if (lauf) {
    cancelAnimationFrame(lauf);
    lauf = null;
  }
  const b = q('[data-tagab]');
  if (b) {
    b.textContent = 'Tag abspielen';
    b.setAttribute('aria-pressed', 'false');
  }
}

// Fliegt die Spur ab.

/* Flug die Spur entlang: Position und Blick werden geglättet, damit die Kamera nicht ruckt. */

function start() {
  if (!Z.spur) return;
  laufAus();
  Z.passt = null;
  const L = Z.len.at(-1),
    dauer = Math.max(24, Math.min(75, L * 5.5)) * 1000;
  let x = Z.flug?.x ?? (D._x && D._x < L - 0.05 ? D._x : 0),
    vor = null,
    b = Z.m.getBearing(),
    c = ort(Z.spur, Z.len, x),
    z = Z.m.getZoom(),
    p = Z.m.getPitch(),
    hi = -1;
  q('.flug').textContent = 'Pause';
  q('.flug').setAttribute('aria-pressed', 'true');
  D.classList.add('fliegt');
  Z.m.setPadding({ top: 0, bottom: 0, left: links(), right: 0 });
  if (!Z.kopf) {
    const e = document.createElement('div');
    e.className = 'mk kopf3';
    Z.kopf = new M.Marker({ element: e });
  }
  Z.kopf.setLngLat(ll(c)).addTo(Z.m);
  Z.flug = { x };
  const tick = t => {
    if (!Z.flug || !Z.m) return;
    const dt = vor ? Math.min(250, t - vor) : 16;
    vor = t;
    x = Z.flug.x = D._x = Math.min(L, x + (dt / dauer) * L);
    const g = 1 - Math.exp(-dt / 650),
      o = ort(Z.spur, Z.len, x),
      r = richtung(Math.min(x, L - 0.35));
    let d = ((r - b + 540) % 360) - 180;
    b += d * g * 0.55;
    c = [c[0] + (o[0] - c[0]) * g * 1.6, c[1] + (o[1] - c[1]) * g * 1.6];
    z += (14.1 - z) * g * 0.5;
    p += (66 - p) * g * 0.5;
    Z.m.jumpTo({ center: ll(c), bearing: b, zoom: z, pitch: p });
    Z.kopf.setLngLat(ll(o));
    const h = hoehe(Z.tour, x);
    q('.stand').textContent = `${dez(x)} von ${dez(L)} km${h ? `, ${h} m` : ''}`;
    const i = Z.halte.findLastIndex(y => y.x != null && y.x <= x + 0.12);
    if (i != hi) {
      hi = i;
      if (i >= 0) {
        zuKarte(i + 1);
        an(i);
      }
    }
    if (x >= L) {
      halt();
      D._x = 0;
      return;
    }
    Z.flug.r = requestAnimationFrame(tick);
  };
  Z.flug.r = requestAnimationFrame(tick);
}
function halt() {
  if (Z.flug) {
    cancelAnimationFrame(Z.flug.r);
    Z.flug = null;
  }
  D.classList.remove('fliegt');
  const f = q('.flug');
  if (f) {
    f.textContent = 'Abfliegen';
    f.setAttribute('aria-pressed', 'false');
  }
}

// Namen und Punkte auf der Karte, ohne dass sie sich überdecken.

function marke(p, html, cls, fn, a = 'bottom') {
  const e = document.createElement(fn ? 'button' : 'div');
  e.className = 'mk ' + cls;
  e.innerHTML = html;
  if (fn)
    e.addEventListener('click', x => {
      x.stopPropagation();
      fn();
    });
  const k = new M.Marker({ element: e, anchor: a, opacityWhenCovered: '0' }).setLngLat(ll(p)).addTo(Z.m);
  Z.marken.push(k);
  return k;
}
// Überlappende Schilder ausblenden, das gewählte und die Orte haben Vorrang vor den Gipfeln
function entwirren() {
  if (!Z.m) return;
  const da = [],
    E = Z.marken.map(k => k.getElement()),
    P = e => (e.classList.contains('an') ? 0 : e.classList.contains('gb') ? 1 : e.classList.contains('ha') ? 2 : 3);
  E.slice()
    .sort((a, b) => P(a) - P(b))
    .forEach(e => {
      const r = e.getBoundingClientRect(),
        zu = da.some(d => r.left < d.right + 3 && r.right > d.left - 3 && r.top < d.bottom + 2 && r.bottom > d.top - 2);
      e.style.visibility = zu ? 'hidden' : '';
      if (!zu) da.push(r);
    });
}

function leer() {
  Z.punkte = null;
  halt();
  sonneAus();
  abwahl();
  Z.hier = 0;
  Z.marken.forEach(k => k.remove());
  Z.marken = [];
}
function linien(ids) {
  Z.m
    .getSource('wege')
    .setData({
      type: 'FeatureCollection',
      features: ids
        .filter(spurVon)
        .map(id => ({
          type: 'Feature',
          properties: { id, f: FARBE[weg(id).g] || FARBE.tag },
          geometry: { type: 'LineString', coordinates: spurVon(id).map(ll) },
        })),
    });
}
function gipfel(pts, r) {
  const da = [];
  GIPFEL.forEach(g => {
    const p = [g[2], g[3]];
    if (
      da.length < (Z.tour ? 9 : 12) &&
      pts.some(v => km(v, p) < r) &&
      !Z.halte.some(h => km(h.pos, p) < 0.4) &&
      !da.some(d => km([d[2], d[3]], p) < 2)
    )
      da.push(g);
  });
  da.forEach(g => marke([g[2], g[3]], `${g[1]}<small>${g[0]} m</small>`, 'gi'));
}
function an(i) {
  setTimeout(entwirren, 50);
  Z.marken.forEach((k, j) => k.getElement().classList.toggle('an', j == i));
}
const gipfelAlle = () => GIPFEL.forEach(g => marke([g[2], g[3]], `${g[1]}<small>${g[0]} m</small>`, 'gi'));

// Eigener Standort und Auskunft zu den Wegen ringsum.

function standort(b) {
  const s = q('.stand');
  if (Z.hier && Z.wache != null) {
    Z.folgt = 1;
    if (Z.ort0) folge(Z.ort0);
    return;
  }
  if (Z.wache != null) {
    navigator.geolocation.clearWatch(Z.wache);
    Z.wache = null;
    Z.ich?.remove();
    Z.ich = null;
    b.setAttribute('aria-pressed', 'false');
    s.textContent = '';
    return;
  }
  if (!navigator.geolocation) {
    s.textContent = 'Dieses Gerät gibt keinen Standort her.';
    return;
  }
  s.textContent = 'Suche deinen Standort.';
  b.setAttribute('aria-pressed', 'true');
  let erst = 1;
  Z.wache = navigator.geolocation.watchPosition(
    p => {
      if (!Z.m) return;
      const l = [p.coords.longitude, p.coords.latitude];
      if (!Z.ich) {
        const e = document.createElement('div');
        e.className = 'mk ich';
        Z.ich = new M.Marker({ element: e }).setLngLat(l).addTo(Z.m);
      } else Z.ich.setLngLat(l);
      Z.ort0 = [l[1], l[0]];
      LS.set('ort', { p: Z.ort0.map(v => +v.toFixed(5)), t: Date.now() });
      if (Z.hier) {
        rundum(p.coords.accuracy);
        if (Z.folgt) folge(Z.ort0, erst);
        erst = 0;
        return;
      }
      let t = `Du bist auf etwa ${Math.round(p.coords.accuracy)} m genau`;
      if (Z.spur) {
        const w = Math.min(...Z.spur.map(v => km(v, [l[1], l[0]])));
        t += w < 0.12 ? ', auf der Spur.' : w < 20 ? `, ${dez(w)} km neben der Spur.` : '.';
      } else t += '.';
      s.textContent = t;
      if (erst) {
        erst = 0;
        halt();
        const [W0, S0, O0, N0] = [9.16, 46.38, 9.66, 46.84];
        if (l[0] > W0 && l[0] < O0 && l[1] > S0 && l[1] < N0) {
          Z.passt = null;
          flieg({ center: l, zoom: 14.6, pitch: 55 });
        } else s.textContent = 'Du bist noch ausserhalb der Karte.';
      }
    },
    e => {
      if (Z.hier) {
        keinOrt(e);
        return;
      }
      s.textContent = 'Kein Standort. Erlaube den Zugriff in den Einstellungen.';
      b.setAttribute('aria-pressed', 'false');
      navigator.geolocation.clearWatch(Z.wache);
      Z.wache = null;
    },
    { enableHighAccuracy: true, timeout: 20000, maximumAge: 5000 },
  );
}

/* ---------- Wo bin ich: alle Wege rund um den Standort ---------- */
let netz = null,
  netzL = null;
const netzLaden = () =>
  (netzL ??= fetch(new URL('netz-1.json', import.meta.url))
    .then(r => {
      if (!r.ok) throw Error(r.status);
      return r.json();
    })
    .then(d => {
      netz = d;
    })
    .catch(e => {
      netzL = null;
      console.warn('Wege:', e.message);
    })
    .then(() => {
      if (Z.m && netz && !Z.m._netz) {
        Z.m._netz = 1;
        Z.m.getSource('netz').setData(netz);
      }
    }));
const inKarte = p => p[0] > 46.0 && p[0] < 47.1 && p[1] > 8.55 && p[1] < 10.35;
const folge = (p, erst) => {
  if (!inKarte(p)) return;
  const o = {
    center: ll(p),
    zoom: Math.max(Z.m.getZoom(), erst ? 14.4 : 12),
    pitch: erst ? 35 : Z.m.getPitch(),
    padding: { top: 110, bottom: desktop() ? 0 : q('.unten').offsetHeight, left: links(), right: 0 },
  };
  erst ? Z.m.jumpTo(o) : Z.m.easeTo({ ...o, duration: ruhig ? 0 : 700 });
};
function abwahl() {
  Z.popup?.remove();
  Z.popup = null;
  D.classList.remove('wegoffen');
  Z.m?.getSource('wahl')?.setData(leerFC());
}
const laenge = k => (k == null ? '' : k < 1 ? `${Math.max(10, Math.round(k * 100) * 10)} m` : `${dez(k)} km`);
const dauer = n => (n >= 60 ? `${(n / 60) | 0} h${n % 60 ? ' ' + (n % 60) : ''}` : n + ' min');
const zustand = {
  s: 'Winterzustand unbekannt. Der Weg ist für den Sommer markiert, im Winter spurt und sichert ihn niemand planmässig.',
  w: 'Im Winter signalisiert. Ob er heute offen ist, steht im Bericht der Region.',
  t: 'Im Winter signalisiert, du brauchst Schneeschuhe. Ob er heute offen ist, steht im Bericht der Region.',
  r: 'Route aus der Karte des SAC, ohne Signalisation und ohne Spur. Ab Lawinenstufe 3 nur mit Guide.',
};
function wegText(e) {
  const mein = e.nr && WEGE.find(a => a.nr == e.nr && a.id != Z.tour);
  return `<h3>${esc(e.n || NETZ[e.a][1])}</h3><p class="leise">${[e.n && NETZ[e.a][1], e.nr && 'Nr. ' + esc(e.nr), laenge(e.km), e.min && dauer(e.min), e.hm && e.hm + ' m hinauf', e.k && ({ wander: 'gelb markiert', berg: 'Bergweg, weiss-rot-weiss', alpin: 'alpiner Weg, weiss-blau-weiss' }[e.k] || esc(e.k))].filter(Boolean).join(', ')}</p><p>${zustand[e.a]}</p>${e.a != 'w' ? `<p class="leise">${lAlt() || !L?.stufe ? 'Lawinenstufe gerade unbekannt.' : `Lawinenstufe im Avers: ${L.stufe}.`}</p>` : ''}${mein ? `<button class="knopf" data-weg="${mein.id}">Tour ansehen</button>` : ''}`;
}
function tipp(e) {
  if (q('[data-ebene=netz]')?.getAttribute('aria-pressed') != 'true') return;
  const { x, y } = e.point;
  let f = null; // immer grösser suchen, damit der nächste Weg gewinnt und ein Finger genügt
  if (
    Z.tour == null &&
    !Z.hier &&
    Z.m.queryRenderedFeatures(
      [
        [x - 8, y - 8],
        [x + 8, y + 8],
      ],
      { layers: ['spur'] },
    ).length
  )
    return;
  for (const r of [4, 9, 16]) {
    const g = Z.m.queryRenderedFeatures(
      [
        [x - r, y - r],
        [x + r, y + r],
      ],
      { layers: ['netz-t', 'netz-w', 'netz-r', 'netz-s'] },
    );
    if (g.length) {
      f = g[0];
      break;
    }
  }
  abwahl();
  if (!f) return;
  const i = f.properties.i,
    ganz = netz.features.find(v => v.properties.i == i) || f;
  Z.m.getSource('wahl').setData(ganz);
  Z.popup = document.createElement('div');
  Z.popup.className = 'wegk';
  Z.popup.setAttribute('role', 'status');
  Z.popup.innerHTML = `<button class="zuk" data-wegzu aria-label="Weg schliessen">${q('[data-bergzu]').innerHTML}</button>${wegText(f.properties)}`;
  q('.leiste').before(Z.popup);
  D.classList.add('wegoffen');
}
// Nächster Weg: Abstand zu jedem Abschnitt, nicht nur zu den Ecken
function naechsterWeg(p) {
  if (!netz) return null;
  const kx = 111.32 * Math.cos((p[0] * Math.PI) / 180),
    ky = 111.2;
  let b = null,
    d = 9;
  for (const f of netz.features)
    for (const l of f.geometry.type == 'LineString' ? [f.geometry.coordinates] : f.geometry.coordinates)
      for (let i = 1; i < l.length; i++) {
        const ax = (l[i - 1][0] - p[1]) * kx,
          ay = (l[i - 1][1] - p[0]) * ky,
          bx = (l[i][0] - p[1]) * kx,
          by = (l[i][1] - p[0]) * ky;
        if (Math.min(Math.abs(ax), Math.abs(bx)) > d + 3 && Math.min(Math.abs(ay), Math.abs(by)) > d + 3) continue;
        const vx = bx - ax,
          vy = by - ay,
          t = Math.max(0, Math.min(1, -(ax * vx + ay * vy) / (vx * vx + vy * vy || 1))),
          e = Math.hypot(ax + vx * t, ay + vy * t);
        if (e < d) {
          d = e;
          b = f.properties;
        }
      }
  return b && { e: b, d };
}
const zeichen = `<ul class="zeichen">${[
  ['w', 'Winterwanderweg'],
  ['t', 'Schneeschuhtrail'],
  ['r', 'Route ohne Signalisation'],
  ['s', 'Sommerweg, Zustand unbekannt'],
]
  .map(([k, t]) => `<li><i class="z${k}"></i>${t}</li>`)
  .join('')}</ul>`;
function hierKarte(t) {
  const x = q('.leiste [data-rund]');
  if (x) x.innerHTML = t;
}
function rundum(g) {
  const w = Z.ort0 && naechsterWeg(Z.ort0),
    s = q('.stand');
  s.textContent = '';
  if (!inKarte(Z.ort0)) {
    hierKarte('<b>Du bist ausserhalb der Karte.</b> Sie zeigt Avers, Val Ferrera, Schams und Rheinwald.');
    return;
  }
  hierKarte(
    `<b>${w && w.d < 0.03 ? `Du bist auf: ${esc(w.e.n || NETZ[w.e.a][1])}` : w ? `Nächster Weg: ${esc(w.e.n || NETZ[w.e.a][1])}, ${laenge(w.d)}` : 'Kein Weg in der Nähe'}</b><br>Standort auf etwa ${Math.round(g)} m genau.`,
  );
}
function keinOrt(e) {
  hierKarte(
    e.code == 1
      ? '<b>Kein Zugriff auf den Standort.</b> Erlaube ihn in den Einstellungen des Handys für diese Seite.'
      : '<b>Noch kein Signal.</b> Die Karte sucht weiter. Unter freiem Himmel geht es schneller.',
  );
  if (e.code == 1) {
    navigator.geolocation.clearWatch(Z.wache);
    Z.wache = null;
    q('[data-hier]').setAttribute('aria-pressed', 'false');
  }
}
function zeigHier() {
  leer();
  for (const l of ['hang', 'wild']) Z.m.setPaintProperty(l, 'raster-opacity', 0.38);
  Z.tour = null;
  Z.spur = null;
  Z.hier = 1;
  Z.folgt = 1;
  Z.passt = null;
  linien([]);
  q('h2').textContent = 'Wo bin ich';
  q('.flug').hidden = true;
  setzWechsel('');
  ebene('hang', true);
  ebene('wild', true);
  ebene('netz', true);
  setzLeiste(
    `<article><div class="tx"><p data-rund>Suche deinen Standort.</p>${zeichen}<p class="leise">Tippe auf einen Weg. Bunte Flächen sind Hänge über 30°.</p></div></article>`,
    () => {},
  );
  marke(ORTE.inn.p, '<b>Alpenrose</b>', 'ha hm');
  gipfelAlle();
  const z = LS.get('ort', null),
    p = z && inKarte(z.p) ? z.p : ORTE.inn.p;
  folge(p, 1);
  if (z && inKarte(z.p) && Date.now() - z.t < 432e5)
    hierKarte(
      `Zuletzt warst du um ${new Date(z.t).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Zurich' })} Uhr hier. Suche deinen Standort.`,
    );
  if (Z.wache != null) {
    navigator.geolocation.clearWatch(Z.wache);
    Z.wache = null;
    Z.ich?.remove();
    Z.ich = null;
  }
  netzLaden().then(() => Z.ort0 && Z.hier && rundum(30));
  standort(q('[data-hier]'));
}

// Kartenbild, Ebenen, Legende und ihr Menü.

// Das Schneebild bleibt immer darunter, dann ist ohne Netz nie eine leere Karte zu sehen
const GRUND = { schnee: ['weit', 'schnee', 'nah', 'relief'], karte: ['weit', 'schnee', 'karte'], luft: ['weit', 'schnee', 'luft'] };

function grund(g) {
  for (const l of new Set(Object.values(GRUND).flat())) Z.m.setLayoutProperty(l, 'visibility', GRUND[g].includes(l) ? 'visible' : 'none');
  D.querySelectorAll('[data-grund]').forEach(b => b.setAttribute('aria-pressed', b.dataset.grund == g));
}
function ebene(e, an) {
  (e == 'netz' ? NL : [e]).forEach(l => Z.m.setLayoutProperty(l, 'visibility', an ? 'visible' : 'none'));
  if (e == 'netz' && an) netzLaden();
  if (e == 'netz' && !an) abwahl();
  q(`[data-ebene=${e}]`).setAttribute('aria-pressed', an);
  legende();
}
function setzWechsel(h) {
  q('.wechselort').innerHTML = h;
  D.classList.toggle('mitwechsel', !!h);
}
// Was gerade gefärbt ist, steht auch bei geschlossenem Menü auf der Karte
function legende() {
  const an = e => q(`[data-ebene=${e}]`).getAttribute('aria-pressed') == 'true';
  q('.legende').innerHTML = [
    ['hang', 'über 30°'],
    ['wild', 'Wildruhe'],
  ]
    .filter(([e]) => an(e))
    .map(([e, n]) => `<span><i class="farbe ${e}"></i>${n}</span>`)
    .join('');
}
// Öffnet oder schliesst das Menü der Ebenen. Gibt zurück, ob sich etwas geändert hat
function menue(auf) {
  const e = Z.m && q('.ebenen');
  if (!e || e.hidden != auf) return false;
  e.hidden = !auf;
  q('[data-menue]').setAttribute('aria-expanded', auf);
  if (!auf) q('[data-menue]').focus({ preventScroll: true });
  return true;
}
window.bergMenue = menue;
const strich = d => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const zeichenEbenen = strich(
    '<path d="m12 4 8.500 4.500-8.500 4.500-8.500-4.500ZM3.500 12.500l8.500 4.500 8.500-4.500M3.500 16.500 12 21l8.500-4.500"/>',
  ),
  zeichenOrt = strich('<circle cx="12" cy="12" r="6.500"/><circle cx="12" cy="12" r="2"/><path d="M12 2.500v3M12 18.500v3M2.500 12h3M18.500 12h3"/>');
const zeichenZu = strich('<path d="m6.500 6.500 11 11M17.500 6.500l-11 11"/>'),
  zeichenZurueck = strich('<path d="m15 5-7 7 7 7"/>');
// Das Kreuz schliesst bis zum Tab. Liegt noch etwas darunter, steht dort der Pfeil zurück
function zeigZurueck() {
  const unter = Ort.st.at(-2),
    b = q('[data-bergzu]');
  b.innerHTML = unter ? zeichenZurueck : zeichenZu;
  b.setAttribute('aria-label', unter ? `Zurück zu ${nameVon(unter)}` : 'Karte schliessen');
}

// Alle Touren oder alle Gasthäuser als Punkte.

// Übersicht: alle Touren oder Gasthäuser als Punkte. Die Liste dazu steht im Tab, hier erscheint nur das Gewählte

function uebersicht(titel, hinweis) {
  leer();
  Z.tour = null;
  Z.spur = null;
  Z.halte = [];
  q('h2').textContent = titel;
  q('.flug').hidden = true;
  setzWechsel('');
  ebene('hang', false);
  ebene('wild', false);
  ebene('netz', false);
  q('.stand').textContent = '';
  setzLeiste(`<article><div class="tx"><p>${hinweis}</p></div></article>`, () => {});
}
function waehle(i, flug = true) {
  const p = Z.punkte?.[i];
  if (!p) return;
  halt();
  abwahl();
  Z.punkte.wahl = i;
  setzLeiste(p.karte(), () => {});
  an(p.marke);
  if (flug) p.hin();
}
function zeigAlle(sofort) {
  uebersicht('Alle Touren', 'Tippe auf einen Namen oder einen Weg. Näher heran erscheinen mehr Namen.');
  const T = WEGE.filter(a => spurVon(a.id) && !['puertjuppa', 'juf', 'obergada'].includes(a.id));
  linien(T.map(a => a.id));
  const mi = a => {
    const w = spurVon(a.id),
      s = strecke(w);
    return ort(
      w,
      s,
      s.at(-1) *
        ([
          'pradasch',
          'grosshorn',
          'grimsla',
          'huereli',
          'hoejabuel',
          'boedagrat',
          'rappalohn',
          'wengahorn',
          'tguma',
          'guggernuell',
          'zwoelfi',
          'chlin',
          'fluagrind',
          'rappagrat',
          'houggrat',
          'sascel',
          'wissberg',
          'maerc',
          'tscheisch',
          'juferhorn',
          'mittlerwiss',
          'surpare',
          'piot',
          'chamuotsch',
          'suvretta',
          'surgonda',
          'chilchalp',
          'wannagrat',
          'valserberg',
          'wenglis',
          'safierberg',
          'mittaghorn',
          'praezer',
          'schluechtli',
          'fulhorn',
        ].includes(a.id) ||
        a.id == 'flue' ||
        a.id == 'faller' ||
        a.id == 'rappa' ||
        a.id == 'suretta' ||
        a.id == 'bles' ||
        a.id == 'libi'
          ? 0.5
          : a.id == 'avers'
            ? 0.75
            : 0.4),
    );
  };
  Z.punkte = T.map((a, i) => {
    marke(mi(a), `<b>${KURZ[a.id] || a.name}</b>`, 'ha' + (a.frei ? ' fr' : '') + (a.g == 'gipfel' ? ' gb' : ''), () => waehle(i));
    return { id: a.id, marke: i, karte: () => tourKarte(a), hin: () => alles(spurVon(a.id), false, KAM[a.id]?.b ?? 0, 55) };
  });
  marke(ORTE.inn.p, '<b>Alpenrose</b>', 'ha hm', () => {});
  alles(
    T.flatMap(a => spurVon(a.id)),
    sofort,
    Z.m.getContainer().clientWidth < Z.m.getContainer().clientHeight ? 0 : 90,
  );
}
function zeigEssen(id, sofort) {
  uebersicht('Essen im Tal', 'Tippe auf ein Gasthaus.');
  linien([]);
  const E = ESSEN.filter(e => e.p),
    zeigWechsel = e => {
      if (oben()?.art == 'gast') {
        auf({ art: 'gast', id: e.id, sicht: 'karte' });
        setzWechsel(wechselGast(e.id, true));
      }
    };
  Z.punkte = E.map((e, i) => {
    marke(e.p, `<b>${e.name}</b>`, 'ha es', () => {
      zeigWechsel(e);
      waehle(i);
    });
    return { id: e.id, marke: i, karte: () => essKarte(e), hin: () => hin(e.p) };
  });
  const i = E.findIndex(e => e.id == id);
  alles(
    E.map(e => e.p),
    sofort || i >= 0,
    128,
  );
  if (i >= 0) {
    setzWechsel(wechselGast(id, true));
    setTimeout(() => Z.m && Z.punkte && Z.punkte.wahl == null && waehle(i), 60);
  }
}
const KURZ = {
  pradasch: 'Pradaschier',
  sascel: 'Sascelpass',
  wissberg: 'Wissberg',
  maerc: 'Piz dal Märc',
  tscheisch: 'Tscheischhorn',
  juferhorn: 'Juferhorn',
  mittlerwiss: 'Mittler Wissberg',
  surpare: 'Piz Surparé',
  piot: 'Piz Piot',
  piotue: 'Überschreitung Piz Piot',
  chamuotsch: 'Corn Chamuotsch',
  suvretta: 'Corn Suvretta',
  surgonda: 'Piz Surgonda',
  chilchalp: 'Chilchalphorn',
  wannagrat: 'Wannagrat',
  valserberg: 'Valserberg',
  wenglis: 'Wenglispitz',
  safierberg: 'Safierberg',
  mittaghorn: 'Mittaghorn',
  praezer: 'Präzer Höhi',
  schluechtli: 'Schlüechtli',
  fulhorn: 'Fulhorn',
  zwoelfi: 'Zwölfihorn',
  chlin: 'Chlin Hüreli',
  juferalp: 'Jufer Alp',
  sufersee: 'Sufnersee',
  dorfwald: 'Dorfwald Sufers',
  grattguma: 'Grat zum Tguma',
  fluagrind: 'Fluagrind',
  rappagrat: 'Rappakopf-Grat',
  houggrat: 'Houggrätli',
  feldisrund: 'Feldis',
  sarnrund: 'Sarneralp',
  tguma: 'Tguma',
  guggernuell: 'Guggernüll',
  darlux: 'Piz Darlux',
  glaserrund: 'Glaserrunde',
  grosshorn: 'Grosshorn',
  grimsla: 'Grimsla',
  huereli: 'Hüreli',
  hoejabuel: 'Höjabüel',
  boedagrat: 'Bödagrat',
  rappalohn: 'Rappakopf ab Lohn',
  wengahorn: 'Wengahorn',
  dreib: 'Dreibündenstein',
  sanb: 'San Bernardino',
  rappa: 'Rappakopf',
  faller: 'Fallerfurgga',
  suretta: 'Surettaseen',
  avers: 'Avers',
  rhein: 'Rheinwald',
  libi: 'Libi-See',
  tanatzfrueh: 'Tanatzhöhi',
  schams: 'Schams',
  panell: 'Panell',
  flue: 'Uf da Flüe',
  bles: 'Val Madris',
  cap: 'Capettawold',
  macsur: 'Macsur',
  bergalga: 'Bergalga',
  wald: 'Hängebrücke',
  schlitten: 'Schlitteln Cröt',
  ausser: 'Ausserferrera',
};

// Öffnet und schliesst die 3D-Karte und verteilt die Klicks darin.

// Wo die Kamera steht und was gewählt ist, damit Zurück genau hierher führt
window.bergStand = () => {
  if (!Z.m) return null;
  const c = Z.m.getCenter();
  return {
    kamera: { center: [c.lng, c.lat], zoom: Z.m.getZoom(), bearing: Z.m.getBearing(), pitch: Z.m.getPitch() },
    wahl: Z.punkte ? Z.punkte.wahl : q('.leiste')?._i,
    gewaehlt: Z.gewaehlt,
  };
};
function stelleHer(s) {
  if (!s) return;
  if (Z.punkte) waehle(s.wahl, false);
  else if (s.wahl && Z.tour != null) zuKarte(s.wahl);
  Z.passt = null;
  Z.m.jumpTo(s.kamera);
}
export function oeffne(was, stand) {
  const [art, id] = was.split(':');
  D._x = 0;
  if (Z.m && !D.open) zu();
  if (stand) Z.gewaehlt = stand.gewaehlt;
  if (Z.m) {
    los(art, id, false);
    stelleHer(stand);
    return;
  }
  D.innerHTML = `<div class="bild"></div><div class="oben"><button class="rund" data-bergzu></button><h2></h2></div><div class="links"><div class="wechselort"></div><div class="legende" role="status"></div></div>
  <div class="werk"><button class="rund" data-menue aria-expanded="false" aria-controls="ebenen" aria-label="Kartenbild und Ebenen">${zeichenEbenen}</button><button class="rund" data-hier aria-pressed="false" aria-label="Wo bin ich">${zeichenOrt}</button></div>
  <div class="ebenen" id="ebenen" role="group" aria-label="Kartenbild und Ebenen" hidden>
  <h3>Kartenbild</h3><div class="segment"><button data-grund="schnee" aria-pressed="true">Schnee</button><button data-grund="karte" aria-pressed="false">Karte</button><button data-grund="luft" aria-pressed="false">Sommer</button></div>
  <h3>Einblenden</h3>${[
    ['hang', 'Hänge über 30°'],
    ['wild', 'Wildruhe'],
    ['netz', 'Alle Wege'],
  ]
    .map(
      ([e, n]) =>
        `<button class="schalter" data-ebene="${e}" aria-pressed="false"><i class="farbe ${e}"></i><span>${n}</span><i class="hebel"></i></button>`,
    )
    .join('')}<div class="quellen"></div></div>
  <div class="unten"><div class="tun"><button class="knopf voll flug" aria-pressed="false">Abfliegen</button><button class="knopf" data-sonne aria-pressed="false">Sonnenlauf</button><p class="stand" role="status"></p></div><div class="sonne" hidden><button class="knopf" data-tagab aria-pressed="false">Tag abspielen</button><input type="range" min="440" max="1030" step="2" aria-label="Uhrzeit für Sonne und Schatten"></div><div class="leiste"></div></div>`;
  D.showModal();
  Z.m = new M.Map({
    container: q('.bild'),
    style: stil(),
    center: [9.45, 46.52],
    zoom: 11,
    pitch: 50,
    maxPitch: 78,
    minZoom: 9,
    maxZoom: 16.5,
    maxBounds: [
      [8.5, 45.95],
      [10.4, 47.15],
    ],
    pixelRatio: Math.min(devicePixelRatio || 1, 2),
    attributionControl: false,
    locale: {
      'NavigationControl.ZoomIn': 'Näher heran',
      'NavigationControl.ZoomOut': 'Weiter weg',
      'NavigationControl.ResetBearing': 'Ziehen dreht die Karte, ein Klick richtet sie nach Norden',
    },
    fadeDuration: 0,
  });
  window.bergKarte = Z.m; // für die Tests
  // Die Quellen stehen im Menü der Ebenen, dort sind sie lesbar und verdecken nichts
  Z.m.addControl(new M.AttributionControl({ compact: false }));
  q('.quellen').append(D.querySelector('.maplibregl-ctrl-attrib'));
  if (desktop()) Z.m.addControl(new M.NavigationControl({ visualizePitch: true }), 'bottom-right');
  Z.m.touchZoomRotate.enableRotation();
  Z.m.on('dragstart', e => {
    if (e.originalEvent) {
      Z.passt = null;
      Z.folgt = 0;
      halt();
    }
  });
  Z.m.on('click', e => {
    if (q('.ebenen').hidden) tipp(e);
  });
  Z.m.on('zoomstart', e => {
    if (e.originalEvent) Z.passt = null;
  });
  Z.m.on('error', e => console.warn('Karte:', e.error?.message));
  Z.m.on('moveend', () => {
    if (!Z.flug) entwirren();
  });
  Z.m.on('idle', () => {
    if (Z.passt && Z.nochmal > 0 && !Z.flug && !Z.m.isMoving()) {
      Z.nochmal--;
      Z.passt();
    }
    entwirren();
  }); // mit geladenem Gelände noch einmal genau ausrichten
  Z.m.once('load', () => {
    los(art, id, true);
    stelleHer(stand);
  });
  Z.m.on('click', 'spur', e => {
    if (Z.tour) return;
    waehle(Z.punkte?.findIndex(p => p.id == e.features[0].properties.id));
  });
}
function los(art, id, sofort) {
  zeigZurueck();
  menue(false);
  grund(Z.gewaehlt || (art == 'essen' ? 'luft' : art == 'hier' ? 'karte' : 'schnee'));
  if (art == 'hier') return zeigHier();
  art == 'tour' ? zeigTour(id, sofort) : art == 'essen' ? zeigEssen(id, sofort) : zeigAlle(sofort);
}
export function zu() {
  halt();
  sonneAus();
  Z.passt = null;
  Z.punkte = null;
  Z.gewaehlt = null;
  if (Z.wache != null) navigator.geolocation.clearWatch(Z.wache);
  Z.wache = null;
  Z.ich = null;
  Z.kopf = null;
  Z.hier = 0;
  Z.popup = null;
  Z.ort0 = null;
  Z.marken = [];
  Z.m?.remove();
  Z.m = null;
  window.bergKarte = null;
  D.innerHTML = '';
}
D.addEventListener('close', () => {
  if (!D.open) zu();
});
const waehl = a => {
  const l = q('.leiste'),
    i = [...l.children].indexOf(a);
  if (i < 0 || !desktop()) return;
  halt();
  zuKarte(i);
  l._w(i);
};
D.addEventListener('keydown', e => {
  if (e.key == 'Enter' && e.target.matches('.leiste>article')) waehl(e.target);
});
D.addEventListener('click', e => {
  if (!e.target.closest('.ebenen,[data-menue]') && menue(false) && e.target.closest('.bild')) {
    e.stopPropagation();
    return;
  }
  const k = e.target.closest('.leiste>article');
  if (k && !e.target.closest('button,a,figure')) waehl(k);
  const f = e.target.closest('.leiste figure');
  if (f && !e.target.closest('a')) {
    const a = f.closest('article');
    a.classList.toggle('gross');
    return;
  }
  const b = e.target.closest('button');
  if (!b || !Z.m) return;
  const x = b.dataset;
  if ('bergzu' in x) zurueck();
  else if ('wegzu' in x) abwahl();
  else if ('menue' in x) menue(q('.ebenen').hidden);
  else if ('sonne' in x) an_sonne ? sonneAus() : sonneAn();
  else if ('tagab' in x) lauf ? laufAus() : laufAn();
  else if (x.grund) grund((Z.gewaehlt = x.grund));
  else if (x.ebene) ebene(x.ebene, b.getAttribute('aria-pressed') != 'true');
  else if (b.classList.contains('flug')) Z.flug ? halt() : start();
  else if ('hier' in x) standort(b);
  else if (x.cam) {
    const f = document.createElement('div');
    f.innerHTML = cam(CAMS[x.cam]);
    const a = b.closest('article');
    a.querySelector('figure')?.remove();
    a.prepend(f.firstElementChild);
    b.remove();
  }
});
