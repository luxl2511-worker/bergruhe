// Fliegt die Spur ab.
import * as M from '../../karte/maplibre-gl.mjs';
import { D, Z, dez, hoehe, ll, ort, q } from './stand.js';
import { an } from './marken.js';
import { links, zuKarte } from './leiste.js';
import { richtung } from './tour.js';
import { laufAus } from './sonne.js';

/* Flug die Spur entlang: Position und Blick werden geglättet, damit die Kamera nicht ruckt. */

export function start() {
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
export function halt() {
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
