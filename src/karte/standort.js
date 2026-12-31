// Eigener Standort und Auskunft zu den Wegen ringsum.
import * as M from '../../karte/maplibre-gl.mjs';
import { WEGE } from '../inhalt.js';
import { ORTE } from '../orte.js';
import { LS, esc } from '../kern.js';
import { L, lAlt } from '../laden.js';
import { D, Z, dez, km, ll, q } from './stand.js';
import { NETZ, leerFC } from './stil.js';
import { ebene, setzWechsel } from './ebenen.js';
import { gipfelAlle, leer, linien, marke } from './marken.js';
import { desktop, links, setzLeiste } from './leiste.js';
import { flieg, ruhig } from './kamera.js';
import { halt } from './flug.js';

export function standort(b) {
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
export const netzLaden = () =>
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
export function abwahl() {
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
export function wegText(e) {
  const mein = e.nr && WEGE.find(a => a.nr == e.nr && a.id != Z.tour);
  return `<h3>${esc(e.n || NETZ[e.a][1])}</h3><p class="leise">${[e.n && NETZ[e.a][1], e.nr && 'Nr. ' + esc(e.nr), laenge(e.km), e.min && dauer(e.min), e.hm && e.hm + ' m hinauf', e.k && ({ wander: 'gelb markiert', berg: 'Bergweg, weiss-rot-weiss', alpin: 'alpiner Weg, weiss-blau-weiss' }[e.k] || esc(e.k))].filter(Boolean).join(', ')}</p><p>${zustand[e.a]}</p>${e.a != 'w' ? `<p class="leise">${lAlt() || !L?.stufe ? 'Lawinenstufe gerade unbekannt.' : `Lawinenstufe im Avers: ${L.stufe}.`}</p>` : ''}${mein ? `<button class="knopf" data-weg="${mein.id}">Tour ansehen</button>` : ''}`;
}
export function tipp(e) {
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
export function naechsterWeg(p) {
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
export function zeigHier() {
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
