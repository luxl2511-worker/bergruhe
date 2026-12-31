// Holt neue Daten, wenn sie fällig sind, ohne beim Lesen zu stören.
import { TAGE } from './inhalt.js';
import { $ } from './kern.js';
import { jetzt } from './zeit.js';
import { S, weg } from './zustand.js';
import { W, fehler, lFaellig, lawine, wetter } from './laden.js';
import { ampel } from './lage.js';
import { problem } from './bulletin.js';
import { TB, garmin, ivKey } from './tagebuch.js';
import { mal } from './seite.js';

let tagAlt = jetzt().tag;
// Wetter, Lawinen und Tagebuch laden nebeneinander, damit ein langsamer Dienst die anderen nicht aufhält
let holt = null;
export const frisch = () =>
  (holt ??= (async () => {
    const t = jetzt().tag;
    if (t != tagAlt) {
      tagAlt = t;
      if (TAGE.includes(t)) S.tag = t;
      ruhig();
    }
    await Promise.all([
      !W || !W.o.dar || Date.now() - W.stand > 18e5 || fehler.w ? wetter().then(ruhig) : 0,
      lFaellig() ? lawine().then(ruhig) : 0,
      ivKey() && (!TB.daten || Date.now() - TB.daten.stand > 9e5 || TB.fehler) && TB.fehler != 'key' ? garmin().then(ruhig) : 0,
    ]);
  })()
    .catch(e => console.warn(e))
    .finally(() => (holt = null)));
let finger = 0;
addEventListener('pointerdown', () => (finger = 1), true);
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, () => (finger = 0), true);
let wartet = 0; // Neues kam, während ein Blatt offen war oder jemand schrieb: danach neu zeichnen
const ruhig = () => {
  const h = $('#blatt[open] .hinweis[data-amp]');
  if (h && S.blatt) h.outerHTML = ampel(weg(S.blatt), S.tag);
  const lp = $('#blatt[open] [data-prob]');
  if (lp && S.blatt) lp.outerHTML = problem(weg(S.blatt), S.tag);
  if (!finger && !['buch', 'sort', 'suche'].includes(document.activeElement?.id) && !$('dialog[open]')) {
    wartet = 0;
    mal();
  } else wartet = 1;
};
for (const i of ['blatt', 'berg', 'atem']) $('#' + i).addEventListener('close', () => wartet && ruhig());
addEventListener('pointerup', () => setTimeout(() => wartet && ruhig(), 400));
addEventListener('focusout', e => ['buch', 'sort', 'suche'].includes(e.target.id) && setTimeout(() => wartet && ruhig(), 50));
document.addEventListener('visibilitychange', () => {
  finger = 0;
  !document.hidden && frisch();
});
addEventListener('pageshow', e => e.persisted && frisch());
addEventListener('online', frisch);
setInterval(() => !document.hidden && frisch(), 3e5);
