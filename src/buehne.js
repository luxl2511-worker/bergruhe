// Titelbild auf Heute mit Uhrzeit zum Schieben.
import { Szene } from './szene.js';
import { $ } from './kern.js';
import { jetzt, lang, uhr } from './zeit.js';
import { S, weg } from './zustand.js';
import { W } from './laden.js';
import { R, T, WORT, fenster, lage, tagw } from './wetter.js';
import { start, vorschlag } from './plan.js';
import { gross1, tage } from './teile.js';
import { komma } from './tagebuch.js';
import { bandBild, bandText, licht01, spurId, trueb } from './sonnenband.js';
import { buehneNach } from './seite.js';

/* Titelbild */
const blickVon = d => {
  const a = weg(vorschlag(d));
  return !a || a.art == 'drin' || a.ort == 'inn' || ['and', 'aus'].includes(a.ort) ? 'dorf' : 'platta';
};
// Wetter gilt für den Ort der Tour, nachts und an Reisetagen für das Dorf
const ORTP = {
    inn: 'in Innerferrera',
    juf: 'in Juppa',
    and: 'in Andeer',
    tan: 'auf der Tanatzhöhi',
    mat: 'am Libi-See',
    rhw: 'im Rheinwald',
    drb: 'am Dreibündenstein',
    sbe: 'am San-Bernardino-Pass',
    sbd: 'in San Bernardino',
    lzh: 'um die Lenzerheide',
    sav: 'über Parsonz',
    saf: 'zwischen Heinzenberg und Safiental',
    dar: 'am Piz Darlux',
  },
  gross = t => t[0].toUpperCase() + t.slice(1);
const wOrt = d => {
  const n = jetzt(),
    o = weg(vorschlag(d))?.wx;
  return !o || (d == n.tag && (n.min >= 1080 || n.min < 420)) || !W?.o?.[o] ? 'inn' : o;
};
export function stunde(o, d, m) {
  const h = W?.o?.[o]?.h;
  if (!h) return null;
  const i = h.time.findIndex(t => t.startsWith(`${d}T${String(Math.min(23, (m / 60) | 0)).padStart(2, '0')}`));
  if (i < 0 || h.temperature_2m[i] == null) return null;
  const f = (m % 60) / 60,
    j = Math.min(i + 1, h.time.length - 1),
    v = k => (h[k][i] ?? 0) * (1 - f) + (h[k][j] ?? 0) * f,
    hell = m > 540 && m < 960;
  return {
    t: v('temperature_2m'),
    fe: v('apparent_temperature'),
    bo: v('wind_gusts_10m'),
    sn: v('snowfall'),
    re: v('rain'),
    code: h.weather_code[i],
    wo: hell ? (v('cloud_cover') + 100 - Math.min(100, v('sunshine_duration') / 36)) / 2 : v('cloud_cover') * 0.85,
  };
}

const zeitStd = d => {
  const n = jetzt();
  return d == n.tag
    ? Math.max(420, Math.min(1080, Math.round(n.min / 5) * 5))
    : (k => (k && licht01(k, 630) > 0.2 ? 630 : 660))(spurId(vorschlag(d)));
};
export function szeneFuer(d, m) {
  const o = wOrt(d),
    s = stunde(o, d, m);
  return {
    tag: d,
    min: m,
    wolke: s ? Math.min(1, s.wo / 100) : 0.25,
    schnee: s ? Math.max(0, Math.min(1, (s.sn + (s.re > 0.2 && !['inn', 'and'].includes(o) ? s.re * 0.5 : 0) - 0.15) * 1.5)) : 0,
  };
}
export function zeitText(d, m) {
  const o = wOrt(d),
    s = stunde(o, d, m);
  return `<b>${s ? T(s.t) : '–'}</b><span><strong>${uhr(m)} Uhr ${ORTP[o]}</strong><small>${s ? `${s.sn >= 0.1 ? komma(s.sn) + ' cm Schnee, ' : s.re >= 0.2 ? 'Regen, ' : ''}gefühlt ${T(s.fe)}, Böen ${R(s.bo)}\u00a0km/h` : 'Wetter kommt, sobald du Netz hast'}</small></span>`;
}
export function buehne(d) {
  const b = blickVon(d),
    o = wOrt(d),
    ort = gross(ORTP[o]),
    w = tagw(o, d),
    l = lage(w),
    n = jetzt(),
    heut = d == n.tag,
    m = S.zeitWahl ?? zeitStd(d),
    frueh = heut && n.min > 240 && n.min < 440,
    nacht = heut && (n.min < 440 || n.min > 1025),
    nw = nacht && tagw('inn', d, ...(n.min < 440 ? [0, 7] : [18, 23])),
    f = fenster('inn'),
    k = spurId(vorschlag(d)) || 'dorf',
    v = weg(vorschlag(d));
  const t = frueh
      ? 'Vor Sonnenaufgang'
      : nacht
        ? nw
          ? nw.snow >= 0.5
            ? 'Es schneit in der Nacht'
            : nw.cloud < 40
              ? 'Klare Nacht'
              : 'Stille Nacht im Tal'
          : 'Nacht im Tal'
        : l == 'regen' && o != 'inn'
          ? 'Regentag'
          : WORT[l],
    bt = bandText(k);
  const satz = frueh
    ? (z => (z ? `${v?.name || 'Dein Tag'} beginnt um ${z}.` : 'Der Tag hat noch Zeit.'))(start(vorschlag(d), d))
    : nacht
      ? nw && nw.cloud < 40
        ? 'Geh kurz vor die Tür und schau nach oben.'
        : 'Für heute ist alles getan.'
      : !w
        ? 'Wetterdaten kommen, sobald du Netz hast.'
        : o == 'inn'
          ? {
              klar: `Die Sonne steht von ${uhr(f[0])} bis ${uhr(f[1])} Uhr über dem Dorf.`,
              wechsel: `Mit Glück kommt die Sonne zwischen ${uhr(f[0])} und ${uhr(f[1])} Uhr ins Dorf.`,
              schnee: `Bis zum Abend fallen rund ${R(w.snow24) || 1} cm.`,
              regen: 'Oben im Avers kann es trotzdem schneien.',
              grau: 'Die Sonne bleibt hinter den Wolken.',
            }[l]
          : {
              klar: `${ort} scheint die Sonne. Nimm die Brille mit.`,
              wechsel: `${ort} wechseln Sonne und Wolken.`,
              schnee: `${ort} fallen rund ${R(w.snow24) || 1} cm Schnee.`,
              regen: `${ort} regnet es. Pack die Regenjacke ein.`,
              grau: `${ort} hängen die Wolken tief.`,
            }[l];
  return `<header class="buehne" data-blick="${b}"><div class="wort"><p>${lang(d)}</p><h1>${t}</h1><p>${satz}</p></div>${(p => (p ? `<span class="gipfel" data-g="${p[2]},${p[3]}">${p[0]}<small>${p[1]} m</small></span>` : ''))(BLICK[b]?.gipfel[0])}</header>
  <section class="wann" aria-label="Tag und Uhrzeit">${tage()}<div class="jetzt" id="zeitt" aria-live="off">${zeitText(d, m)}</div><div class="zug"><i style="background-image:${bandBild(k, o, d, 420, 1080)}"></i><input type="range" id="zeit" min="420" max="1080" step="5" value="${m}" aria-label="Uhrzeit für Licht und Wetter" aria-valuetext="${uhr(m)} Uhr"></div><p class="skala"><span>7 Uhr</span><span>${bt ? `${trueb(k, o, d) ? 'Ohne Wolken: Sonne' : k == 'dorf' ? 'Sonne im Dorf' : 'Sonne auf dem Weg'} ${bt}` : ''}</span><span>18 Uhr</span></p></section>`;
}
// Am Desktop hängt die Breite der Bühne auch am Raster, darum rückt das Gipfelschild bei jeder Änderung nach
const buehneRO = new ResizeObserver(() => gross1() && buehneNach());
export function buehneAn() {
  const h = $('.buehne');
  if (!h) return;
  const d = S.tag,
    b = h.dataset.blick,
    g = h.querySelector('.gipfel'),
    [x, y] = g ? g.dataset.g.split(',').map(Number) : [0, 0],
    H = h.clientHeight,
    wo = h.querySelector('.wort'),
    frei = g ? Math.max(0.2, (wo.offsetTop + wo.offsetHeight + 58 - y * h.clientWidth * 1.125) / H) : 0; // der Gipfel samt Name bleibt unter dem Text
  if (gross1() && h != buehneAn.h) {
    buehneRO.disconnect();
    buehneRO.observe((buehneAn.h = h));
  }
  if (!Szene.zeig(h, b, { ...szeneFuer(d, +$('#zeit').value), oben: frei })) h.classList.add('ohne');
  if (g) {
    const l = Szene.lageB(h.clientWidth, H, frei);
    g.style.left = x * 100 + '%';
    g.style.top = (l.oben + y * l.hb) * 100 + '%';
  }
}
