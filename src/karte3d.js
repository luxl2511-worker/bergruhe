// Entscheidet, ob die 3D-Karte geht, und lädt sie erst beim Öffnen.
import { HALTE } from './orte.js';
import { $, Q } from './kern.js';
import { weg } from './zustand.js';
import { karte, lagenAn } from './flach.js';
import { auf, bergEintrag, bergName, nur, oben, schliesse } from './navi.js';
import { zeig } from './blatt.js';
import { wegblatt } from './tourblatt.js';

/* ---------- 3D-Karte ---------- */
export const kann3d = (() => {
  let x;
  return () =>
    (x ??= (() => {
      if (Q.has('flach') || !location.protocol.startsWith('http')) return false;
      try {
        const g = document.createElement('canvas').getContext('webgl2');
        g?.getExtension('WEBGL_lose_context')?.loseContext();
        return !!g;
      } catch {
        return false;
      }
    })());
})();
export const hat3d = id => !!(HALTE[id] || weg(id)?.gpx);
export async function berg(was) {
  if ($('#berg').open && !window.bergKarte) return;
  const v = bergEintrag(was);
  auf(v);
  const stand = oben().stand;
  try {
    const k = await import('./karte/karte.js');
    if (!oben() || bergName(oben()) != was) return;
    nur('berg');
    k.oeffne(was, stand);
  } catch (e) {
    console.warn(e);
    schliesse('berg');
    const id = v.id;
    if (v.art == 'tour' && weg(id)?.gpx) {
      wegblatt(id);
      const p = $('#blatt .poster');
      if (p) {
        p.outerHTML =
          '<p class="leise">Die 3D-Karte lädt gerade nicht. Hier ist die flache Karte.</p>' + karte(TOUR[weg(id).gpx]?.w || GPX[weg(id).gpx]);
        lagenAn(weg(id));
      }
    } else
      zeig(
        { ...v, sicht: undefined },
        '<h1>Kein Netz für die 3D-Karte</h1><p>Lade die Karten im WLAN einmal aufs Handy, der Knopf steht unter Touren. Dann gehen sie auch ohne Netz.</p>',
      );
  }
}
