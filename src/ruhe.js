// Tab Ruhe mit Übungen, Klängen und Notiz.
import { FRAGE, UEBUNG } from './inhalt.js';
import { LS, esc } from './kern.js';
import { S } from './zustand.js';
import { reihe, tage } from './teile.js';
import { K, KL } from './klang.js';
import { tagebuch } from './tagebuch.js';
import { dunkelZeilen } from './abend.js';

/* Ruhe */
export function ruhe() {
  const d = S.tag,
    t = LS.get('buch', {}),
    m = LS.get('atemmin', 5);
  return `<header class="buehne ruhig" data-blick="platta"><div class="wort"><h1>Ruhe</h1><p>Der Nebel steigt beim Einatmen und sinkt beim Ausatmen.</p></div></header>
  <section class="wann"><div class="segment" role="group" aria-label="Wie lange">${[3, 5, 10, 20].map(x => `<button data-atemmin="${x}" aria-pressed="${x == m}">${x} min</button>`).join('')}</div><button class="knopf voll breit" data-atem="${m}">Atmen</button><p class="klein leise">Du kannst das Handy hinlegen. Am Ende klingt ein Ton, stell dafür den Stummschalter aus.</p></section><div class="rand">
  <h2>Klang</h2><div class="segment" role="group" aria-label="Klang">${Object.entries(KL)
    .map(([k, v]) => `<button data-klang="${k}" aria-pressed="${K.art == k}">${v}</button>`)
    .join('')}</div>
  <h2>Wenn es dunkel ist</h2><div class="liste">${dunkelZeilen(d) || reihe('data-dunkel', 'lampe', 'Ideen für den Abend')}</div><h2>Übungen für draussen</h2><div class="liste">${Object.entries(
    UEBUNG,
  )
    .map(([k, u]) => `<button class="zeile uebung" data-ueb="${k}"><span><b>${u[0]}</b><small>${u[3]}</small></span><em>${u[1]} min</em></button>`)
    .join('')}</div>
  <h2 id="tagebuch">Tagebuch</h2></div>${tage()}<div class="rand">${tagebuch(d)}<label for="buch"><h3>${FRAGE[d]}</h3></label><textarea id="buch" placeholder="Ein Satz reicht">${esc(t[d] || '')}</textarea><p class="klein leise">Bleibt nur auf diesem Gerät.</p>${Object.values(t).some(Boolean) ? '<button class="knopf" data-teilen>Alle Einträge teilen</button>' : ''}</div>`;
}
export function buch(t) {
  const b = LS.get('buch', {});
  b[S.tag] = t.value;
  LS.set('buch', b);
}
