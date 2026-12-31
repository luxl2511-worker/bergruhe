// Lawinenbulletin lesen und das Problem je Tour zeigen.
import { esc } from './kern.js';
import { WTL, jetzt, wtag } from './zeit.js';
import { weg } from './zustand.js';
import { L, lStand, ms, zeitWort } from './laden.js';
import { R } from './wetter.js';
import { LW, skala } from './lage.js';
import { I, rlink } from './teile.js';
import { wechselLawine } from './navi.js';
import { komma } from './tagebuch.js';
import { zeig } from './blatt.js';

/* ---------- Bulletin des SLF je Warnregion, Vergleich mit der Tour, Lawinenwissen ---------- */
// Warnregionen des SLF je Gebiet der App. Für eine Tour gilt HANG.r, aus der Spur und den amtlichen Grenzen gerechnet. Innerferrera gehört beim SLF zum Rheinwald
const RID = {
  av: ['CH-5233'],
  sch: ['CH-5222'],
  rh: ['CH-5223'],
  dr: ['CH-5122', 'CH-5221'],
  in: ['CH-5223'],
  sb: ['CH-6211'],
  br: ['CH-5122'],
  lz: ['CH-5221'],
  sv: ['CH-5232'],
  sf: ['CH-5214'],
  gl: ['CH-5221', 'CH-5214', 'CH-5222'],
  al: ['CH-5231'],
  ju: ['CH-7114'],
};
export const LP = {
  new_snow: 'Neuschnee',
  wind_slab: 'Triebschnee',
  persistent_weak_layers: 'Altschnee',
  wet_snow: 'Nassschnee',
  gliding_snow: 'Gleitschnee',
  cornices: 'Wechten',
};
const HIM = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'],
  HIML = ['Nord', 'Nordost', 'Ost', 'Südost', 'Süd', 'Südwest', 'West', 'Nordwest'];
// Der Text des SLF bleibt, wie er ist. Nur seine HTML-Zeichen werden zu Absätzen
const slfText = t =>
  String(t || '')
    .replace(/<br\s*\/?>|<\/(p|li|h\d)>|\n/g, '\n')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, '\u00a0')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .split('\n')
    .map(x => x.trim())
    .filter(Boolean);
const zitat = (titel, t) =>
  (x => (x.length ? `<h4>${titel}</h4><blockquote>${x.map(z => `<p>${esc(z)}</p>`).join('')}</blockquote>` : ''))(slfText(t));
const STF = { low: 1, moderate: 2, considerable: 3, high: 4, very_high: 5 };
function bulLesen(b) {
  const st = Math.max(0, ...(b.dangerRatings || []).map(x => STF[x.mainValue] || 0)),
    P = (b.avalancheProblems || []).filter(p => !/^(no_distinct|favourable)/.test(p.problemType));
  return {
    st,
    fein: { minus: '−', plus: '+' }[b.dangerRatings?.find(x => STF[x.mainValue] == st)?.customData?.CH?.subdivision] || '',
    aus: b.publicationTime,
    neu: b.nextUpdate,
    von: b.validTime?.startTime,
    bis: b.validTime?.endTime,
    p: P.map(p => ({
      t: p.problemType,
      l: p.elevation?.lowerBound,
      u: p.elevation?.upperBound,
      a: p.aspects?.length ? p.aspects.map(x => HIM.indexOf(x)).filter(i => i >= 0) : null,
      z: p.validTimePeriod,
    })),
    k: (t => t?.match(/ (an .*?)\.?$/)?.[1] || '')(P.map(p => p.customData?.CH?.coreZoneText).find(Boolean)),
    txt: [...new Set((b.avalancheProblems || []).map(p => p.comment).filter(Boolean))],
    sn: b.snowpackStructure?.comment || '',
    te: b.tendency?.[0]?.comment || '',
  };
}
export const bulAlle = B =>
  Object.fromEntries(
    [...new Set([...Object.values(RID), ...Object.values(HANG).map(h => h.r)].flat())]
      .map(i => [i, B.find(b => b.regions.some(r => r.regionID == i)), i])
      .filter(x => x[1])
      .map(([i, b]) => [i, { ...bulLesen(b), name: b.regions.find(r => r.regionID == i).name || '' }]),
  );
// Gondel zur Tanatzhöhi: oben dieselbe Runde, hinunter derselbe Winterweg
const SPURVON = { tanatz: 'tanatzfrueh' };
export const spurH = a => HANG[SPURVON[a?.id] || a?.gpx],
  regT = a => (x => (x?.length ? x : RID[a?.reg || 'av']))(spurH(a)?.r);
export const bul = k => (k && typeof k == 'object' ? regT(k) : RID[k || 'av']).map(i => L?.b?.[i]).filter(Boolean),
  bulAlt = b => ms(b.bis) <= Date.now();
const lpName = t => LP[t] || 'Anderes Problem',
  zahl = x => (/^\d+$/.test(x) ? +x : null);
// Zusammenhängender Bogen: "Südwest über Nord bis Südost"
function expo(a) {
  if (!a || a.length > 7) return 'alle Expositionen';
  const s = new Set(a),
    von = [...s].filter(i => !s.has((i + 7) % 8));
  return von
    .map(i => {
      let n = 0;
      while (s.has((i + n + 1) % 8)) n++;
      const e = (i + n) % 8;
      let m = (i + Math.round(n / 2)) % 8;
      if (m % 2 && n > 2) m = (m + 7) % 8;
      return n == 0 ? HIML[i] : n == 1 ? `${HIML[i]} und ${HIML[e]}` : `${HIML[i]} über ${HIML[m]} bis ${HIML[e]}`;
    })
    .join(', ');
}
const grenze = x => (zahl(x) != null ? `${x} m` : 'der Waldgrenze');
const hoehe = p =>
  p.l && p.u ? `zwischen ${grenze(p.l)} und ${grenze(p.u)}` : p.l ? `über ${grenze(p.l)}` : p.u ? `unter ${grenze(p.u)}` : 'in allen Höhen';
const wann = p => ({ earlier: ', am Vormittag', later: ', am Nachmittag' })[p.z] || '';
const rose = a => {
  const s = new Set(a || [0, 1, 2, 3, 4, 5, 6, 7]),
    q = (g, r) => `${(20 + r * Math.sin((g * Math.PI) / 180)).toFixed(1)} ${(20 - r * Math.cos((g * Math.PI) / 180)).toFixed(1)}`;
  return `<svg class="rose" viewBox="0 0 40 40" aria-hidden="true">${HIM.map((_, i) => `<path${s.has(i) ? ' class="an"' : ''} d="M20 20L${q(i * 45 - 21, 18)}A18 18 0 0 1 ${q(i * 45 + 21, 18)}Z"/>`).join('')}<path class="nord" d="M20 0v3"/></svg>`;
};
// Gleicher Bereich, gleiche Zeile
const gruppen = P => {
  const G = new Map();
  P.forEach(p => {
    const k = [p.l, p.u, p.a, p.z].join('|');
    G.has(k) ? G.get(k).push(p) : G.set(k, [p]);
  });
  return [...G.values()];
};
const probKnopf = t => `<button class="lpk" data-lw="${t}">${lpName(t)}${I('rechts')}</button>`;
const probZeile = (G, mehr = '') =>
  `<div class="lpz">${rose(G[0].a)}<div><div class="lps">${G.map(p => probKnopf(p.t)).join('')}</div><p>${expo(G[0].a)}, ${hoehe(G[0])}${wann(G[0])}</p>${mehr}</div></div>`;
/* Tour gegen Bulletin: HANG kommt aus tools/hang.py (Spur und Höhenmodell). 2 = im Bereich, 1 = am Rand (200 m oder ein Achtelkreis, so breit nennt das SLF den Grenzbereich), 0 = ausserhalb */
function trifft(H, p) {
  const lo = zahl(p.l),
    hi = zahl(p.u),
    A = new Set(p.a || [0, 1, 2, 3, 4, 5, 6, 7]),
    B = x => parseInt(x, 36) * 100;
  const in_ = (z, l, o, r) =>
    (A.has(z) || (r && (A.has((z + 1) % 8) || A.has((z + 7) % 8)))) &&
    (lo == null || o >= lo - (r ? 200 : 0)) &&
    (hi == null || l < hi + (r ? 200 : 0));
  let m = 0,
    n = 0,
    rand = 0;
  for (const [k, v] of Object.entries(H.e)) if (in_(+k[0], B(k[1]), B(k[1]), 0)) m += v;
  for (const s of H.s.split(',')) {
    const h = s.match(/.../g) || [];
    if (h.some(q => in_(+q[0], B(q[1]), B(q[2]), 0))) n++;
    else if (h.some(q => in_(+q[0], B(q[1]), B(q[2]), 1))) rand++;
  }
  return { k: n || m ? 2 : rand ? 1 : 0, m, km: n * 0.2 };
}
const kmT = x => (x < 1 ? `${R(x * 1000)} m` : `${komma(x)} km`);
function lageText(H, p) {
  if (!H) return '<p>Für diese Tour gibt es keine Spur, die App kann sie nicht vergleichen.</p>';
  const x = trifft(H, p),
    lo = zahl(p.l),
    hi = zahl(p.u);
  if (x.k == 2)
    return `<p><b>${x.m || lo == null || H.m[1] >= lo ? 'Diese Tour berührt den genannten Bereich.' : 'Über dieser Tour liegen Steilhänge im genannten Bereich.'}</b> Auf rund ${kmT(x.km || 0.2)} Weg liegen solche Hänge daneben oder darüber.${x.m ? ` ${kmT(x.m / 1000)} der Spur führen selbst durch so einen Hang.` : ''}</p>`;
  if (x.k == 1) return '<p><b>Diese Tour liegt am Rand des genannten Bereichs.</b> Seine Grenzen sind fliessend, zähl die Hänge dort dazu.</p>';
  return `<p><b>Diese Tour liegt ausserhalb des genannten Bereichs.</b> ${lo != null && H.m[1] < lo ? `Ihr höchster Punkt liegt auf ${H.m[1]} m. ` : hi != null && H.m[0] > hi ? `Ihr tiefster Punkt liegt auf ${H.m[0]} m. ` : ''}Das heisst nicht sicher: Laut SLF ist die Lage dort grundsätzlich ähnlich, nur günstiger.</p>`;
}
const tagVon = t => new Date(ms(t) - 6e4).toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' });
export function problem(a, d) {
  if (a.art == 'drin' || a.id == 'eis' || a.id == 'schneeschuh') return '';
  const B = bul(a),
    n = jetzt().tag,
    H = spurH(a),
    voll = `<button class="knopf" data-bul="tour:${a.id}">Ganzes Bulletin lesen</button>`;
  if (!B.length)
    return '<section class="lprob" data-prob><h2>Lawinenproblem</h2><p>Es ist kein Bulletin geladen. Welches Problem heute vorliegt, ist hier darum nicht bekannt.</p></section>';
  if (B.some(bulAlt))
    return `<section class="lprob" data-prob><h2>Lawinenproblem nicht aktuell</h2><p>Das letzte geladene Bulletin galt bis ${zeitWort(B[0].bis)}. Was heute gilt, weiss die App erst mit Netz.</p>${voll}</section>`;
  const fuer = tagVon(B[0].bis),
    kopf = d <= fuer && d >= n ? (d == n ? 'Lawinenproblem heute' : `Lawinenproblem am ${WTL[wtag(d)]}`) : `Lawinenproblem bis ${zeitWort(B[0].bis)}`;
  return `<section class="lprob" data-prob><h2>${kopf}</h2>${d > fuer ? `<p class="leise">Für ${WTL[wtag(d)]} gibt es noch keine Ausgabe. So ist es bis dahin:</p>` : ''}${B.map(
    b =>
      `<h3>Warnregion ${esc(b.name)}</h3>${
        b.p.length
          ? gruppen(b.p)
              .map(G => probZeile(G, lageText(H, G[0])))
              .join('')
          : '<p>Das SLF weist kein ausgeprägtes Lawinenproblem aus. Lawinen sind trotzdem möglich.</p>'
      }`,
  ).join(
    '',
  )}<p class="klein leise">Verglichen mit den Hängen von 30 bis 50 Grad bis 400 m neben und über der Spur, aus dem Höhenmodell. Grosse Lawinen kommen weiter. Das ist eine Auskunft und keine Freigabe.</p>${voll}</section>`;
}
export function bulletin(k, h = 'h3') {
  const B = bul(k);
  if (!B.length) return `<p>${lStand()}</p>`;
  return B.map(b => {
    const alt = bulAlt(b);
    return `<section class="bul">${h ? `<${h}>${esc(b.name)}</${h}>` : ''}${alt ? `<div class="hinweis gelb"><b>Abgelaufen</b><p>Dieses Bulletin galt bis ${zeitWort(b.bis)}. Lies es nur noch als Rückblick.</p></div>` : h ? skala(b.st) : ''}${h || alt ? `<p><b>${alt ? 'Damals ' : ''}Stufe ${b.st || '?'}${b.fein} von 5${b.st ? ', ' + LW[b.st] : ''}</b></p><p class="leise">Ausgabe ${zeitWort(b.aus)}, ${alt ? 'galt' : 'gilt'} bis ${zeitWort(b.bis)}.${!alt && ms(b.neu) > Date.now() ? ` Nächste Ausgabe ${zeitWort(b.neu)}.` : ''}</p>` : ''}
  <h4>${alt ? 'Damals gemeldete Probleme' : b.p.length > 1 ? 'Lawinenprobleme' : 'Lawinenproblem'}</h4>${
    b.p.length
      ? gruppen(b.p)
          .map(G => probZeile(G))
          .join('')
      : '<p>Kein ausgeprägtes Lawinenproblem. Lawinen sind trotzdem möglich.</p>'
  }
  ${zitat('Gefahrenbeschrieb', b.txt.join('\n'))}${zitat('Schneedecke', b.sn)}${zitat('Ausblick', b.te)}<p class="klein leise">Text in den Kästen: <a href="https://whiterisk.ch/de/conditions" target="_blank" rel="noopener">WSL-Institut für Schnee- und Lawinenforschung SLF</a>, unverändert.</p></section>`;
  }).join('');
}
export const probKurz = () => {
  const b = bul('av')[0];
  return b && !bulAlt(b) && b.p.length ? b.p.map(p => lpName(p.t)).join(', ') + '. ' : '';
};
// Bulletin und Wissen sind zwei Ansichten. gebiet: ein Gebiet aus RID oder 'tour:' mit der Tour
export const gebietVon = k => (k.startsWith('tour:') ? weg(k.slice(5)) : k);
export function bulBlatt(k) {
  zeig(
    { art: 'lawine', id: k },
    `${wechselLawine(k, false)}<h1>Lawinenbulletin</h1>${bulletin(gebietVon(k), 'h2')}<div class="liste">${rlink('https://whiterisk.ch/de/conditions', 'Ganzes Bulletin beim SLF')}</div>`,
  );
}
