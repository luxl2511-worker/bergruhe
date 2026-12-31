// Welche Tour an welchem Tag möglich ist und welche zwei die App vorschlägt.
import { PLAN, TAGE, WEGE } from './inhalt.js';
import { LS } from './kern.js';
import { WTL, jetzt, typ, wtag, zuMin } from './zeit.js';
import { auto, nah, weg } from './zustand.js';
import { L, W, lAlt } from './laden.js';
import { R, T, tagw } from './wetter.js';
import { lstufe, offi, ortOk } from './lage.js';
import { nurFrueh, wach } from './fahrt.js';
import { plan } from './plan.js';
import { mitSchuh } from './ausruestung.js';

/* ---------- Schnee und Lawinen je Tag ---------- */
// Neuschnee der 48 Stunden bis zum Abend des Tages, am Ort der Tour
function in48(o, d, k) {
  const h = W?.o?.[o]?.h;
  if (!h) return [];
  const e = h.time.findIndex(t => t.startsWith(d + 'T16'));
  return e < 0 ? [] : h[k].slice(Math.max(0, e - 47), e + 1).map(v => v || 0);
}
const neu48 = (o, d) => in48(o, d, 'snowfall').reduce((p, q) => p + q, 0);
// Viel Neuschnee oder Sturm: die Gefahr kann steigen. Das ist ein Hinweis, keine erfundene Stufe
const steigt = (a, d) => {
  const n = neu48(a.wx, d);
  return n >= 30 || (n >= 15 && Math.max(...in48(a.wx, d, 'wind_gusts_10m')) >= 50);
};
export const lGilt = d => !lAlt() && new Date(L.bis).toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' }) >= d;
export const eigen = () => LS.get('schuhe', false);
// Bahn steht: selbst gemeldet für diesen Tag, oder Böen ab 60 km/h oben (eigene Grenze)
export const bahnSteht = (a, d) => !!BAHN[a.id] && ((LS.get('steht', {})[d] || []).includes(BAHN[a.id]) || (tagw(a.wx, d)?.gust || 0) >= 60);
// Satzanfang klein, ausser es ist ein Hauptwort
export const klein1 = t => (/^(Sonne|Regen|Ruhe|Schnee|Wind|Sturm|Nebel|Wolken)/.test(t) ? t : t[0].toLowerCase() + t.slice(1));
// bis: höchste Lawinenstufe, bei der die App diese Tour noch vorschlägt
// Harte Regeln: was hier false ist, schlägt die App nie von selbst vor. Nur offizielle Touren, amtliche Sperren und Wildruhezonen gelten immer
export function planbar(a, d) {
  if (a.art == 'drin') return true;
  if (!offi(a) || a.id == 'eis' || a.id == 'schneeschuh' || a.zone) return false;
  if (a.nurAuto && !auto()) return false;
  const s = lstufe(a);
  if (nurFrueh(a.id, d) && !wach(d)) return false;
  if (PLAN[a.id] && !plan(a.id, d, null).ok) return false; // die Zeit reicht an diesem Tag nicht
  if (bahnSteht(a, d)) return false;
  if (s >= 4 || (a.bis && s > a.bis)) return false;
  if (a.frei) {
    if (lAlt() || !s || steigt(a, d) || !ortOk(a, d)) return false;
    const w = tagw(a.wx, d);
    if (a.g == 'gipfel' && (!w || w.cloud > 60 || w.gust > 45 || w.snow >= 2)) return false;
  } // Bergtouren ohne Tafeln nur mit Bulletin und bei gutem Wetter
  if (mitSchuh(a) && !eigen() && !['mutta', 'spl', 'sbe', 'mark', 'chw'].includes(a.leih)) return false;
  return true;
}

/* ---------- Vorschlag ---------- */
export function punkte(a, d) {
  const w = tagw(a.wx, d);
  let p =
    {
      dreib: 4.3,
      pradasch: 4.2,
      sanb: 4.1,
      libi: 4.4,
      avers: 4.2,
      tanatzfrueh: 4.1,
      rhein: 3.7,
      panell: 3.5,
      furestin: 3.8,
      eravedra: 3.9,
      sporz: 3.4,
      spundis: 3.3,
      roggi: 3.4,
      tenna: 3,
      feldisrund: 3.8,
      sarnrund: 3.8,
      glaserrund: 3.6,
      tguma: 3.8,
      guggernuell: 3.8,
      darlux: 3.9,
      grosshorn: 4.4,
      huereli: 4,
      grimsla: 3.9,
      hoejabuel: 3.7,
      boedagrat: 3.6,
      rappalohn: 4,
      zwoelfi: 4.1,
      chlin: 3.7,
      praezer: 3.9,
      juferalp: 3.1,
      sufersee: 3.3,
      dorfwald: 2.4,
      faller: 3.6,
      dumagns: 3.3,
      meltger: 3.5,
      glaser: 3.8,
      suossa: 3.3,
      schams: 3.4,
      bergalga: 3.4,
      juf: 3,
      tanatz: 2.8,
      cap: 3.3,
      dorftag: 0.3,
      wald: 2.6,
      kehren: 2.7,
      niemet: 3,
      lavenzug: 2.7,
      bad: 2.4,
      schlitten: 2.1,
    }[a.id] ?? 1;
  if (a.lang && d == '2026-12-31') p -= 0.6;
  const ruhetag = [1, 2].includes(wtag(d));
  if (a.id == 'schlitten' && typ(d) == 'wk') p -= 1.2;
  if (a.id == 'wald' && ruhetag) p -= 1;
  if (a.id == 'bad' && d == '2026-12-31') p -= 0.6;
  if (!w) return p;
  const s = 1 - w.cloud / 100;
  if (a.art == 'offen')
    p +=
      (a.lang ? 6 : a.id == 'bergalga' ? 5 : 4) * s -
      Math.max(0, w.gust - 28) / (a.id == 'bergalga' ? 4 : 5) -
      w.snow * 0.5 -
      w.rain * 0.8 -
      Math.max(0, -14 - w.feel) * 0.25;
  if (a.art == 'wald') p += 1.2 * s + Math.min(w.snow, 4) * 0.5 - w.rain * 0.7 - Math.max(0, w.gust - 50) / 6;
  if (a.art == 'schnee') p += 1.5 * s + Math.min(w.snow24, 6) * 0.25 - w.rain - Math.max(0, w.gust - 45) / 8;
  if (a.art == 'drin') p += 3 * (1 - s) + Math.min(w.rain + w.snow, 5) * 0.35 + Math.max(0, w.gust - 45) / 15;
  if (a.art != 'drin') {
    const n = neu48(a.wx, d);
    if (steigt(a, d)) p -= a.art == 'offen' || mitSchuh(a) ? 3 : 1;
    if (mitSchuh(a) && !eigen() && d == '2027-01-01') p -= 1; // am Neujahrstag ist offen, ob der Verleih da ist
    if (mitSchuh(a)) p += w.depth < 0.25 ? -5 : Math.min(n, 20) * 0.05;
    else p -= Math.min(Math.max(0, n - 5), 40) * 0.06; // frischer Schnee: gut für Schneeschuhe, Winterwege sind dann noch nicht gespurt
    if (a.id == 'schlitten' && w.depth < 0.2) p -= 3;
  }
  if (lstufe(a) >= 3 && !lAlt()) p -= (a.st30 || 0) * 0.12 + (a.id == 'meltger' ? 1 : 0); // bei Stufe 3 gewinnt das flachere Gelände
  // Bergtouren nur bei gutem Wetter von selbst einplanen
  if (a.g == 'gipfel') p -= Math.max(0, w.cloud - 40) / 12 + Math.min(w.snow24, 20) * 0.6;
  return p;
}
let vm = {};
export function verteile() {
  const k = JSON.stringify([
    jetzt().tag,
    LS.get('pin', {}),
    LS.get('gemerkt', {}),
    W?.stand,
    L?.stand,
    lAlt(),
    auto(),
    LS.get('fruehT', {}),
    eigen(),
    LS.get('steht', {}),
    LS.get('termin', {}),
  ]);
  if (vm.k != k) vm = { k, r: verteile1() };
  return vm.r;
}
function verteile1() {
  const voll = TAGE.slice(1, 6),
    pin = { ...LS.get('pin', {}) },
    j = jetzt().tag,
    H = WEGE.filter(w => w.haupt),
    gemerkt = LS.get('gemerkt', {});
  voll.forEach(d => {
    if (d <= j && gemerkt[d] && !pin[d] && weg(gemerkt[d]) && (d < j || jetzt().min >= 960 || planbar(weg(gemerkt[d]), d))) pin[d] = gemerkt[d];
  });
  const frei = voll.filter(d => !pin[d]),
    da = new Set(Object.values(pin)),
    grp = new Set([...da].map(x => weg(x)?.grp).filter(Boolean));
  let best = -1e9,
    erg = {};
  // Der Vorschlag für morgen springt nicht wegen Kleinigkeiten um. Der Avers-Tag am 28.12. ist mit dem Nutzer abgesprochen
  const zul = LS.get('zuletzt', { '2026-12-28': { id: 'avers' } }),
    mo = nah(j, 1);
  const P = Object.fromEntries(frei.map(d => [d, Object.fromEntries(H.map(a => [a.id, punkte(a, d) + (zul[d]?.id == a.id ? 1 : 0)]))]));
  // je Tag nur die besten durchspielen, dazu immer drei kürzere, sonst rechnet ein Handy zu lange
  const C = Object.fromEntries(
      frei.map(d => {
        const x = H.filter(a => (a.mehrfach || !da.has(a.id)) && !(a.grp && grp.has(a.grp)) && planbar(a, d)).sort((a, b) => P[d][b.id] - P[d][a.id]);
        return [
          d,
          x.filter(
            (a, i) => i < 6 || a.mehrfach || (mitSchuh(a) && x.filter(mitSchuh).indexOf(a) < 4) || (!a.lang && x.filter(b => !b.lang).indexOf(a) < 3),
          ),
        ];
      }),
    ),
    schuhDa = [...da].some(x => weg(x) && mitSchuh(weg(x)));
  const rest = frei.map((_, i) => frei.slice(i).reduce((p, d) => p + Math.max(0, ...C[d].map(a => P[d][a.id])), 2.5)); // mehr ist ab hier nicht zu holen
  (function geh(i, ges, m) {
    if (i < frei.length && ges + rest[i] <= best) return;
    if (i == frei.length) {
      if (ges > best) {
        best = ges;
        erg = { ...m };
      }
      return;
    }
    const d = frei[i],
      vor = m[nah(d, -1)] || pin[nah(d, -1)],
      nach = pin[nah(d, 1)],
      mg = Object.values(m);
    for (const a of C[d]) {
      if ((mg.includes(a.id) && !a.mehrfach) || (a.grp && mg.some(x => weg(x).grp == a.grp))) continue;
      const v = weg(vor)?.lang,
        n = weg(nach)?.lang,
        hart = a.lang ? (v ? 1 : 0) + (n ? 1 : 0) + (v && (n || weg(m[nah(d, -2)] || pin[nah(d, -2)])?.lang) ? 4 : 0) : 0;
      m[d] = a.id;
      const neu = mitSchuh(a) && !schuhDa && !mg.some(x => mitSchuh(weg(x))) ? Math.max(0, Math.min(2.5, (P[d][a.id] - 3) * 0.4)) : 0;
      geh(i + 1, ges + P[d][a.id] - hart + neu, m); // einmal Schneeschuhe gehört zur Reise, wenn der Tag passt
      delete m[d];
    }
  })(0, 0, {});
  const r = { ...pin, ...erg };
  if (voll.includes(j) && r[j] && W && !gemerkt[j]) LS.set('gemerkt', { ...gemerkt, [j]: r[j] });
  if (mo && r[mo] && W && zul[mo]?.id != r[mo]) LS.set('zuletzt', { ...zul, [mo]: { id: r[mo], von: zul[mo]?.id } });
  return r;
}
// Zweite Empfehlung je Tag: anderes Tal, kürzer oder im Schutz, nie an derselben Bahn, möglichst keine Tour, die an einem anderen Tag oben steht
export const BAHN = {
  pradasch: 'prad',
  grattguma: 'sarn',
  tanatz: 'tan',
  tanatzfrueh: 'tan',
  rodel: 'tan',
  guggernuell: 'tan',
  dreib: 'mutta',
  fulhorn: 'mutta',
  feldisrund: 'mutta',
  sarnrund: 'sarn',
  tguma: 'sarn',
  darlux: 'darlux',
  spundis: 'bram',
  eravedra: 'roth',
};
export const TAL = {
    av: 'Avers',
    fe: 'Val Ferrera',
    sch: 'Schams',
    rh: 'Rheinwald',
    dr: 'Domleschg',
    sb: 'San Bernardino',
    br: 'Chur',
    lz: 'Lenzerheide',
    sv: 'Oberhalbstein',
    sf: 'Safiental',
    gl: 'Heinzenberg',
    al: 'Albulatal',
    ju: 'Julier',
  },
  tal = a => (a.reg == 'in' ? 'fe' : a.reg || (['inn', 'aus'].includes(a.ort) ? 'fe' : a.ort == 'and' ? 'sch' : 'av'));
const rau = (a, d) => {
  const w = tagw(a.wx, d);
  return !!w && (w.gust >= 40 || w.cloud >= 75 || w.snow >= 2);
};
function anders(t, a, d) {
  if (a.id == t.id || (a.grp && a.grp == t.grp) || (BAHN[a.id] && BAHN[a.id] == BAHN[t.id])) return '';
  if (t.art == 'offen' && rau(t, d) && a.art != 'offen')
    return a.art == 'drin' ? 'Drinnen, falls es oben zu rau ist.' : 'Im Wald, falls es oben zu rau ist.';
  if (tal(a) != tal(t)) return `Anderes Tal: ${TAL[tal(a)]} statt ${TAL[tal(t)]}.`;
  if (t.lang && !a.lang) return `Kürzer: ${a.zeit} statt ${t.zeit}.`;
  return t.art == 'drin' && a.art == 'drin' && a.ort != t.ort ? 'Auch bei jedem Wetter möglich.' : '';
}
export const geht = (a, d) => {
  if (!PLAN[a.id]) return a.art == 'drin';
  const n = jetzt(),
    p = plan(a.id, d),
    b = p.S.find(x => x.z);
  return p.ok && (d != n.tag || (a.art == 'drin' && a.ort == 'inn') || (!!b && zuMin(b.z) >= n.min));
};
let am = {};
function alternativen() {
  const V = verteile(),
    n = jetzt(),
    k = JSON.stringify([vm.k, n.tag, (n.min / 10) | 0]);
  if (am.k == k) return am.r;
  const r = {},
    oben = Object.values(V);
  for (const d of TAGE.slice(1, 6)) {
    const t = weg(V[d]);
    if (!t) continue;
    const weit = Object.values(r).map(x => x.id);
    const X = WEGE.filter(a => a.id != 'kino' && a.id != t.id && planbar(a, d))
      .map(a => {
        const g = anders(t, a, d);
        return {
          id: a.id,
          g,
          p:
            punkte(a, d) +
            (a.haupt ? 1 : 0) -
            (oben.includes(a.id) ? 4 : 0) -
            (weit.includes(a.id) ? 2 : 0) -
            (a.lang && weg(V[nah(d, -1)])?.lang ? 0.5 : 0) -
            (g ? 0 : 50) -
            (geht(a, d) ? 0 : 100),
        };
      })
      .sort((x, y) => y.p - x.p);
    if (X[0]) r[d] = { id: X[0].id, g: X[0].g || 'Passt heute auch.' };
  }
  am = { k, r };
  return r;
}
export const zweite = d => (d == TAGE[6] ? { id: 'bad', g: 'Liegt auf dem Heimweg und geht bei jedem Wetter.' } : alternativen()[d]);
export function warum(a, d) {
  const w = tagw(a.wx, d);
  if (!w) return 'Ohne Wetterdaten ist das der ruhigste Standardplan.';
  const ort = {
      juf: 'auf 2000 m',
      tan: 'oben',
      inn: 'im Dorf',
      and: 'in Andeer',
      mat: 'am Libi-See',
      rhw: 'im Rheinwald',
      drb: 'am Dreibündenstein',
      sbe: 'auf dem Pass',
      sbd: 'in San Bernardino',
      lzh: 'um die Lenzerheide',
      sav: 'über Parsonz',
      saf: 'zwischen Heinzenberg und Safiental',
      dar: 'am Piz Darlux',
      gug: 'am Julier',
    }[a.wx],
    t = [],
    n = neu48(a.wx, d),
    s = lstufe(a);
  t.push(w.cloud < 35 ? `klarer Himmel ${ort}` : w.cloud < 70 ? `Sonne und Wolken ${ort}` : `dichte Wolken ${ort}`);
  if (w.snow >= 0.5) t.push(`${R(w.snow) || 1} cm Neuschnee tagsüber`);
  if (w.rain >= 1) t.push(`${R(w.rain)} mm Regen`);
  t.push(w.gust < 30 ? 'wenig Wind' : `Böen bis ${R(w.gust)} km/h`);
  if (a.art != 'drin') {
    t.push(`gefühlt bis ${T(w.feel)}`);
    if (w.depth >= 0.1 && a.wx != 'juf') t.push(`laut Modell rund ${Math.round(w.depth * 10) * 10} cm Schnee`);
    if (steigt(a, d)) t.push(`mit ${R(n)} cm Neuschnee in zwei Tagen kann die Lawinengefahr steigen`);
    t.push(
      !s || lAlt()
        ? 'Lawinenstufe gerade unbekannt'
        : (lGilt(d) ? `Lawinenstufe ${s}` : `Lawinenstufe zuletzt ${s}, für ${WTL[wtag(d)]} noch offen`) +
            (!offi(a) ? ', nicht bestätigt' : a.frei ? ', offizielle Route ohne Tafeln' : ', offizieller Weg'),
    );
  } else if (!lAlt() && L.stufe >= 4) t.unshift(`Lawinenstufe ${L.stufe} im Avers`);
  const x = t.join(', ');
  return x[0].toUpperCase() + x.slice(1) + '.';
}
export function setz(d, id) {
  const p = LS.get('pin', {});
  const v = verteile()[d];
  for (const k in p) if (p[k] == id && k != d) p[k] = v;
  p[d] = id;
  LS.set('pin', p);
  const f = LS.get('fruehT', {});
  for (const k in f) if (f[k] == 'tour' && !nurFrueh(p[k], k)) delete f[k];
  LS.set('fruehT', f);
}
