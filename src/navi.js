// Verlauf, Zurück und welche Ebene über dem Tab liegt.
import { ESSEN } from './inhalt.js';
import { $ } from './kern.js';
import { S, weg } from './zustand.js';
import { kurzN } from './teile.js';
import { geraet } from './ausruestung.js';
import { essblatt } from './essen.js';
import { berg, hat3d, kann3d } from './karte3d.js';
import { flachOrt } from './flach.js';
import { bulBlatt } from './bulletin.js';
import { lawWissen } from './lawinenwissen.js';
import { cirqa } from './cirqa.js';
import { gang } from './gang.js';
import { tiere } from './tiere.js';
import { dunkel } from './abend.js';
import { pass } from './pass.js';
import { zuBlatt } from './blatt.js';
import { wegblatt } from './tourblatt.js';
import { TAB, mal } from './seite.js';

/* ---------- Navigation ----------
   Ein Tab, darüber höchstens eine sichtbare Ebene: Blatt, 3D-Karte oder Atemübung. Regeln stehen in DESIGN.md.
   Ort.st ist der Weg über dem Tab, unten zuerst. Sichtbar ist nur der letzte Eintrag.
   Eintrag: {art, id, sicht, y}. sicht 'karte' ist die 3D-Karte derselben Sache, y die Scrollposition.
   Jeder Schritt ist ein Eintrag im Verlauf des Browsers. n zählt dort mit, damit Zurück aus der App und aus dem Browser dasselbe tut. */
export let Ort = { n: 0, tab: S.tab, y: 0, st: [] };
let reiseUhr;
let reist = false; // history.go() läuft noch
export const erwartet = new Set(); // Dialoge, die wir selbst schliessen

export const oben = () => Ort.st.at(-1);
export const tourOffen = () => Ort.st.findLast(v => v.art == 'tour')?.id || null;
// Aus einer Tour heraus sind Ausrüstung und Tiere zum Nachschlagen da, sonst wählt man dort eine Tour
export function ausTour(art) {
  const i = Ort.st.findIndex(v => v.art == art);
  return (i < 0 ? Ort.st : Ort.st.slice(0, i)).some(v => v.art == 'tour');
}
// Die Tour, deren Ablauf gerade sichtbar ist
Object.defineProperty(S, 'blatt', { get: () => (oben()?.art == 'tour' && oben().sicht != 'karte' ? oben().id : null) });

const gleich = (a, b) => a.art == b.art && (a.art == 'lawine' || (a.id || '') == (b.id || ''));
function gruppe(v, unter) {
  if (v.art == 'tour' || v.art == 'gast') return v.art;
  return ['karte', 'flach', 'geraet', 'tiere', 'dunkel'].includes(v.art) && !unter.some(x => x.art == 'tour') ? 'auswahl' : 'lexikon';
}

// Scrollposition oder Kamera merken, bevor sich etwas anderes davor schiebt
function merkeStelle() {
  const v = oben();
  if (!v) Ort.y = scrollY;
  else if ($('#blatt').open) v.y = $('#blatt').scrollTop;
  else if (window.bergStand) v.stand = window.bergStand();
  if (!reist && history.state?.n == Ort.n) schreib('replaceState', Ort);
}
// Safari lässt nur 100 Einträge in 30 Sekunden zu. Danach fehlt ein Schritt im Verlauf, die App läuft weiter
function schreib(wie, z) {
  try {
    history[wie](z, '', '#' + z.tab);
  } catch (e) {
    console.warn('Verlauf:', e.message);
  }
}

/* Ein Blatt, eine Karte oder eine Übung ist jetzt oben. Gibt zurück, ob sie es schon war.
   Liegt dieselbe Sache weiter unten, geht es dorthin zurück. Von jeder Gruppe gibt es höchstens einen Eintrag, darum endet jeder Weg nach drei Schritten. */
export function auf(v) {
  const o = oben();
  if (o && gleich(o, v)) {
    const selbe = (o.sicht || '') == (v.sicht || '') && (o.id || '') == (v.id || '');
    if (!selbe) {
      merkeStelle();
      if (o.id != v.id || ![o.sicht, v.sicht].includes('karte')) o.y = 0;
      Object.assign(o, { id: v.id, sicht: v.sicht });
      abgleich();
    }
    return selbe;
  }
  merkeStelle();
  const i = Ort.st.findIndex((x, k) => gleich(x, v) || gruppe(x, Ort.st.slice(0, k)) == gruppe(v, Ort.st));
  const unter = i < 0 ? Ort.st : Ort.st.slice(0, i);
  const neu = i >= 0 && gleich(Ort.st[i], v) ? { ...Ort.st[i], ...v } : v;
  Ort = { n: Ort.n - Ort.st.length + unter.length + 1, tab: S.tab, y: Ort.y, st: [...unter, neu] };
  abgleich();
  return false;
}

// Der Verlauf des Browsers folgt Ort. history.go() antwortet später, bis dahin wartet alles Weitere
function abgleich() {
  if (reist) return;
  Ort.tab = S.tab;
  const da = history.state?.st ? history.state.n : Ort.n - Ort.st.length;
  if (da > Ort.n) {
    reist = true;
    history.go(Ort.n - da);
    // Kommt keine Antwort, geht es trotzdem weiter. Der Wecker gilt nur für diese eine Reise
    clearTimeout(reiseUhr);
    reiseUhr = setTimeout(() => {
      reist = false;
      schreib('replaceState', Ort);
    }, 3000);
    return;
  }
  for (let n = da + 1; n <= Ort.n; n++) schreib('pushState', { ...Ort, n, st: Ort.st.slice(0, Ort.st.length - (Ort.n - n)) });
  schreib('replaceState', Ort);
}

function zurueckAuf(anzahl) {
  if (!anzahl) return;
  Ort = { ...Ort, n: Ort.n - anzahl, st: Ort.st.slice(0, -anzahl) };
  zeichneOben();
  abgleich();
}
export const zurueck = () => zurueckAuf(Math.min(1, Ort.st.length));
export const zuAlles = () => zurueckAuf(Ort.st.length);

// Ein anderer Tab ist ein neuer Schritt. Was offen war, bleibt im Verlauf darunter
export function zuTab(tab) {
  if (tab == S.tab) return zuAlles();
  merkeStelle();
  S.tab = tab;
  S.zeitWahl = null;
  Ort = { n: Ort.n + 1, tab, y: 0, st: [] };
  zeichneOben();
  abgleich();
}

export function schliesse(id) {
  const d = $('#' + id);
  if (!d.open) return;
  erwartet.add(id);
  id == 'blatt' && !oben() ? zuBlatt() : d.close();
}
export const nur = id => ['blatt', 'berg', 'atem'].forEach(x => x != id && schliesse(x));

const OEFFNE = {
  tour: v => wegblatt(v.id),
  gast: v => essblatt(v.id),
  lawine: v => (v.sicht == 'wissen' ? lawWissen('') : bulBlatt(v.id)),
  geraet: () => geraet(),
  tiere: () => tiere(),
  dunkel: () => dunkel(),
  pass: () => pass(),
  cirqa: () => cirqa(),
  gang: v => gang(v.id),
  flach: () => flachOrt(),
};
// Wie das Darunterliegende heisst, steht neben dem Pfeil zurück
export function nameVon(v) {
  if (v.art == 'tour') return kurzN(weg(v.id));
  if (v.art == 'gast') return ESSEN.find(e => e.id == v.id).name;
  if (v.art == 'karte') return { alle: 'Alle Touren', essen: 'Essen im Tal', hier: 'Wo bin ich' }[v.id];
  return { geraet: 'Ausrüstung', tiere: 'Tiere und Fotos', dunkel: 'Wenn es dunkel ist', flach: 'Wo bin ich' }[v.art] || 'Zurück';
}
// Umschalter zwischen zwei Ansichten derselben Sache, steht im Blatt und in der Karte
function wechsel(teile) {
  return `<div class="segment wechsel" role="group" aria-label="Ansicht">${teile.map(([attr, name, an]) => `<button ${attr} aria-pressed="${!!an}">${name}</button>`).join('')}</div>`;
}
export const wechselTour = (id, karte) =>
  kann3d() && hat3d(id)
    ? wechsel([
        [`data-weg="${id}"`, 'Ablauf', !karte],
        [`data-berg="tour:${id}"`, 'Karte', karte],
      ])
    : '';
export const wechselGast = (id, karte) =>
  kann3d()
    ? wechsel([
        [`data-ess="${id}"`, 'Angaben', !karte],
        [`data-berg="essen:${id}"`, 'Karte', karte],
      ])
    : '';
export const wechselLawine = (id, wissen) =>
  wechsel([
    [`data-bul="${id}"`, 'Bulletin', !wissen],
    ['data-lw=""', 'Lawinenwissen', wissen],
  ]);

export const bergName = v => (v.art == 'karte' ? v.id + (v.id == 'alle' ? '' : ':') : (v.art == 'gast' ? 'essen:' : 'tour:') + v.id);
export function bergEintrag(was) {
  const [art, id] = was.split(':');
  return art == 'tour' ? { art, id, sicht: 'karte' } : art == 'essen' && id ? { art: 'gast', id, sicht: 'karte' } : { art: 'karte', id: art };
}
function zeichneOben() {
  const v = oben();
  if (!v) return nur('');
  if (v.sicht == 'karte' || v.art == 'karte') return berg(bergName(v));
  if (!OEFFNE[v.art]) return zurueckAuf(1);
  OEFFNE[v.art](v);
  $('#blatt').scrollTop = v.y || 0;
}

addEventListener('popstate', e => {
  if (reist) {
    reist = false;
    clearTimeout(reiseUhr);
    return abgleich();
  }
  const alt = Ort;
  Ort = e.state?.st ? e.state : { n: alt.n + 1, tab: TAB[location.hash.slice(1)] ? location.hash.slice(1) : 'heute', y: 0, st: [] };
  if (!e.state?.st) schreib('replaceState', Ort);
  if (Ort.tab != S.tab) {
    S.tab = Ort.tab;
    S.zeitWahl = null;
    mal();
    scrollTo(0, Ort.y);
  }
  zeichneOben();
});
// Escape und die Zurück-Taste von Android gehen einen Schritt zurück. Ein offenes Menü der Karte schliesst zuerst
document.addEventListener('keydown', e => {
  if (e.key != 'Escape' || !$('dialog[open]')) return;
  e.preventDefault();
  if (!window.bergMenue?.(false)) zurueck();
});
for (const id of ['blatt', 'berg', 'atem']) {
  $('#' + id).addEventListener('cancel', e => {
    e.preventDefault();
    if (!window.bergMenue?.(false)) zurueck();
  });
  $('#' + id).addEventListener('close', () => {
    if (!erwartet.delete(id) && !$('dialog[open]')) zurueck();
  });
}
// Nach dem Neuladen steht man wieder dort, wo man war. Eine Übung beginnt nicht von selbst
export function navStart() {
  history.scrollRestoration = 'manual';
  const z = history.state;
  if (z?.st && z.tab == S.tab) {
    Ort = z;
    scrollTo(0, z.y);
    if (oben()?.art == 'atem') zurueck();
    else if (oben()) zeichneOben();
  } else schreib('replaceState', Ort);
}
