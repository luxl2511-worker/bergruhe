// Nachschlagen zu Lawinenproblemen, Stufen und Notfall.
import { $, esc } from './kern.js';
import { skala } from './lage.js';
import { rega, rlink } from './teile.js';
import { oben, tourOffen, wechselLawine } from './navi.js';
import { LP, bul, bulAlt, gebietVon } from './bulletin.js';
import { zeig } from './blatt.js';

/* Lawinenwissen: eigene Worte, Quellen und Vergleich in daten/lawinen.md */
const Q_ = {
  slf: [
    'SLF, Typische Lawinenprobleme',
    'https://www.slf.ch/de/lawinenbulletin-und-schneesituation/wissen-zum-lawinenbulletin/typische-lawinenprobleme/',
  ],
  kat: [
    'Merkblatt Achtung Lawinen',
    'https://wsl.ch/fileadmin/user_upload/SLF/Lawinen/Lawinenkunde_und_Praevention/KAT/20221006_Lawinenfolder_d_web.pdf',
  ],
  eaws: ['EAWS, Lawinenprobleme (Englisch)', 'https://www.avalanches.org/standards/avalanche-problems/'],
  stufe: ['SLF, Gefahrenstufen', 'https://www.slf.ch/de/lawinenbulletin-und-schneesituation/wissen-zum-lawinenbulletin/gefahrenstufen/'],
  stelle: ['SLF, Gefahrenstellen', 'https://www.slf.ch/de/lawinenbulletin-und-schneesituation/wissen-zum-lawinenbulletin/gefahrenstellen/'],
  sac: [
    'SAC, Sicher auf Schneeschuhtouren',
    'https://www.sac-cas.ch/de/ausbildung-und-sicherheit/sicher-unterwegs/sicher-unterwegs-auf-schneeschuhtouren/',
  ],
  unfall: [
    'Merkblatt Lawinenunfall 2026 (Englisch)',
    'https://www.slf.ch/fileadmin/user_upload/SLF/Lawinen/Lawinenkunde_und_Praevention/KAT/2026_KAT_Merkblatt_Lawinenunfall_EN.pdf',
  ],
};
const LWISSEN = {
  new_snow: [
    'Frischer Schnee belastet die alte Schneedecke. Er bricht als Schneebrett oder rutscht locker ab.',
    [
      'Es hat in den letzten Tagen viel geschneit. Bei starkem Wind und Kälte sind schon 10 bis 20 cm kritisch, sonst 20 bis 50 cm.',
      'Frische Lawinen an ähnlichen Hängen sind das deutlichste Zeichen.',
      'Meist sind alle Expositionen betroffen, weiter oben oft stärker.',
    ],
    [
      'Warte ab. Meist setzt sich der Schnee in ein bis drei Tagen.',
      'Auch ein kleiner Rutsch kann dich mitreissen. Meide Hänge über Felsen und Gräben.',
    ],
    ['slf', 'kat'],
  ],
  wind_slab: [
    'Der Wind trägt Schnee zusammen und presst ihn zu einer Platte. Sie liegt oft auf einer schwachen Schicht und bricht leicht.',
    [
      'Windzeichen im Schnee: Dünen, Kanten, abgeblasene Rücken.',
      'Du sinkst mal tief ein, mal kaum. Der Schnee wirkt gebunden, hart oder weich.',
      'Risse schiessen von deinem Schuh weg.',
      'Er liegt hinter Graten und Kanten, in Rinnen und Mulden. Neuschnee kann ihn verdecken.',
    ],
    [
      'Geh um die Ansammlungen herum. Frischer Triebschnee ist oft schon ab 30 Grad kritisch.',
      'Meist entspannt es sich wenige Tage nach dem letzten Wind.',
    ],
    ['slf', 'kat'],
  ],
  persistent_weak_layers: [
    'Tief in der alten Schneedecke liegt eine schwache Schicht. Sie hält Wochen bis Monate, und Lawinen daraus werden gross.',
    [
      'Von aussen siehst du fast nichts. Darum zählt hier das Bulletin am meisten.',
      'Ein dumpfes Wumm unter den Füssen ist typisch, es kann aber ausbleiben.',
      'Heikel sind Stellen mit wenig Schnee und Übergänge von wenig zu viel Schnee, häufig an Schattenhängen.',
    ],
    [
      'Bleib zurückhaltend und meide grosse Steilhänge, auch bei Stufe 2.',
      'Du kannst die Lawine aus der Ferne auslösen, auch aus flachem Gelände.',
      'Warten hilft hier nicht in ein paar Tagen.',
    ],
    ['slf', 'kat', 'eaws'],
  ],
  wet_snow: [
    'Regen oder Wärme bringt Wasser in den Schnee. Er verliert den Halt, oft innert Stunden.',
    [
      'Regen, oder eine warme Nacht mit Wolken.',
      'Schneebälle und Schneerollen lösen sich von selbst.',
      'Du sinkst zu Fuss tief in nassen Schnee ein.',
    ],
    [
      'Geh früh und sei früh zurück. Nach einer klaren, kalten Nacht ist es am Morgen meist günstiger.',
      'Halte dich nicht unter steilen Hängen auf. Nasse Lawinen gehen meist von selbst ab.',
    ],
    ['slf', 'kat'],
  ],
  gliding_snow: [
    'Die ganze Schneedecke rutscht auf glattem Boden ab, etwa auf steilem Gras oder Fels.',
    [
      'Offene Risse im Schnee, oft sichelförmig und bis zum Boden. Sie heissen Fischmäuler.',
      'Lawinen gehen auch ohne Riss ab, zu jeder Tages- und Nachtzeit.',
    ],
    [
      'Geh unter und neben solchen Rissen zügig vorbei und mach dort keine Pause.',
      'Menschen lösen diese Lawinen kaum aus. Wann sie abgehen, kann niemand vorhersagen.',
    ],
    ['slf', 'kat'],
  ],
};
const LSTUFEN = [
  ['gering', 'Lawinen lösen sich nur vereinzelt, vor allem an extrem steilen Hängen. Achte dort auch auf Absturz.'],
  ['mässig', 'Meist günstig. Vorsicht an sehr steilen Hängen in den genannten Expositionen und Höhen, besonders bei Altschnee.'],
  [
    'erheblich',
    'Kritisch. Du kannst Lawinen leicht auslösen, auch aus der Ferne. Rund 30 % des Winters, aber rund die Hälfte aller Todesopfer. Wer wenig Erfahrung hat, bleibt auf geöffneten Wegen.',
  ],
  [
    'gross',
    'Sehr kritisch. Grosse Lawinen gehen auch von selbst ab. Bleib in mässig steilem Gelände und weit weg von Auslaufzonen, ohne Erfahrung auf geöffneten Wegen.',
  ],
  ['sehr gross', 'Ausserordentlich. Lawinen können Strassen und Siedlungen erreichen. Verzichte auf alles abseits geöffneter Wege.'],
];
const WEITER = [
  [
    'SLF, Wissen zum Lawinenbulletin',
    'https://www.slf.ch/de/lawinenbulletin-und-schneesituation/wissen-zum-lawinenbulletin/',
    'Erklärt jedes Wort im Bulletin, die massgebende Quelle.',
  ],
  [
    'White Risk, Bulletin und AvaBlog',
    'https://whiterisk.ch/de/conditions',
    'Karte zum Bulletin und Berichte des Warndienstes zur Lage dieses Winters. Der Lernteil braucht ein Konto.',
  ],
  ['Merkblatt Achtung Lawinen', Q_.kat[1], 'Alles auf einem Faltblatt: Planung, Probleme, Hangneigung messen, Rettung.'],
  ['SAC, Sicher auf Schneeschuhtouren', Q_.sac[1], 'Zehn Empfehlungen genau für Schneeschuhe.'],
  ['Europäische Warndienste, EAWS', Q_.eaws[1], 'Die Definition der Probleme, die alle Länder teilen. Englisch.'],
  [
    'bergundsteigen, der Lawinenwinter 2025/26',
    'https://www.bergundsteigen.com/artikel/ein-winter-der-herausforderungen-was-machte-die-lawinensaison-2025-26-so-speziell/',
    'Der Tiroler Warndienst erzählt, wie eine schwache Altschneeschicht über Monate gefährlich blieb.',
  ],
  ['Skitourenguru', 'https://www.skitourenguru.com/', 'Schätzt das Lawinenrisiko einzelner Routen, der SAC empfiehlt es für die Planung.'],
  ['BFU, Abseits der Piste', 'https://www.bfu.ch/de/dossiers/wintersport-abseits-der-piste', 'Kurz und nüchtern für alle mit wenig Erfahrung.'],
];
const quellen = k =>
    `<p class="klein leise">Quelle: ${k.map(q => `<a href="${Q_[q][1]}" target="_blank" rel="noopener">${Q_[q][0]}</a>`).join(', ')}</p>`,
  punkte_ = x => `<ul class="punkte">${x.map(y => `<li>${y}</li>`).join('')}</ul>`;
export function lawWissen(t) {
  const o = oben(),
    k = o?.art == 'lawine' ? o.id : tourOffen() ? 'tour:' + tourOffen() : 'av',
    B = bul(gebietVon(k)).filter(b => !bulAlt(b)),
    jetztP = new Set(B.flatMap(b => b.p.map(p => p.t)));
  zeig(
    { art: 'lawine', id: k, sicht: 'wissen' },
    `${wechselLawine(k, true)}<h1>Lawinenwissen</h1><p>Kurz gefasst und ohne Netz lesbar. Es ersetzt keinen Kurs. Mit wenig Erfahrung bleibst du auf signalisierten Wegen oder gehst mit Guide.</p>
  <h2>Die fünf Probleme</h2>${Object.entries(LWISSEN)
    .map(
      ([k, [was, erk, tun, q]]) =>
        `<section class="lwt" id="lw-${k}"><h3>${LP[k]}${
          jetztP.has(k)
            ? `<small>Aktuell in der Warnregion ${esc(
                B.filter(b => b.p.some(p => p.t == k))
                  .map(b => b.name)
                  .join(', '),
              )}</small>`
            : ''
        }</h3><p>${was}</p><h4>Daran erkennst du es</h4>${punkte_(erk)}<h4>So verhältst du dich</h4>${punkte_(tun)}${quellen(q)}</section>`,
    )
    .join('')}
  <h2 id="lw-alarm">Alarmzeichen</h2><p>Siehst oder hörst du eines davon, kehr um oder weich in flaches Gelände aus.</p>${punkte_(['Frische Lawinen in der Nähe.', 'Ein dumpfes Wumm beim Gehen.', 'Risse, die durch den Schnee laufen.'])}<p>Diese Dinge lassen die Gefahr steigen:</p>${punkte_(['Viel Neuschnee mit Wind.', 'Frischer Triebschnee.', 'Regen auf trockenen Schnee.', 'Starke Erwärmung, vor allem nach Neuschnee.'])}<p>Fehlen die Zeichen, ist es noch nicht sicher. Altschnee verrät sich oft nicht.</p>${quellen(['kat', 'stufe'])}
  <h2 id="lw-stufen">Die fünf Stufen</h2><ol class="lst">${LSTUFEN.map(([n, x], i) => `<li>${skala(i + 1)}<b>${i + 1}, ${n}</b><p>${x}</p></li>`).join('')}</ol><p>Die Gefahr steigt von Stufe zu Stufe überproportional. Eine Stufe gilt für eine Region und nie für den einzelnen Hang.</p>${quellen(['stufe'])}
  <h2 id="lw-bereich">Bereich im Bulletin</h2><p>Das SLF nennt Expositionen und Höhen, wo die Gefahr am grössten ist. Dort gilt die Stufe für Hänge ab etwa 30 Grad. Die Ränder sind fliessend: rund 200 Höhenmeter und ein Achtelkreis. Ausserhalb ist die Lage ähnlich, nur günstiger.</p>${quellen(['stelle'])}
  <h2 id="lw-not">Wenn es passiert</h2>${punkte_(['Erfasst: Versuch, seitlich herauszukommen. Lass Stöcke los, bleib oben, Mund zu, Arme vor das Gesicht.', 'Zuschauend: Merk dir, wo die Person verschwindet. Schau, ob noch etwas nachkommt.', 'Such sofort mit Auge, Ohr und LVS und ruf die Rega, 1414. Die ersten 10 Minuten zählen am meisten.', 'Alle anderen schalten ihr LVS aus, damit nur Verschüttete senden.'])}<div class="liste">${rega()}</div>${quellen(['unfall'])}
  <h2>Weiterlesen</h2><div class="liste">${WEITER.map(([n, u, s]) => rlink(u, n, s)).join('')}</div>`,
  );
  const z = t && $('#lw-' + t);
  if (z) $('#blatt').scrollTop = z.offsetTop - 28;
}
