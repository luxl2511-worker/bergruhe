// Kleine Bausteine der Anzeige: Symbole, Zeilen, Tagesleiste, Telefon und Rega.
import { TAGE, TEL } from './inhalt.js';
import { WT, jetzt, lang, wtag } from './zeit.js';
import { S } from './zustand.js';
import { T, tagw } from './wetter.js';
import { hat3d } from './karte3d.js';
import { vorBild } from './bilder.js';

/* ---------- Hilfen der Ansichten ---------- */
export const tel = (k, t) => `<a class="knopf" href="tel:${TEL[k]}">${t}</a>`;
export const kurzN = a => a.name.replace(/^Gipfel: /, '').split(', ')[0];

/* ---------- Detailblatt ---------- */
export const gross1 = () => matchMedia('(min-width:1024px)').matches; // Desktop, gleiche Grenze wie in app.css
/* ---------- Ansichten ---------- */
const IC = {
  lupe: '<circle cx="10.500" cy="10.500" r="6.500"/><path d="m15.500 15.500 5 5"/>',
  stern: '<path d="m12 3.500 2.600 5.400 5.900.8-4.300 4.100 1 5.900-5.200-2.800-5.200 2.800 1-5.900L3.500 9.700l5.900-.8Z"/>',
  auf: '<path d="M12 19V5M6 11l6-6 6 6"/>',
  ab: '<path d="M12 5v14M6 13l6 6 6-6"/>',
  auto: '<path d="M5 11l1.600-4.200A2 2 0 0 1 8.500 5.500h7a2 2 0 0 1 1.900 1.300L19 11M5 11h14a2 2 0 0 1 2 2v4H3v-4a2 2 0 0 1 2-2zM5.500 17v2M18.500 17v2M7 14h.01M17 14h.01"/>',
  rechts: '<path d="m9 5 7 7-7 7"/>',
  links: '<path d="m15 5-7 7 7 7"/>',
  tel: '<path d="M21 16.500v3a2 2 0 0 1-2.200 2A18 18 0 0 1 2.500 5.200 2 2 0 0 1 4.500 3h3a1.500 1.500 0 0 1 1.500 1.300c.1 1 .4 2 .7 2.900a1.500 1.500 0 0 1-.3 1.600L8.200 10a14 14 0 0 0 5.800 5.800l1.200-1.200a1.500 1.500 0 0 1 1.600-.3c.9.3 1.900.6 2.900.7a1.500 1.500 0 0 1 1.300 1.500Z"/>',
  bus: '<rect x="4" y="4" width="16" height="13" rx="3"/><path d="M4 11h16M8 17v2.500M16 17v2.500M8 14h.01M16 14h.01"/>',
  weg: '<circle cx="6" cy="18.500" r="2.500"/><circle cx="18" cy="5.500" r="2.500"/><path d="M8.500 18.500H15a3.250 3.250 0 0 0 0-6.500H9a3.250 3.250 0 0 1 0-6.500h6.500"/>',
  mehr: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  mond: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500Z"/>',
  essen: '<path d="M3.500 11h17a8.500 8.500 0 0 1-17 0ZM9 7.500c0-1.800 1.600-1.800 1.600-3.500M13.500 7.500c0-1.800 1.600-1.800 1.600-3.500"/>',
  atem: '<path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7"/>',
  uhr: '<circle cx="12" cy="12" r="8.500"/><path d="M12 7.500V12l3 2"/>',
  tag: '<rect x="4" y="5.500" width="16" height="14.500" rx="3"/><path d="M4 10.500h16M8.500 3.500v3.500M15.500 3.500v3.500"/>',
  fern: '<path d="M7.500 5h2.500v6M14 11V5h2.500M10 9h4M7.500 5 4 14.500M16.500 5 20 14.500"/><circle cx="6.500" cy="16" r="3.500"/><circle cx="17.500" cy="16" r="3.500"/><path d="M10 15.500h4"/>',
  kamera: '<path d="M4 8.500h3.500L9 6h6l1.500 2.500H20V19H4Z"/><circle cx="12" cy="13.500" r="3.200"/>',
  lampe: '<path d="M9 18h6M10 21h4M8.500 15a6 6 0 1 1 7 0c-.6.500-1 1.200-1 2v1h-5v-1c0-.8-.4-1.500-1-2Z"/>',
  schutz: '<path d="M12 3.500 19 6v5.500c0 4.200-2.900 7.400-7 9-4.100-1.600-7-4.800-7-9V6Z"/>',
  schuh: '<path d="M7 4.500C7 2.500 11 2.500 11 4.500V15l-2 6-2-6ZM13 4.500c0-2 4-2 4 0V15l-2 6-2-6ZM7 9h4M13 9h4"/>',
  laden: '<path d="M5 9.500V20h14V9.500M3.500 9.500 5.500 4h13l2 5.500ZM10 20v-5h4v5"/>',
  info: '<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5M12 8h.01"/>',
  link: '<path d="M14 4.500h5.500V10M19 5l-8 8M10 5H7a2.500 2.500 0 0 0-2.500 2.500V17A2.500 2.500 0 0 0 7 19.500h9.500A2.500 2.500 0 0 0 19 17v-3"/>',
  karte: '<path d="m3.500 6.500 5.500-2 6 2 5.500-2v13l-5.500 2-6-2-5.500 2ZM9 4.500v13M15 6.500v13"/>',
  laed: '<path d="M12 4v11M7.500 11l4.500 4.500 4.500-4.500M5 20h14"/>',
  neu: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300L19.500 9M19.500 4.500V9H15"/>',
  spiel: '<path d="M8 5.500v13l10.500-6.500Z"/>',
  puls: '<path d="M3.500 12h4l2.500-6 4 12 2.500-6h4"/>',
};
export const I = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
export const reihe = (attr, icon, t, u = '', tag = 'button') =>
  `<${tag} class="zeile" ${attr}>${icon ? I(icon) : ''}<span><b>${t}</b>${u ? `<small>${u}</small>` : ''}</span>${I(tag == 'a' && !attr.includes('tel:') ? 'link' : 'rechts')}</${tag}>`;
export const rlink = (u, t, s = '', ic = '') => reihe(`href="${u}" target="_blank" rel="noopener"`, ic, t, s, 'a'),
  rtel = (k, t, s = '') => reihe(`href="tel:${TEL[k]}"`, 'tel', t, s, 'a');
export const tage = () =>
  `<div class="tage" role="group" aria-label="Reisetag, mit Höchsttemperatur in Innerferrera">${TAGE.map(d => `<button data-tag="${d}" aria-pressed="${d == S.tag}" aria-label="${lang(d)}"${d == jetzt().tag ? ' class="heut"' : ''}><span>${WT[wtag(d)]}</span><b>${+d.slice(8)}</b><small>${(x => (x ? T(x.tmax) : ''))(tagw('inn', d))}</small></button>`).join('')}</div>`;
export const kopf = (t, u, r = '') => `<header class="seite"><h1>${t}</h1>${r}${u ? `<p>${u}</p>` : ''}</header>`;
export const rega = () =>
  `<a class="zeile not" href="tel:1414">${I('tel')}<span><b>Rega anrufen, 1414</b><small>Rettung aus der Luft. Ohne Schweizer Netz: +41&nbsp;333&nbsp;333&nbsp;333</small></span></a>`;
export const mini = a =>
  (a.art == 'drin' ? !vorBild(a).includes('vorschau') : hat3d(a.id))
    ? `<img src="${vorBild(a)}" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.onerror=null;this.src='karte/vorschau/${a.id}.jpg'">`
    : '';
