// Blatt zum Via Mia Pass und was davon schon benutzt ist.
import { PASS } from './inhalt.js';
import { LS } from './kern.js';
import { WTL, wtag } from './zeit.js';
import { BAHN } from './regeln.js';
import { rlink } from './teile.js';
import { zeig } from './blatt.js';

// Via Mia Pass: welche Leistung zu welcher Tour gehört, und was schon benutzt ist
export const passVon = id => Object.keys(PASS).find(k => PASS[k][2].includes(id)),
  passWeg = k => !!LS.get('pass', {})[k];
export const passTeil = (a, d) => {
  const k = passVon(a.id),
    b = BAHN[a.id],
    st = (LS.get('steht', {})[d] || []).includes(b);
  return (
    (k
      ? `<h2>Was es kostet</h2><p>${passWeg(k) ? `Im Via Mia Pass schon benutzt. ${PASS[k][1]}.` : `${PASS[k][0]}: einmal gratis mit dem Via Mia Pass.`}</p><button class="knopf" data-passk="${k}">${passWeg(k) ? 'Doch noch nicht benutzt' : 'Schon benutzt'}</button>`
      : '') +
    (b
      ? `${k ? ' ' : ''}<button class="knopf" data-steht="${b}">${st ? `Die Bahn fährt am ${WTL[wtag(d)]} doch` : `Die Bahn steht am ${WTL[wtag(d)]}`}</button>`
      : '')
  );
};
export const pass = () => {
  zeig(
    { art: 'pass' },
    `<h1>Das steckt im Via Mia Pass</h1><p>Ab der ersten Nacht fährst du Bus und Bahn in der Region gratis, auch die Seilbahn von Rhäzüns nach Feldis. Der Zug von Thusis nach Bergün kostet extra.</p><h2>Einmal je Aufenthalt</h2><div class="passl">${Object.entries(
      PASS,
    )
      .map(
        ([k, v]) =>
          `<div><p><b>${v[0]}</b><br><small class="leise">${passWeg(k) ? `Schon benutzt. ${v[1]}.` : 'Gratis'}</small></p><button class="knopf" data-passk="${k}" aria-pressed="${passWeg(k)}">${passWeg(k) ? 'Doch nicht' : 'Benutzt'}</button></div>`,
      )
      .join(
        '',
      )}</div><p class="klein leise">Dazu kommen Schlittenmiete in Feldis und Sarn und mehrere kleine Museen. Zur Kirche und Ausstellung in Zillis gibt es 20 % Rabatt.</p><div class="liste">${rlink('https://app.viamiapass.com', 'Pass öffnen', 'app.viamiapass.com')}${rlink('https://viamala.ch/via-mia-pass/leistungen-viamala-inklusiv.html', 'Ganze Liste', 'viamala.ch')}</div>`,
  );
};
