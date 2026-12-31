// Lawinenstufe je Tour und der Hinweis dazu, amtlich oder nicht bestätigt.
import { OFF } from './inhalt.js';
import { esc } from './kern.js';
import { WTL, wtag } from './zeit.js';
import { L, W, lAlt } from './laden.js';
import { bul, regT } from './bulletin.js';

/* ---------- Lawinen je Tour ---------- */
const REG = {
  av: 'im Avers',
  sch: 'im Schams',
  rh: 'im Rheinwald',
  in: 'in Innerferrera',
  dr: 'am Dreibündenstein',
  sb: 'am San Bernardino',
  br: 'bei Chur',
  lz: 'um die Lenzerheide',
  sv: 'im Oberhalbstein',
  sf: 'im Safiental',
  gl: 'am Heinzenberg',
  al: 'im Albulatal',
  ju: 'am Julier',
};
export const skala = s =>
  `<div class="skl s${s}" aria-hidden="true">${[1, 2, 3, 4, 5].map(i => `<i${i <= s ? ' class="an"' : ''}></i>`).join('')}</div>`;
// Die höchste Stufe aus Gebiet und genauen Warnregionen der Spur
// Fehlt eine Region im gespeicherten Bulletin, ist die Stufe unbekannt (0). Sie wird nie vom Avers geliehen
export const lstufe = a => (L?.b && bul(a).length < regT(a).length ? 0 : Math.max(L?.reg?.[a.reg || 'av'] ?? 0, ...bul(a).map(b => b.st)));
// Offizielle Touren sind beschrieben, nicht täglich kontrolliert. Die Lage steht als Auskunft dabei, gesperrt wird erst ab Stufe 4
export const offi = a => a.art == 'drin' || !!OFF[a.id],
  lArt = s => (s ? LW[s] : '');
export const kern = a =>
  bul(a)
    .map(b => b.k)
    .find(Boolean) ??
  L?.kern?.[a.reg || 'av'] ??
  '';
// Auskunft vor Ort: gilt nicht mehr, wenn die Stufe steigt oder seither viel Neuschnee fällt
const seitSchnee = (o, von, d) => {
  const h = W?.o?.[o]?.h;
  return h ? h.time.reduce((p, t, i) => (t >= von + 'T20' && t <= d + 'T16' ? p + (h.snowfall[i] || 0) : p), 0) : 0;
};
export const ortOk = (a, d) => !a.vorort || (!lAlt() && lstufe(a) > 0 && lstufe(a) <= a.vorort.stufe && seitSchnee(a.wx, a.vorort.stand, d) < 20);
export const DREI =
  '<svg class="drei" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500 22 20.500H2Z"/><path d="M12 10v5M12 17.600v.1"/></svg>';
export function ampel(a, d) {
  if (a.art == 'drin' || a.id == 'eis' || a.id == 'schneeschuh') return '';
  const s = lstufe(a),
    alt = lAlt(),
    wo = s > (L?.reg?.[a.reg || 'av'] ?? s) ? `in der Warnregion ${esc(bul(a).find(b => b.st == s)?.name)}` : REG[a.reg || 'av'],
    o = OFF[a.id],
    q = o && (o[1] || a.link?.[1]);
  const st =
    a.st30 != null
      ? `<p>${a.st30 ? `${String(a.st30).replace('.', ',')} % der Spur sind steiler als 30 Grad.` : 'Kein Stück der Spur ist steiler als 30 Grad.'}${a.ger.includes('lvs') ? ' Ein Lawinenset ist hier üblich.' : ''}</p>`
      : a.steil
        ? `<p>${a.steil} % der Strecke liegen in Hängen über 30 Grad.</p>`
        : '';
  const zone = !alt && s && kern(a) && (a.frei || !o) ? `<p>Heikel sind laut SLF Hänge ${kern(a).replace(/^an /, '')}.</p>` : '';
  const ort = a.vorort
    ? ortOk(a, d)
      ? `<p>Laut Auskunft vor Ort offen, Stand ${+a.vorort.stand.slice(8)}.${+a.vorort.stand.slice(5, 7)}.</p>`
      : `<p><b>Frag neu nach.</b> Die Auskunft vom ${+a.vorort.stand.slice(8)}.${+a.vorort.stand.slice(5, 7)}. gilt nicht mehr, ${!s || alt ? 'das Bulletin fehlt' : s > a.vorort.stufe ? 'die Lawinenstufe ist gestiegen' : 'seither ist viel Schnee gefallen oder angesagt'}.</p>`
    : '';
  let k, t;
  if (!s || alt) {
    k = 'gelb';
    t = '<b>Kein aktuelles Lawinenbulletin</b><p>Die App sucht danach, sobald du Netz hast. Frag sonst im Haus, bevor du gehst.</p>' + st;
  } else if (s >= 4)
    [k, t] = ['rot', `<b>Lawinenstufe ${s} ${wo}: heute nicht</b><p>Auch offizielle Wege können dann gesperrt oder gefährdet sein.</p>`];
  else [k, t] = [o && ortOk(a, d) ? 'still' : 'gelb', `<b>Lawinenstufe ${s} ${wo}, ${lArt(s)}</b>${zone}${st}`];
  if (!o) t = '<b class="wd">' + DREI + 'Nicht bestätigt: vor Ort fragen oder mit Guide</b>' + t.replace(/^<b>(.*?)<\/b>/, '<p>$1.</p>');
  const bis = L && new Date(L.bis).toLocaleDateString('en-CA', { timeZone: 'Europe/Zurich' });
  return `<div class="hinweis ${k}" data-amp>${s && !alt ? skala(s) : ''}${t}${ort}${o ? `<p class="leise">Offiziell: ${q ? `<a href="${q}" target="_blank" rel="noopener">${o[0]}</a>` : o[0]}.${a.frei ? ' Ohne Tafeln am Weg.' : ''}</p>` : ''}${L && !alt && d > bis ? `<p class="leise">Das Bulletin gilt noch nicht für ${WTL[wtag(d)]}. Schau am Vorabend nach 17 Uhr wieder hier.</p>` : ''}</div>`;
}

// gast:1 = so genannt, gast:2 = nur vermutlich gemeint
export const gastTipp = a => (a.gast == 1 ? 'Tipp der Gastgeberin' : 'Vermutlich Tipp der Gastgeberin');
// Kurzfassung für die 3D-Karte: nur Einordnung und Lawinenstufe. <p[ >], weil <p allein auch <path im Dreieck trifft
export const ampelKurz = (a, d) => ampel(a, d).replace(/<p[ >].*?<\/p>/g, m => (/Lawinen(stufe|bulletin)/.test(m) ? m : ''));
export const LW = ['', 'gering', 'mässig', 'erheblich', 'gross', 'sehr gross'];
