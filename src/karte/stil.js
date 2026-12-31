// Quellen, Farben und Schichten der Karte.
import * as M from '../../karte/maplibre-gl.mjs';
import { G } from './stand.js';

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
export const SC = document.createElement('canvas');
SC.width = SC.height = 2;
export const HIMMEL = {
  'sky-color': '#6fa6c9',
  'horizon-color': '#e9f1f4',
  'fog-color': '#e3ecef',
  'sky-horizon-blend': 0.7,
  'horizon-fog-blend': 0.7,
  'fog-ground-blend': 0.75,
};
// Wegenetz: durchgezogen heisst signalisiert im Winter, gestrichelt heisst Sommerweg oder Route ohne Signalisation
export const leerFC = () => ({ type: 'FeatureCollection', features: [] });
export const NETZ = {
  s: ['#6a4a2c', 'Sommerweg'],
  r: ['#7a2fb0', 'Schneeschuhroute ohne Signalisation'],
  w: ['#0a7a4b', 'Winterwanderweg'],
  t: ['#7a2fb0', 'Schneeschuhtrail'],
};
export const breit = (a, b) => ['interpolate', ['linear'], ['zoom'], 10, a, 15, b],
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
export const stil = () => ({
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
