// Ablauf einer Tour mit Uhrzeiten und Umkehrzeit.
import { ABEND, ORT, PLAN, TAGE, TERMIN, UMKEHR } from './inhalt.js';
import { LS } from './kern.js';
import { jetzt, typ, uhr, wtag, zuMin } from './zeit.js';
import { auto, weg } from './zustand.js';
import { verteile } from './regeln.js';
import { AB, FOLGE, autoMin, bus, dz, fahr, frueh, mitAuto, nurFrueh, plus, wach, ziel } from './fahrt.js';

// Bus verpasst: der Rest des Tages verschiebt sich. so = späte Variante des Plans, z = frühestens ab
const versatz = (id, d) => {
  const v = LS.get('versatz', {});
  return v.d == d && v.id == id ? v : null;
};
export const schritte = (id, d, v = versatz(id, d)) => {
  const f = !v?.so && (wach(d) || nurFrueh(id, d)),
    m = mitAuto(id),
    so = typ(dz(d, m)) == 'so';
  return (
    PLAN[
      m && (!f || id == 'glaser') && PLAN[id + 'Au']
        ? id + 'Au'
        : so && PLAN[id + 'Ft']
          ? id + 'Ft'
          : v?.so || (f && so)
            ? PLAN[id + 'So']
              ? id + 'So'
              : id
            : f
              ? id
              : PLAN[id + 'Sp']
                ? id + 'Sp'
                : PLAN[id + 'So']
                  ? id + 'So'
                  : id == 'wald' && [1, 2].includes(wtag(d))
                    ? 'waldRuhetag'
                    : id
    ] || []
  );
};
export const start = (id, d) => (schritte(id, d).length ? plan(id, d).S.find(x => x.z)?.z : undefined);
// Schritte mit Uhrzeit. ok=false: mit dem späteren Bus reicht der Tag nicht (Rückfahrt, Dunkelheit oder Umkehrzeit)
export function plan(id, d, v = versatz(id, d)) {
  if (mitAuto(id)) return planAuto(id, d);
  const D = d,
    S = [];
  let an = '06:00',
    erst = 1,
    dt = 0,
    ok = true;
  const los1 = wach(d) || nurFrueh(id, d) ? '06:00' : AB;
  for (const s of schritte(id, d, v)) {
    if (s.bus || s.ziel) {
      const soll = plus(s.bus ? s.bus[2] : s.ziel[1], dt),
        ab = erst && soll < los1 ? los1 : soll > an ? soll : an;
      let f = fahr(s, ab, D);
      if (erst && v?.z && f && f[0] < v.z) {
        const g = fahr(s, v.z, D);
        if (g) dt = zuMin(g[1]) - zuMin(f[1]);
        f = g;
      }
      if (!f) {
        ok = false;
        const [x, y] = s.bus || (s.ziel[0].endsWith('hin') ? ['inn', s.ziel[0].split('_')[0]] : [s.ziel[0].split('_')[0], 'inn']);
        S.push({ z: '', t: `Kein Bus mehr von ${ORT[x]} nach ${ORT[y]}. Schau im SBB-Fahrplan.` });
        continue;
      }
      const [los, ank, , nach] = f;
      an = ank;
      S.push({
        z: los,
        ank: an,
        erst,
        s,
        bus: 1,
        t: `Postauto nach <b>${ORT[nach]}</b>, an ${ank}${s.ziel ? (/^fed/.test(s.ziel[0]) ? ', mehrmals umsteigen, das letzte grosse Stück mit der Seilbahn' : /^spu/.test(s.ziel[0]) ? ', mehrmals umsteigen, zuletzt mit der Bahn ab Chur' : /^(prd|fur|era|spo|rog|ten|dum|gla|mel|sar|bgn|dal|tem)/.test(s.ziel[0]) ? ', mit Umsteigen' : ', einmal umsteigen') : ''}${s.dazu ? `<br><span class="leise">${s.dazu}</span>` : ''}`,
      });
      erst = 0;
    } else {
      const rel = s[0][0] == '+',
        z0 = rel ? plus(an, +s[0].slice(1)) : plus(s[0], dt),
        z = z0 < an ? an : z0;
      if (z0 < an || (s[2] && zuMin(z) < zuMin(an) + s[2])) ok = false;
      an = z; // s[2]: so viele Minuten braucht es seit dem Schritt davor
      if (
        dt &&
        ((zuMin(z) > 990 && (rel || zuMin(s[0]) <= 990)) ||
          [...s[1].matchAll(/um (\d{1,2})(?:[:.](\d\d)| Uhr)/g)].some(m => +m[1] * 60 + +(m[2] || 0) < zuMin(z) + 15))
      )
        ok = false;
      S.push({ z, t: s[1] });
    }
  }
  return { S, ok };
}
/* Mit dem Auto. Zwei Arten: Steht an jedem festen Schritt eine Dauer (s[2]), zählt nur die Dauer ab der Ankunft.
   Sonst gelten die Abstände des Plans. Wartet der Plan nur auf den ersten Bus nach dem Frühstück (soll bis AB), geht es um AB los und alles rückt mit.
   Ist der Start absichtlich später oder früh für die Sonne, bist du zur selben Zeit am Start wie mit dem Bus.
   Endet die Tour nicht beim Auto, bringt dich der Bus dorthin zurück.
   Umkehrzeit = Grenze minus Rückweg. Die geplante Rückfahrt begrenzt sie nicht, nur Tageslicht, letzte Bahn oder ein fester Termin (spaetestens()).
   Rückweg: Summe der Dauern nach dem Schritt, sonst UMKEHR in src/inhalt.js. u: alte Umkehrzeit -> neue, für Hinweis und «Gut zu wissen» im Blatt */
const HELL = '16:15',
  RESERVE = 30,
  max = (a, b) => (a > b ? a : b),
  fuenf = m => Math.floor(m / 5) * 5;
const KEHR = /(Bist du um |[Ss]pätestens um |Kehr um )(\d\d:\d\d|\d\d Uhr)/;
// Fester Punkt am Abend: selbst eingetragen (br.termin), sonst der bekannte aus TERMIN. '' = nichts mehr vor
export const termin = d => LS.get('termin', {})[d] ?? TERMIN[d] ?? '';
/* Wann der Rückweg spätestens zu Ende ist, in Minuten. ziel: mit Reserve, hart: ohne. Eine Bahnzeit (bis) enthält ihre Reserve schon.
   heim: Minuten vom Ende des Rückwegs bis nach Innerferrera, bus: letzter Bus zum Auto vor der Dunkelheit */
function spaetestens(d, bis, heim, bus) {
  const T = termin(d),
    g = [['licht', zuMin(HELL), RESERVE]];
  if (bis) g.push(['bahn', zuMin(bis), 0]);
  if (bus) g.push(['bus', zuMin(bus) - 10, 0]);
  if (T) g.push(['termin', zuMin(T) - heim, RESERVE]);
  const x = g.map(q => q[1] - q[2]),
    ziel = Math.min(...x);
  return { ziel, hart: Math.min(...g.map(q => q[1])), grund: g[x.indexOf(ziel)][0] };
}
// Umkehrzeit bei rueck Minuten Rückweg. an = geplante Ankunft: wird der Tag knapp, schrumpft die Reserve, bis zehn Minuten nach der Ankunft bleiben
const kehrzeit = (g, rueck, an) => fuenf(Math.max(g.ziel - rueck, an == null ? 0 : Math.min(g.hart - rueck, an + 10)));
const ohneBus = t =>
  t
    .replace(/ ?Wart auf den Bus oder geh[^.]*\.?/, '')
    .replace(/ ?Ab Mathon fährt der Bus[^.]*\.?/, '')
    .replace(/ ?Früher heim geht um [\d:]+\.?/, '')
    .replace(' an der Haltestelle', '')
    .replace(/ ?Ab Lohn fährt nach deinem Bus.*$/, '')
    .replace(/^Bis 31\. Dezember fährt.* Bus\.$/, '');
const mitBus = (a, b, ab, d) => {
  if (FOLGE.includes(a) && FOLGE.includes(b)) {
    const x = bus(a, b, ab, d);
    return x && [x[a], x[b]];
  }
  return ziel(a + '_' + b, ab, d);
};
function planAuto(id, d) {
  const S = [],
    u = {},
    P = schritte(id, d, null),
    fest = P.filter(s => s[0] && s[0][0] != '+'),
    genau = !!fest.length && fest.every(s => s[2]),
    U = UMKEHR[id],
    los1 = wach(d) || nurFrueh(id, d) ? '06:00' : AB;
  let an = '06:00',
    wo = 'inn',
    dt = 0,
    erst = 1,
    ok = true,
    vor = '',
    grund = '';
  P.forEach((s, i) => {
    if (s.bus || s.ziel) {
      const [o, h] = s.bus ? [] : s.ziel[0].split('_'),
        von = s.bus ? s.bus[0] : h == 'hin' ? 'inn' : o,
        nach = s.bus ? s.bus[1] : h == 'hin' ? o : 'inn',
        soll = s.bus ? s.bus[2] : s.ziel[1];
      let los,
        umweg = 0;
      if (!erst && von != wo) {
        const z = nach == 'inn' ? wo : nach,
          f = mitBus(von, z, max(an, plus(soll, dt)), d);
        if (!f) {
          ok = false;
          S.push({ z: '', t: `Kein Bus mehr von ${ORT[von]} nach ${ORT[z]}. Schau im SBB-Fahrplan.` });
          return;
        }
        S.push({ z: f[0], ank: f[1], bus: 1, s, t: `Postauto nach <b>${ORT[z]}</b>, an ${f[1]}${nach == 'inn' ? '. Dort steht das Auto' : ''}` });
        an = f[1];
        if (nach != 'inn') return;
        an = plus(an, 5);
        umweg = 1;
      }
      const ab = nach == 'inn' && !erst ? wo : von,
        dau = [ab, nach].includes('spu') ? 75 : autoMin(ab, nach);
      if (erst) {
        los = max(soll, los1);
        const f = !genau && fahr(s, soll, dz(d, true));
        if (f) {
          los = !wach(d) && soll <= AB ? AB : max(los1, uhr(Math.max(0, zuMin(f[1]) - dau)));
          dt = zuMin(los) + dau - zuMin(f[1]);
        }
      } else los = umweg ? an : genau ? plus(an, Math.min(45, Math.max(0, zuMin(soll) - zuMin(vor || soll)))) : max(an, plus(soll, dt));
      an = plus(los, dau);
      wo = nach;
      S.push({
        z: los,
        ank: an,
        erst,
        s,
        bus: 1,
        t: `Fahren nach <b>${ORT[nach]}</b>, rund ${dau} Minuten${[ab, nach].includes('spu') ? ' mit Bergbahn und Warten' : ''}`,
      });
      erst = 0;
      return;
    }
    const rel = s[0][0] == '+';
    let z = rel ? plus(an, +s[0].slice(1)) : genau ? plus(an, s[2]) : plus(s[0], dt),
      t = ohneBus(s[1]);
    if (z >= '08:15') t = t.replace(/, am Anfang mit Stirnlampe/, '');
    if (!rel) vor = s[0];
    const heimweg = wo == 'inn' ? 0 : wo == 'spu' ? 75 : autoMin(wo, 'inn');
    if (genau && !rel) {
      const nach = P.slice(i + 1).filter(x => x[0] && x[0][0] != '+'),
        bis = (nach.at(-1) || s)[3],
        unten = P.slice(i + 1).reduce((p, x) => p + (x[0]?.[0] == '+' ? +x[0].slice(1) : 0), 0) || (bis ? 15 : 0),
        g = spaetestens(d, bis, heimweg + unten),
        rueck = nach.reduce((p, x) => p + x[2], 0),
        m = t.match(KEHR);
      if (m) {
        const k = kehrzeit(g, rueck, zuMin(z));
        u[m[2]] = uhr(k);
        grund = g.grund;
        t = t.replace(m[2], uhr(k));
        if (fuenf(g.hart - rueck) < zuMin(z) + 10) ok = false;
      } else if (zuMin(z) > g.hart - rueck) ok = false;
    } else {
      if (!rel && (z < an || (s[2] && zuMin(z) < zuMin(an) + s[2]))) ok = false;
      if (z < an) z = an;
      const m = t.match(KEHR),
        punkt = /^Umkehren, auch/.test(t);
      if (U && (m || punkt)) {
        const g = spaetestens(
            d,
            U.bis,
            heimweg + (U.heim || 0) + (U.bis ? 15 : 0),
            U.bus && BUS[typ(d)].down.filter(x => x[U.bus[0]] && x[U.bus[1]] && x[U.bus[0]] <= HELL).at(-1)?.[U.bus[0]],
          ),
          k = kehrzeit(g, U.min, rel || punkt ? null : zuMin(z));
        grund = g.grund;
        if (punkt) z = max(an, uhr(k));
        else {
          u[m[2]] = uhr(k);
          t = t.replace(m[2], uhr(k));
        }
        if (grund == 'termin' && !rel && !punkt && fuenf(g.hart - U.min) < zuMin(z) + 10) ok = false;
      }
      if (
        dt > 0 &&
        ((zuMin(z) > 990 && (rel || zuMin(s[0]) <= 990)) ||
          [...t.matchAll(/um (\d{1,2})(?:[:.](\d\d)| Uhr)/g)].some(m => +m[1] * 60 + +(m[2] || 0) < zuMin(z) + 15))
      )
        ok = false;
    }
    an = z;
    S.push({ z, t });
  });
  if (termin(d) && S.at(-1)?.ank > termin(d)) ok = false;
  return { S, ok, u, grund };
}
// Warum die Umkehrzeit so liegt, steht unter dem Ablauf
const GRUND = {
  licht: () => 'Die Umkehrzeit richtet sich nach dem Tageslicht, nicht nach der geplanten Rückfahrt.',
  bahn: () => 'Die Umkehrzeit richtet sich nach der letzten Bahn, nicht nach der geplanten Rückfahrt.',
  bus: () => 'Die Umkehrzeit richtet sich nach dem letzten Bus zum Auto, bevor es dunkel wird.',
  termin: d => `Die Umkehrzeit richtet sich danach, dass du um ${termin(d)} in Innerferrera sein willst.`,
};
// «Gut zu wissen» und Hinweis im Blatt nennen dieselben Umkehrzeiten wie der Ablauf
export const wissen = (a, d) => {
  const u = (PLAN[a.id] && plan(a.id, d).u) || {},
    n = Object.values(u);
  return a.wissen.map(x => x.replace(KEHR, (q, v, z) => v + (u[z] || (n.length == 1 ? n[0] : z))));
}; // der frühe Plan nennt eine andere alte Zeit als der Text
export const achtung = (a, d) => {
  const u = a.achtung && PLAN[a.id] && plan(a.id, d).u;
  return u ? ohneBus(a.achtung).replace(/\d\d:\d\d/g, t => u[t] || t) : a.achtung || '';
};
function spaeter(id, d) {
  const n = uhr(jetzt().min),
    v = versatz(id, d);
  for (const o of !v?.so && frueh(d) && PLAN[id + 'So'] ? [{ so: 1, z: n }] : [{ so: v?.so, z: n }]) {
    const p = plan(id, d, o),
      b = p.S.find(x => x.erst);
    if (p.ok && b?.z >= n) return { ...o, ab: b.z };
  }
  return null;
}
// Letzter normaler Kurs nach dem geplanten Heimweg
function letzter(s, z, d) {
  let l = null,
    x = fahr(s, plus(z, 1), d);
  while (x && (!l || x[0] > l[0])) {
    l = x;
    x = fahr(s, plus(x[0], 1), d);
  }
  return l;
}
export function ablauf(id, d) {
  const { S, ok, grund } = plan(id, d),
    n = jetzt(),
    heut = d == n.tag,
    um = heut ? S.reduce((a, x, i) => (x.z && zuMin(x.z) <= n.min ? i : a), -1) : -1,
    m = mitAuto(id),
    v = !m && versatz(id, d),
    ende = S.at(-1),
    l = !m && ende?.s && ende.z ? letzter(ende.s, ende.z, d) : null;
  return (
    (weg(id)?.nurAuto && !auto()
      ? '<p class="acht">Diese Tour geht nur mit dem Auto. Die Zeiten hier rechnen damit. Stell unter Live auf Auto um, dann kann die App sie auch vorschlagen.</p>'
      : '') +
    (ok ? '' : '<p class="acht">An diesem Tag reicht die Zeit für diese Tour nicht. Wähl einen anderen Tag oder eine kürzere Tour.</p>') +
    '<ol class="ablauf">' +
    S.map((x, i) => {
      const nun = i == um && (i < S.length - 1 || (x.bus && n.min < zuMin(x.ank)));
      let q = '';
      if (x.erst && heut && !m) {
        if (zuMin(x.z) < n.min && n.min < zuMin(x.z) + 90) {
          const p = spaeter(id, d);
          q = p
            ? `<div class="verp">Bus verpasst? Um ${p.ab} fährt der nächste.<button class="knopf" data-spaeter="${p.z}" data-so="${p.so ? 1 : ''}">Tag anpassen</button></div>`
            : '<div class="verp">Bus verpasst? Für diese Tour reicht der Tag dann nicht mehr.<button class="knopf" data-passt>Andere Tour wählen</button></div>';
        } else if (v && n.min <= zuMin(x.z))
          q =
            '<div class="verp">Die Zeiten sind angepasst. Umkehrzeiten gelten weiter.<button class="knopf" data-spaeter="">Zurück zum ersten Plan</button></div>';
      }
      return `<li class="${nun ? 'nun' : i <= um ? 'rum' : ''}"${nun ? ' aria-current="step"' : ''}><time>${x.z}</time><div class="${x.bus ? 'bus' : ''}">${x.t}${q}</div></li>`;
    }).join('') +
    (l ? `<li class="res"><time>${l[0]}</time><div><b>Letzter normaler Bus</b>, an ${l[1]}</div></li>` : '') +
    '</ol>' +
    (grund ? `<p class="klein leise" data-grund="${grund}">${GRUND[grund](d)}</p>` : '') +
    (!m && ende?.s && !l ? '<p class="klein leise">Der letzte Bus im Plan ist auch der letzte des Tages. Sei eine halbe Stunde früher dort.</p>' : '')
  );
}

export function abend(d) {
  const id = vorschlag(d);
  const e = weg(id)?.ess,
    r = TAGE.slice(1, 4).includes(d);
  if (r && e == 'and' && !auto())
    return [
      'Abendessen schon in Andeer',
      `Die Beiz der Post kocht dort durchgehend von 11 bis 21 Uhr. ${d == '2026-12-30' ? 'Die Alpenrose schliesst heute um 18 Uhr.' : 'Die Alpenrose hat heute Ruhetag.'}`,
    ];
  if (r && e == 'spl')
    return [
      'Warm essen in Splügen',
      `${d == '2026-12-30' ? 'Die Alpenrose schliesst heute um 18 Uhr, kurz nach deiner Rückkehr.' : 'Die Alpenrose hat heute Ruhetag.'} Iss am Nachmittag in Splügen, bevor du fährst.`,
    ];
  if (d == '2026-12-30' && (id == 'bad' || id == 'tanatz'))
    return [
      'Warm essen unterwegs',
      'Die Alpenrose schliesst heute um 18 Uhr, kurz nach deiner Rückkehr. ' +
        (id == 'bad' ? 'Darum isst du schon in Andeer.' : 'Iss darum in Splügen, bevor du fährst.'),
    ];
  return ABEND[d];
}
export const vorschlag = d => (d == TAGE[0] ? 'anreise' : d == TAGE[6] ? 'abreise' : verteile()[d]);
