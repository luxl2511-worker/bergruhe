// Findet Touren auch bei Tippfehlern.
import { ORT, WEGE } from './inhalt.js';
import { BAHN, TAL, tal } from './regeln.js';
import { mitSchuh } from './ausruestung.js';
import { FI, FILTER } from './touren.js';

// Suche: Umlaute, Akzente und ihre Umschrift fallen auf denselben Buchstaben, ä = ae = a
export const roh = t =>
    t
      .toLowerCase()
      .replace(/ß/g, 'ss')
      .normalize('NFD')
      .replace(/[\u0300-\u036f'’]/g, ''),
  kurzU = t => t.replace(/([aou])e/g, '$1'),
  glatt = t => kurzU(roh(t)),
  rohW = t =>
    roh(t)
      .split(/[^a-z0-9]+/)
      .filter(Boolean),
  worte = t => rohW(t).map(kurzU);
// Kleinster Abstand zwischen Suchwort und einem Anfang des Wortes. Vertauschte Nachbarn zählen als ein Fehler
function abstand(t, w) {
  let p,
    z = Array.from({ length: w.length + 1 }, (_, j) => j);
  for (let i = 1; i <= t.length; i++) {
    const n = [i];
    for (let j = 1; j <= w.length; j++)
      n[j] = Math.min(
        z[j] + 1,
        n[j - 1] + 1,
        z[j - 1] + (t[i - 1] != w[j - 1]),
        i > 1 && j > 1 && t[i - 1] == w[j - 2] && t[i - 2] == w[j - 1] ? p[j - 2] + 1 : 9,
      );
    p = z;
    z = n;
  }
  return Math.min(...z);
}
const wortM = {},
  wortV = a =>
    (wortM[a.id] ??= (() => {
      const k = glatt(a.kurz),
        art = [
          ...Object.keys(FILTER)
            .filter(f => !['alle', 'ohne'].includes(f) && FILTER[f](a))
            .map(f => FI[f][0]),
          a.id == 'eis' && 'Eisklettern',
          a.g == 'gipfel' && 'Pässe',
          mitSchuh(a) && 'Schneeschuhtour',
          a.g == 'gipfel' && 'Gipfel Bergtour',
          a.d3 && 'Dreitausender',
          /^Ski/.test(a.wt || '') && 'Skitour',
          a.ger.includes('schlitten') && 'Schlitten',
          BAHN[a.id] && 'Bergbahn Gondel',
          a.nurAuto && 'Auto',
        ];
      const rest = [ORT[a.ort], TAL[tal(a)], ...Object.values(ORT).filter(o => k.includes(glatt(o))), a.such, ...art].filter(Boolean).join(' ');
      return { name: worte(a.name), eng: worte(a.name).join(''), rest: worte(rest), nameR: rohW(a.name), restR: rohW(rest) };
    })());
// Treffer im Namen zählen 2, sonst 1. Tippfehler gelten nur für Wörter, die sonst nirgends vorkommen
export function suche(text) {
  const T = rohW(text),
    r = new Map(WEGE.map(a => [a.id, 2]));
  for (const q of T) {
    const t = kurzU(q),
      nah1 = (W, R) => W.some(w => abstand(t, w) <= m) || R.some(w => abstand(q, w) <= m),
      treff = (w, x) => w.startsWith(x) || (x.length > 2 && w.includes(x)),
      genau = WEGE.map(a => {
        const v = wortV(a);
        return v.name.some(w => treff(w, t)) || (t.length > 3 && v.eng.includes(t)) ? 2 : v.rest.some(w => treff(w, t)) ? 1 : 0;
      }),
      m = q.length < 4 ? 0 : q.length < 8 ? 1 : 2,
      da = genau.some(Boolean);
    WEGE.forEach((a, i) => {
      const v = wortV(a),
        p = da || !m ? genau[i] : nah1(v.name, v.nameR) ? 2 : nah1(v.rest, v.restR) ? 1 : 0;
      p ? r.has(a.id) && r.set(a.id, Math.min(r.get(a.id), p)) : r.delete(a.id);
    });
  }
  return r;
}
