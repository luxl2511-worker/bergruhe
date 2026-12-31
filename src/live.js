// Tab Live mit Bulletin, Wetter, Kameras und Abfahrten.
import { CAMS, ORT } from './inhalt.js';
import { $ } from './kern.js';
import { jetzt, uhr } from './zeit.js';
import { S, auto } from './zustand.js';
import { L, W, fehler, lStand, stand } from './laden.js';
import { R, T, fenster, tagw } from './wetter.js';
import { LW, skala } from './lage.js';
import { I, kopf, reihe, rlink, rtel, tage } from './teile.js';
import { taf } from './tafel.js';
import { bulletin } from './bulletin.js';
import { ivKey, komma } from './tagebuch.js';
import { stunde } from './buehne.js';

export const cam = c =>
  `<figure class="cam"><img loading="lazy" referrerpolicy="no-referrer" src="${c[1]}?t=${(Date.now() / 3e5) | 0}" alt="Webcam ${c[0]}" onerror="this.parentNode.innerHTML='<p class=leise>Kamera «${c[0]}» antwortet gerade nicht.</p>'"><figcaption>${c[0]}</figcaption></figure>`;

function ico(c, n) {
  const k = c == 0 || c == 1 ? 'k' : c == 2 ? 't' : c == 3 || c == 45 || c == 48 ? 'w' : (c >= 71 && c <= 77) || c == 85 || c == 86 ? 's' : 'r',
    wo = '<path d="M8 20a5 5 0 0 1 1-10 7 7 0 0 1 13 2 4 4 0 0 1 0 8Z" fill="var(--leise)" fill-opacity=".35"/>';
  const so = n
    ? '<path d="M19 17A8 8 0 0 1 12 6a8 8 0 1 0 7 11Z" fill="none" stroke="var(--leise)" stroke-width="1.6"/>'
    : '<circle cx="15" cy="14" r="6" fill="rgb(var(--sonne))"/>';
  return `<svg viewBox="0 0 30 30" aria-hidden="true">${k == 'k' ? so : k == 't' ? (n ? '' : '<circle cx="19" cy="9" r="5" fill="rgb(var(--sonne))"/>') + wo : wo}${k == 's' ? '<g fill="var(--kalt)"><circle cx="10" cy="25" r="1.5"/><circle cx="15" cy="27" r="1.5"/><circle cx="20" cy="25" r="1.5"/></g>' : k == 'r' ? '<path d="M11 23l-1 4M16 23l-1 4M21 23l-1 4" stroke="var(--kalt)" stroke-width="1.8"/>' : ''}</svg>`;
}

/* Live */
const ORTE_W = [
  ['inn', 'Dorf'],
  ['juf', 'Juppa'],
  ['and', 'Andeer'],
  ['tan', 'Tanatzhöhi'],
  ['mat', 'Libi-See'],
  ['rhw', 'Splügen'],
  ['drb', 'Dreibündenstein'],
  ['sbe', 'San-Bernardino-Pass'],
];
function verlauf(o, d) {
  const h = W?.o?.[o]?.h;
  if (!h) return '<p class="leise">Noch keine Wetterdaten.</p>';
  const J = h.time.map((t, i) => (t.startsWith(d) ? i : -1)).filter(i => i >= 0);
  if (J.length < 20) return '<p class="leise">Für diesen Tag gibt es noch keine Stundenwerte.</p>';
  const t = J.map(i => h.temperature_2m[i]),
    lo = Math.floor(Math.min(...t) - 1),
    hi = Math.ceil(Math.max(...t) + 1),
    X = k => 8 + (k / (J.length - 1)) * 334,
    Y = v => 26 + (1 - (v - lo) / (hi - lo)) * 78,
    P = t.map((v, k) => [X(k), Y(v)]);
  const k = P.map((p, i) => {
      if (!i) return `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      const a = P[i - 1],
        m = (a[0] + p[0]) / 2;
      return `C${m.toFixed(1)} ${a[1].toFixed(1)} ${m.toFixed(1)} ${p[1].toFixed(1)} ${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
    }).join(''),
    hx = t.indexOf(Math.max(...t)),
    tx = t.indexOf(Math.min(...t)),
    an = x => Math.max(22, Math.min(328, x)),
    max = Math.max(1.5, ...J.map(i => h.snowfall[i] + h.rain[i]));
  return `<svg class="kurve" id="kurve" viewBox="0 0 350 158" role="img" aria-label="Temperatur über den Tag, von ${T(Math.min(...t))} bis ${T(Math.max(...t))}">${J.map((i, n) => (h.sunshine_duration[i] > 60 ? `<rect class="so" x="${(X(n) - 14.5).toFixed(1)}" y="8" width="14.700" height="5" opacity="${(0.25 + (0.75 * h.sunshine_duration[i]) / 3600).toFixed(2)}"/>` : '')).join('')}${lo < 0 && hi > 0 ? `<path class="null" d="M8 ${Y(0).toFixed(1)}H342"/>` : ''}${J.map(
    (i, n) => {
      const v = h.snowfall[i] + h.rain[i];
      return v >= 0.1
        ? `<rect class="${h.snowfall[i] >= h.rain[i] * 0.7 ? 'sn' : 're'}" x="${(X(n) - 4.5).toFixed(1)}" y="${(136 - (v / max) * 24).toFixed(1)}" width="9" height="${((v / max) * 24).toFixed(1)}" rx="2"/>`
        : '';
    },
  ).join(
    '',
  )}<path class="ln" d="${k}"/><text x="${an(X(hx))}" y="${(P[hx][1] - 8).toFixed(1)}" text-anchor="middle">${T(t[hx])}</text><text x="${an(X(tx))}" y="${(P[tx][1] + 18).toFixed(1)}" text-anchor="middle">${T(t[tx])}</text><g id="zeiger"></g>${[0, 6, 12, 18, 23].map(n => `<text class="ax" x="${X(n).toFixed(1)}" y="154" text-anchor="${n == 0 ? 'start' : n == 23 ? 'end' : 'middle'}">${n}</text>`).join('')}</svg>`;
}
export function kurveText() {
  const o = S.ww || 'inn',
    r = $('#std'),
    e = $('#stdt');
  if (!r || !e) return;
  const m = +r.value * 60,
    s = stunde(o, S.tag, m);
  if (!s) return;
  e.innerHTML = `${ico(s.code, r.value < 8 || r.value > 16)}<b>${T(s.t)}</b><span><strong>${r.value} Uhr</strong><small>gefühlt ${T(s.fe)}, Böen ${R(s.bo)}\u00a0km/h${s.sn >= 0.1 ? `, ${komma(s.sn)} cm Schnee` : s.re >= 0.1 ? `, ${komma(s.re)} mm Regen` : ''}</small></span>`;
  r.setAttribute('aria-valuetext', `${r.value} Uhr, ${T(s.t)}`);
  const z = $('#zeiger');
  if (z) z.innerHTML = `<path class="ze" d="M${(8 + (r.value / 23) * 334).toFixed(1)} 18V138"/>`;
}
export function live() {
  const d = S.tag,
    n = jetzt(),
    ws = ['inn', 'juf', 'and'].map(o => tagw(o, d)),
    z = (n, f) => `<tr><th scope="row">${n}</th>${ws.map(w => `<td>${w ? f(w) : '–'}</td>`).join('')}</tr>`,
    o = S.ww || 'inn',
    st = L?.stufe || 0;
  return (
    kopf(
      'Live',
      `${W ? `Wetter ${stand(W.stand)} aktualisiert.` : 'Noch kein Wetter geladen.'}${fehler.w ? ' Gerade keine Verbindung, du siehst den letzten Stand.' : ''}`,
      `<button class="rundk" data-neu aria-label="Neu laden">${I('neu')}</button>`,
    ) +
    tage() +
    `<div class="rand">
  <div class="filter" role="group" aria-label="Ort">${ORTE_W.map(([k, v]) => `<button data-ww="${k}" aria-pressed="${k == o}">${v}</button>`).join('')}</div>
  <div class="zwei"><div><section class="feld wetter"><div class="jetzt" id="stdt"></div>${verlauf(o, d)}${W?.o?.[o] ? `<input type="range" class="std" id="std" min="0" max="23" value="${d == n.tag ? (n.min / 60) | 0 : 12}" aria-label="Stunde">` : ''}<p class="klein leise">Gold: Sonnenschein. Blau: Schnee und Regen. Zieh am Regler, um die Stunde zu wählen.</p></section>
  <h2 id="lawinen">Lawinen im Avers</h2>${
    L
      ? `<div class="lawine">${skala(st)}<h3>Stufe ${st || '?'}${L.fein || ''} von 5${st ? ', ' + LW[st] : ''}</h3><p>${st >= 3 ? 'Bleib auf den gespurten Wegen. Auch von flachem Gelände aus kannst du Lawinen am Hang auslösen.' : 'Signalisierte Winterwege sind der richtige Ort. Abseits davon brauchst du Wissen und Ausrüstung.'}</p><p class="leise">${lStand()} Zuletzt nachgesehen ${stand(L.stand)}.</p></div>${
          L.reg
            ? `<table class="werte law"><tr><th scope="col">Gebiet</th><th scope="col">Stufe</th></tr>${[
                ['av', 'Avers'],
                ['sch', 'Schams'],
                ['rh', 'Rheinwald und Innerferrera'],
                ['dr', 'Dreibündenstein'],
                ['sb', 'San Bernardino'],
              ]
                .map(
                  ([k, n]) =>
                    `<tr><th scope="row">${k == 'av' ? `${n}<small>steht unten</small>` : `<button data-bul="${k}">${n}${I('rechts')}</button>`}</th><td>${L.reg[k] || '?'}</td></tr>`,
                )
                .join('')}</table>`
            : ''
        }${L.b ? bulletin('av', '') : ''}`
      : `<p>${lStand()}</p>`
  }<div class="liste">${reihe('data-lw=""', 'info', 'Lawinenwissen', 'Probleme, Stufen, Alarmzeichen, Notfall')}${rlink('https://whiterisk.ch/de/conditions', 'Ganzes Bulletin beim SLF')}</div>
  </div><div><h2>Nächste Postautos</h2><div class="segment" role="group" aria-label="Haltestelle">${['inn', 'jup', 'juf', 'and'].map(k => `<button data-halt="${k}" aria-pressed="${k == S.halt}">${ORT[k]}</button>`).join('')}</div><div id="tafel">${taf[S.halt] || '<p class="leise">Lade Abfahrten.</p>'}</div>
  <p class="klein leise">Mit dem Via Mia Pass fährst du gratis. Der letzte normale Bus ab Andeer fährt um 19:15. Danach kommt nur der Rufbus PubliCar Thusis, um 21:47, 22:47 und 23:47. Ins Avers fährt er nicht. Melde dich spätestens eine Stunde vorher an.</p><div class="liste">${rtel('rufbus', 'Rufbus anmelden', '0848 000 848, täglich 6 bis 24 Uhr')}${rlink('https://publicar.postauto.ch/products/publicarthusis/?locale=de', 'Rufbus online buchen', 'PubliCar Thusis', 'bus')}${rlink('https://www.sbb.ch/de', 'SBB-Fahrplan')}</div>
  <h2>Webcams</h2><div class="reihe" tabindex="0" aria-label="Webcams">${CAMS.map(cam).join('')}</div>
  <h2>Tal im Vergleich</h2><table class="werte"><tr><td></td><th scope="col">Dorf<small>1475 m</small></th><th scope="col">Juppa<small>2020 m</small></th><th scope="col">Andeer<small>985 m</small></th></tr>
  ${z('Tiefst', w => T(w.tmin))}${z('Höchst', w => T(w.tmax))}${z('Gefühlt', w => T(w.feel))}${z('Neuschnee', w => (w.snow24 < 0.5 ? 'keiner' : R(w.snow24) + ' cm'))}${z('Regen', w => (w.rain < 0.5 ? 'keiner' : R(w.rain) + ' mm'))}${z('Böen', w => R(w.gust) + ' km/h')}${z('Wolken', w => R(w.cloud) + ' %')}
  <tr><th scope="row">Sonne über Grat</th>${['inn', 'jup', 'and'].map(o => `<td>${uhr(fenster(o)[0])}<br>${uhr(fenster(o)[1])}</td>`).join('')}</tr></table>
  <p class="klein leise">«Gefühlt», Böen und Wolken gelten für 9 bis 16 Uhr. Die Sonnenzeiten sind aus dem Geländemodell von swisstopo berechnet, rund 15 Minuten genau, ohne Bäume und Häuser.</p>
  <h2 id="wege">Sind die Wege offen?</h2><div class="liste">${rlink('https://viamala.ch/informieren/aktuelles/wintersportberichte/avers.html', 'Bericht Avers', 'Winterwege, Schlittelbahn und Lifte')}${rlink('https://viamala.ch/informieren/aktuelles/wintersportberichte/schams.html', 'Bericht Schams')}${rlink('https://www.spluegen.ch/bergbahnen/status/', 'Bericht Splügen', 'Jeden Morgen ab 8 Uhr: Winterwege, Trails, Schlittelbahnen')}</div>
  <h2>So reist du</h2><div class="segment" role="group" aria-label="Verkehrsmittel"><button data-auto="0" aria-pressed="${!auto()}">Postauto</button><button data-auto="1" aria-pressed="${auto()}">Auto</button></div>
  <div class="liste">${reihe('data-cirqa', 'puls', 'Garmin Cirqa', ivKey() ? 'Verbunden, das Tagebuch füllt sich selbst' : 'Wege, Puls und Schlaf von selbst aufzeichnen')}${reihe('data-pass', 'info', 'Via Mia Pass', 'Was drinsteckt')}</div></div></div></div>`
  );
}
