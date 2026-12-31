// Tab Heute.
import { ABENDUEBUNG, CAMS, PLAN, TAGE, UEBUNG, WEGE } from './inhalt.js';
import { LS } from './kern.js';
import { WTL, jetzt, kommt, typ, vorbei, wtag, zuMin } from './zeit.js';
import { S, auto, nah, weg } from './zustand.js';
import { L, W, fehler, lAlt, lStand, stand } from './laden.js';
import { himmel } from './wetter.js';
import { LW, ampel, lstufe, skala } from './lage.js';
import { klein1, lGilt, planbar, punkte, warum, zweite } from './regeln.js';
import { AB, anfahrt, dz, fruehText, nurFrueh, wach } from './fahrt.js';
import { abend, ablauf, achtung, plan, start, vorschlag } from './plan.js';
import { I, kurzN, mini, rega, reihe } from './teile.js';
import { leihText, mitSchuh } from './ausruestung.js';
import { kann3d } from './karte3d.js';
import { poster } from './bilder.js';
import { kartenDa, ladZeile } from './paket.js';
import { probKurz } from './bulletin.js';
import { TB, gaenge, tagebuch } from './tagebuch.js';
import { NATUR } from './arten.js';
import { dunkelZeilen } from './abend.js';
import { fakten, marken } from './tourkarte.js';
import { band } from './sonnenband.js';
import { buehne } from './buehne.js';
import { cam } from './live.js';
import { kleinT } from './tourgruppen.js';
import { rueck } from './uebung.js';

/* Heute */
export function schrittListe(id, d) {
  const x = document.createElement('ol');
  x.innerHTML = ablauf(id, d);
  x.querySelectorAll('.res,.verp').forEach(e => e.remove());
  return [...x.querySelectorAll('li')]
    .filter(l => /^\d\d:/.test(l.querySelector('time').textContent))
    .map(l => ({
      t: l.querySelector('time').textContent,
      txt: l.querySelector('div').textContent.replace(/ ?Beim Umsteigen.*/, ''),
      bus: !!l.querySelector('.bus'),
      nun: l.className == 'nun',
    }));
}
function naechster(id, d) {
  const n = jetzt();
  if (d != n.tag) return '';
  const A = schrittListe(id, d),
    kurz = x => x.txt.split(/, an \d|\. /)[0],
    j = A.find(s => s.nun),
    x = A.find(s => zuMin(s.t) > n.min);
  if (!x && !j) return '';
  const r = x ? zuMin(x.t) - n.min : 999,
    an = x => (m => (m ? ', Ankunft ' + m[1] : ''))(x.txt.match(/an (\d\d:\d\d)/));
  if (j && r > 30)
    return `<section class="naechst"><p>Jetzt</p><h2>${kurz(j)}</h2><p class="leise">${x ? `Ab ${x.t}: ${kurz(x)}` : `Unterwegs${an(j)}`}</p></section>`;
  return `<section class="naechst"><p>${r < 60 ? `In ${r} Minute${r == 1 ? '' : 'n'}` : `Um ${x.t} Uhr`}</p><h2>${kurz(x)}</h2>${x.bus ? `<p class="leise">${x.t} Uhr${an(x)}</p>` : ''}</section>`;
}
const dauerK = m => (m < 60 ? `${m} min` : `${(m / 60) | 0} h${m % 60 ? ` ${String(m % 60).padStart(2, '0')}` : ''}`),
  dauerL = m => [m >= 60 && `${(m / 60) | 0} ${m < 120 ? 'Stunde' : 'Stunden'}`, m % 60 && `${m % 60} Minuten`].filter(Boolean).join(' ');
// Nur Symbol und Zeit, der Rest steht für Screenreader da
export const anf = a => {
  const x = anfahrt(a, S.tag);
  return x
    ? `<span class="anf"><span>${I('auto')}<span class="nur">Mit dem Auto${x.o == 'spu' ? ' und der Bergbahn' : ''} ${dauerL(x.auto)}. </span><span aria-hidden="true">${dauerK(x.auto)}</span></span><span>${I('bus')}<span class="nur">Mit Bus und Bahn ${x.bus == null ? 'an diesem Tag keine Verbindung' : dauerL(x.bus)}. </span><span aria-hidden="true">${x.bus == null ? '–' : dauerK(x.bus)}</span></span>${x.bahn ? '<span>+ Bahn</span>' : ''}</span>`
    : '';
};
const schild = a => `<button class="schild" data-weg="${a.id}"><b>${a.name}</b><span>${fakten(a).join(', ')}</span>${anf(a)}</button>`;
export const schlaf = (id, d) =>
  (PLAN[id + 'So'] || PLAN[id + 'Sp']) && typ(dz(d)) == 'wk' && !nurFrueh(id, d)
    ? `<div class="segment" role="group" aria-label="Startzeit"><button data-frueh="0" aria-pressed="${!wach(d)}">Nach dem Frühstück</button><button data-frueh="1" aria-pressed="${wach(d)}">Früh los</button></div>`
    : '';
export const fruehRuf = (id, d) =>
  nurFrueh(id, d)
    ? `<p class="acht">${fruehText(id, d)}.</p>`
    : ['obergada', 'tanatzfrueh'].includes(id) && !wach(d) && !auto()
      ? typ(dz(d)) == 'wk'
        ? `<p class="acht">Den Sonnenaufgang siehst du nur mit «Früh los» beim Tagesablauf. Dann fährt der Bus um ${id == 'obergada' ? '07:20' : '07:03'}, vor dem Frühstück ab 8 Uhr.</p>`
        : '<p class="acht">An diesem Tag fährt kein Bus früh genug für den Sonnenaufgang.</p>'
      : '';
// Was mit frühem Start zusätzlich ginge, höchstens eine Tour
function fruehTipp(d) {
  if (wach(d) || d <= jetzt().tag || !TAGE.slice(1, 6).includes(d) || !W) return '';
  const t = LS.get('fruehT', {}),
    c = weg(vorschlag(d));
  LS.set('fruehT', { ...t, [d]: true });
  let x;
  try {
    x = WEGE.filter(a => a.haupt && nurFrueh(a.id, d) && a.id != c?.id && planbar(a, d))
      .map(a => [a, punkte(a, d)])
      .sort((p, q) => q[1] - p[1])[0];
  } finally {
    LS.set('fruehT', t);
  }
  return x && c && x[1] > punkte(c, d) - 0.5 && x[1] > 4
    ? `<div class="liste">${reihe(`data-weg="${x[0].id}"`, 'uhr', 'Lieber früh los?', `${kurzN(x[0])}${mitSchuh(x[0]) ? ' mit Schneeschuhen' : ''}. ${fruehText(x[0].id, d)}`)}</div>`
    : '';
}
const kleinZeile = () => reihe('data-klein', 'weg', 'Kleine Wege ab Haustür', kleinT());
function wecker(d) {
  const m = nah(d, 1);
  if (!m || m == TAGE[6]) return '';
  const z = start(vorschlag(m), m);
  const wo = d == jetzt().tag ? 'Morgen' : 'Am ' + WTL[wtag(m)];
  return z && z >= AB
    ? `<div class="zeile fest">${I('uhr')}<span><b>${wo} ausschlafen</b><small>Frühstück ab 08:00, los geht es um ${z}: ${kurzN(weg(vorschlag(m)))}.</small></span></div>`
    : z
      ? `<div class="zeile fest">${I('uhr')}<span><b>${wo} früh raus</b><small>${auto() ? 'Abfahrt' : 'Bus'} um ${z}, ${kurzN(weg(vorschlag(m)))}. Das ist vor dem Frühstück ab 08:00.</small></span></div>`
      : '';
}
export const abendT = d =>
  d == jetzt().tag
    ? abend(d)
    : abend(d).map(t =>
        t.replace(/^Heute schliesst die Alpenrose/, `Die Alpenrose schliesst am ${WTL[wtag(d)]}`).replace(/\bheute\b/g, `am ${WTL[wtag(d)]}`),
      );
const lawZeile = () =>
  `<button class="zeile law" data-tab="live" data-ziel="lawinen">${L && !lAlt() ? skala(L.stufe) : I('info')}<span><b>${L ? `Lawinenstufe ${L.stufe || '?'}${L.fein || ''} im Avers${L.stufe ? ', ' + LW[L.stufe] : ''}` : 'Noch kein Lawinenbulletin'}</b><small>${probKurz()}${lStand()}</small></span>${I('rechts')}</button>`;
// Welche Touren unter Heute stehen. Der Tab Touren lässt genau diese weg. An Reisetagen gibt es keine Top-Tour, am letzten Tag nur die zweite
export const obenIds = d => [weg(vorschlag(d))?.id, (weg(vorschlag(d)) || d == TAGE[6]) && zweite(d)?.id].filter(Boolean);
const stufeZ = (a, d) =>
  a.art == 'drin'
    ? ''
    : `<small class="stufe">${lAlt() || !lstufe(a) ? 'Lawinenstufe nicht bekannt' : lGilt(d) ? 'Lawinenstufe ' + lstufe(a) : `Lawinenstufe zuletzt ${lstufe(a)}`}</small>`;
// Die zweite Empfehlung, mit einem Satz warum
function zweitK(d, kn) {
  const z = zweite(d),
    a = z && weg(z.id);
  if (!a) return '';
  return `<h3 class="alt">Alternative</h3><div class="touren" data-alt="${a.id}"><article class="weg"><button class="schild" data-weg="${a.id}"${d != S.tag ? ` data-am="${d}"` : ''}>${mini(a)}<span><b>${a.name}</b><small>${fakten(a).join(', ')}</small>${anf(a)}${stufeZ(a, d)}${marken(a, 1)}</span></button></article></div><p class="leise"><b>Darum:</b> ${z.g} ${d == TAGE[6] ? '' : warum(a, d)}</p>${kn && d != TAGE[6] ? `<button class="knopf" data-pin="${a.id}">Lieber das einplanen</button>` : ''}`;
}
// Vorschau auf morgen: jeden Tag neu gerechnet, abends steht sie oben
function morgen(d) {
  const n = jetzt(),
    m = nah(d, 1),
    a = m && weg(vorschlag(m));
  if (d != n.tag || !a) return '';
  return `<h2>Vorschlag für morgen</h2><div class="touren">${`<article class="weg"><button class="schild" data-tag="${m}" data-hoch>${mini(a)}<span><b>${a.name}</b><small>${fakten(a).join(', ')}</small>${anf(a)}${stufeZ(a, m)}${marken(a, 1)}</span></button></article>`}</div><p class="leise"><b>Darum:</b> ${klein1(warum(a, m))} ${(z => (z ? `Los geht es um ${z}${z >= AB ? ', nach dem Frühstück' : ''}.` : ''))(start(a.id, m))}${(z => (z?.id == a.id && weg(z.von) ? ` Vorher stand hier: ${kurzN(weg(z.von))}.` : ''))(LS.get('zuletzt', {})[m])}</p>${zweitK(m)}${fruehTipp(m)}`;
}
export function heute() {
  const d = S.tag,
    id = vorschlag(d),
    a = weg(id),
    n = jetzt(),
    ab = abendT(d),
    u = UEBUNG[ABENDUEBUNG[d]],
    sun = W?.o?.inn?.d,
    i = sun ? sun.time.indexOf(d) : -1;
  let o = buehne(d) + '<div class="rand">';
  if (Math.max(L?.stufe || 0, L?.reg?.in || 0) >= 4 && !lAlt())
    o += `<div class="hinweis rot"><b>Lawinenstufe ${L.stufe >= 4 ? L.stufe + ' im Avers' : L.reg.in + ' in Innerferrera'}</b><p>Bleib im Dorf oder in Andeer. Frag beim Frühstück, ob die Strasse offen ist.</p></div>`;
  o += naechster(id, d);
  if (!kommt() && !vorbei())
    o += `<div class="liste">${reihe(kann3d() ? 'data-berg="hier:"' : 'data-flachort', 'karte', 'Wo bin ich', kartenDa() ? 'Karte mit allen Wegen, auch ohne Netz' : 'Karte mit allen Wegen')}${kann3d() && !kartenDa() ? ladZeile() : ''}${lawZeile()}</div>`;
  const spaet = d == n.tag && n.min >= 1080,
    los = d == n.tag && !!a && (p => p && zuMin(p.z) <= n.min)(plan(id, d).S.find(x => x.z)),
    kopfT = o;
  o = '';
  if (a)
    o += `<h2>${d == n.tag ? 'Top-Tour für heute' : 'Top-Tour für ' + WTL[wtag(d)]}</h2><article class="tour" data-top="${a.id}">${poster(a)}${schild(a)}${stufeZ(a, d)}${band(id)}${marken(a)}<p>${a.kurz}</p>${mitSchuh(a) ? `<p>${leihText(a)}</p>` : ''}<p class="leise"><b>Darum:</b> ${klein1(warum(a, d))}</p>${fruehRuf(id, d)}${(x => (x ? `<p class="acht" data-acht>${x}</p>` : ''))(achtung(a, d))}</article>${a.frei || lstufe(a) >= 3 ? ampel(a, d) : ''}${zweitK(d, 1)}<h2>${d == n.tag ? 'Dein Tag' : 'Dein ' + WTL[wtag(d)]}</h2><p class="leise">${a.name}</p>${ablauf(id, d)}${los ? '' : schlaf(id, d)}${fruehTipp(d)}<div class="tasten"><button class="knopf voll" data-weg="${id}">Weg und Hinweise</button></div><div class="liste">${reihe('data-rangl', 'weg', 'Weitere Touren', `Nach Eignung für ${WTL[wtag(d)]} geordnet`)}${a.art == 'drin' ? '' : rega()}</div>`;
  else
    o += `<h2>${id == 'anreise' ? 'Ankommen, sonst nichts' : 'Langsam wieder hinunter'}</h2>${ablauf(id, d)}${id == 'anreise' && !auto() ? `<p class="leise">Von Chur fährst du über Thusis nach Innerferrera, zum Beispiel 12:08 ab, 13:15 an. Der letzte normale Kurs kommt um 19:33 Uhr an.</p>` : ''}${id == 'abreise' ? zweitK(d) + rueck() : ''}`;
  o += `<div class="liste">${reihe(`data-kal="${d}"`, 'tag', 'In den Kalender', 'Das Handy meldet sich 15 Minuten vor jedem Bus')}${d == TAGE[6] ? '' : kleinZeile()}${NATUR[id] ? reihe(`data-natur="${id}"`, 'fern', 'Fernglas und Kamera', 'Was du auf dieser Tour sehen kannst') : reihe('data-tiere', 'fern', 'Tiere und Fotos', 'Wo du beobachten kannst')}</div>
`;
  const tagT = o;
  o = `<h2>Am Abend</h2><div class="liste abend"><div class="zeile fest">${I('essen')}<span><b>${ab[0]}</b><small>${ab[1]}</small></span></div>${dunkelZeilen(d)}${wecker(d)}<button class="zeile" data-ueb="${ABENDUEBUNG[d]}">${I('mond')}<span><b>${u[0]}, ${u[1]} Minuten</b><small>${d == TAGE[1] || d == TAGE[3] ? himmel(d).replace('Heute Nacht wird es', 'In der Nacht wird es').replace('reisst heute vielleicht', 'reisst vielleicht').replace('Heute verdecken', 'Am Abend verdecken') : u[2].match(/^[^.]*\.?/)[0]}</small></span>${I('rechts')}</button></div>`;
  const mor = morgen(d);
  o = kopfT + (spaet ? mor + o + tagT : tagT + o + mor); // abends zählt zuerst, was noch kommt
  if (gaenge(d).length || TB.daten?.w?.[d]) o += `<h2>Aufgezeichnet</h2>${tagebuch(d)}`;
  o += `<h2>Gerade in Juppa</h2>${cam(CAMS[2])}<p class="klein leise">${i >= 0 ? `Sonnenaufgang ${sun.sunrise[i].slice(11)}, Untergang ${sun.sunset[i].slice(11)} Uhr. Hinter den Bergen wird es früher dunkel. ` : ''}${W ? `Wetter von Open-Meteo, Stand ${stand(W.stand)}.` : 'Noch kein Wetter geladen.'}${fehler.w ? ' Gerade keine Verbindung.' : ''}</p>`;
  return o + '</div>';
}
