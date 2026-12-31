// Zeichnet den gewählten Tab und die Leiste der Tabs.
import { Szene } from './szene.js';
import { $ } from './kern.js';
import { S } from './zustand.js';
import { essen } from './essen.js';
import { tafel } from './tafel.js';
import { buehneAn } from './buehne.js';
import { heute } from './heute.js';
import { kurveText, live } from './live.js';
import { raus } from './touren.js';
import { ruhe } from './ruhe.js';
import { ruhigB } from './blatt.js';

/* ---------- Steuerung ---------- */
export const TAB = {
  heute: ['Heute', '<path d="M2.500 19 9 8l4 6 3-4 5.500 9Z"/><circle cx="17.500" cy="5" r="2"/>', heute],
  raus: ['Touren', '<path d="M12 21.500v-18M12 5h6.500L21 7.500 18.500 10H12M12 12.500H6L3.500 15 6 17.500h6"/>', raus],
  essen: [
    'Essen',
    '<path d="M3.500 11.500h17a8.500 8.500 0 0 1-17 0ZM9 8c0-1.800 1.600-1.800 1.600-3.500M13.500 8c0-1.800 1.600-1.800 1.600-3.500"/>',
    essen,
  ],
  ruhe: ['Ruhe', '<path d="M3 9.500c3-3 6 3 9 0s6-1 9 0M3 14.500c3-3 6 3 9 0s6-1 9 0"/>', ruhe],
  live: ['Live', '<path d="M12 13.500v7.500M8.500 16.500a5 5 0 1 1 7 0M5.500 19a9 9 0 1 1 13 0"/><circle cx="12" cy="13" r="1"/>', live],
};
export function buehneNach() {
  if (S.tab == 'heute') buehneAn();
  else if (S.tab == 'ruhe') {
    const h = $('.buehne.ruhig');
    if (h && !Szene.zeig(h, 'platta', { tag: '2026-12-29', min: 996, wolke: 0.05, schnee: 0, nebel: 0.42 })) h.classList.add('ohne');
  }
}
const merk = () => {
  const e = document.activeElement;
  if (!e?.matches('main button,#tabs button') || !e.matches(':focus-visible')) return;
  const w = [...e.attributes]
      .filter(a => a.name.startsWith('data-'))
      .map(a => `[${a.name}="${CSS.escape(a.value)}"]`)
      .join(''),
    wo = e.closest('#tabs') ? '#tabs' : '#app';
  return w && `${wo} button${w}`;
};
export function mal(oben) {
  const fok = merk();
  if (!TAB[S.tab]) S.tab = 'heute';
  const y = scrollY,
    f = $('.filter')?.scrollLeft,
    app = $('#app'),
    alt = app.dataset.tab;
  app.innerHTML = TAB[S.tab][2]();
  app.dataset.tab = S.tab;
  if (alt && alt != S.tab && !ruhigB()) {
    app.classList.remove('rein');
    app.getBoundingClientRect();
    app.classList.add('rein');
  }
  $('#tabs').innerHTML = Object.entries(TAB)
    .map(
      ([k, v]) =>
        `<button data-tab="${k}" ${k == S.tab ? 'aria-current="page"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true">${v[1]}</svg>${v[0]}</button>`,
    )
    .join('');
  scrollTo(0, oben ? 0 : y);
  if (f && $('.filter')) $('.filter').scrollLeft = f;
  const an = $('.filter [aria-pressed=true]');
  if (an && oben) an.parentNode.scrollLeft = an.offsetLeft - 20;
  buehneNach();
  if (S.tab == 'live') {
    tafel();
    kurveText();
  }
  if (fok) $(fok)?.focus({ preventScroll: true });
}
