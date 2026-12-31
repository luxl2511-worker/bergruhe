// Öffnet und schliesst die 3D-Karte und verteilt die Klicks darin.
import * as M from '../../karte/maplibre-gl.mjs';
import { CAMS } from '../inhalt.js';
import { zurueck } from '../navi.js';
import { cam } from '../live.js';
import { D, Z, q } from './stand.js';
import { stil } from './stil.js';
import { ebene, grund, menue, zeichenEbenen, zeichenOrt, zeigZurueck } from './ebenen.js';
import { entwirren } from './marken.js';
import { desktop, zuKarte } from './leiste.js';
import { zeigTour } from './tour.js';
import { waehle, zeigAlle, zeigEssen } from './uebersicht.js';
import { halt, start } from './flug.js';
import { an_sonne, lauf, laufAn, laufAus, sonneAn, sonneAus } from './sonne.js';
import { abwahl, standort, tipp, zeigHier } from './standort.js';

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
