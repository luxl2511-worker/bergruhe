// Ein Ort für alle Klicks und Eingaben der Seite.
import { FRAGE, TAGE, UEBUNG } from './inhalt.js';
import { Szene } from './szene.js';
import { $, LS } from './kern.js';
import { lang, uhr } from './zeit.js';
import { S, weg } from './zustand.js';
import { lawine, wetter } from './laden.js';
import { R } from './wetter.js';
import { setz } from './regeln.js';
import { nurFrueh, setzFrueh } from './fahrt.js';
import { ablauf, achtung, vorschlag, wissen } from './plan.js';
import { gross1 } from './teile.js';
import { geraet } from './ausruestung.js';
import { essblatt } from './essen.js';
import { K, klang } from './klang.js';
import { berg } from './karte3d.js';
import { speichern } from './paket.js';
import { K2, flachOrt, lagen } from './flach.js';
import { gpx, profilMal } from './profil.js';
import { oben, zuAlles, zuTab, zurueck } from './navi.js';
import { bulBlatt } from './bulletin.js';
import { lawWissen } from './lawinenwissen.js';
import { TB, eigene } from './tagebuch.js';
import { cirqa, gpxEin, ivAn } from './cirqa.js';
import { gang } from './gang.js';
import { kalenderRaus } from './kalender.js';
import { tiere } from './tiere.js';
import { dunkel } from './abend.js';
import { pass, passWeg } from './pass.js';
import { szeneFuer, zeitText } from './buehne.js';
import { kurveText } from './live.js';
import { suchMal } from './touren.js';
import { sortW } from './sortieren.js';
import { buch } from './ruhe.js';
import { ruhigB } from './blatt.js';
import { wegblatt } from './tourblatt.js';
import { atemEnde, atmen } from './uebung.js';
import { mal } from './seite.js';

document.addEventListener('click', e => {
  const b = e.target.closest('button,a');
  if (e.target.id == 'blatt') return zuAlles();
  if (!b) return;
  const x = b.dataset;
  if (x.tab) {
    const da = x.tab == S.tab;
    if (da && !oben() && !x.ziel) return scrollTo({ top: 0, behavior: ruhigB() ? 'auto' : 'smooth' });
    zuTab(x.tab);
    if (!da) mal(1);
    if (x.ziel) $('#' + x.ziel)?.scrollIntoView();
  } else if (x.tag) {
    if ('hoch' in x) scrollTo(0, 0);
    const t = $('#buch');
    t && buch(t);
    S.tag = x.tag;
    S.zeitWahl = null;
    mal();
  } else if (x.weg) {
    if (x.am && x.am != S.tag) {
      S.tag = x.am;
      mal();
    }
    wegblatt(x.weg);
  } else if (x.berg) berg(x.berg);
  else if ('klein' in x) {
    zuTab('raus');
    S.filter = 'klein';
    S.q = '';
    mal(1);
    $('div.filter').scrollIntoView();
  } else if ('flachort' in x) flachOrt();
  else if ('speichern' in x) speichern();
  else if ('zu' in x) zuAlles();
  else if ('zurueck' in x) zurueck();
  else if (x.fi) {
    S.filter = x.fi;
    mal();
    if ('hin' in x) $('div.filter').scrollIntoView();
    const f = $('.filter'),
      a = $('.filter [aria-pressed=true]');
    f.scrollLeft = a.offsetLeft - 20;
  } else if (x.ess) essblatt(x.ess);
  else if (x.gang) gang(x.gang);
  else if ('cirqa' in x) cirqa();
  else if ('ivan' in x) ivAn();
  else if ('ivaus' in x) {
    localStorage.removeItem('br.iv');
    localStorage.removeItem('br.ivd');
    Object.keys(localStorage)
      .filter(k => k.startsWith('br.spur.') && !eigene().some(y => 'br.spur.' + y.id == k))
      .forEach(k => localStorage.removeItem(k));
    TB.daten = null;
    TB.fehler = 0;
    cirqa('Die Verbindung ist getrennt, der Schlüssel gelöscht.');
    mal();
  } else if (x.kal) kalenderRaus(x.kal);
  else if ('lw' in x) lawWissen(x.lw);
  else if (x.bul) bulBlatt(x.bul);
  else if ('tiere' in x) tiere();
  else if ('dunkel' in x) dunkel();
  else if (x.natur) {
    wegblatt(x.natur);
    const h = [...document.querySelectorAll('#blatt h2')].find(h => h.textContent == 'Mit Fernglas und Kamera');
    if (h) $('#blatt').scrollTop = h.offsetTop - 28;
  } else if ('pass' in x) pass();
  else if (x.passk) {
    LS.set('pass', { ...LS.get('pass', {}), [x.passk]: !passWeg(x.passk) });
    S.blatt ? wegblatt(S.blatt) : pass();
  } else if (x.steht) {
    const v = LS.get('steht', {}),
      l = v[S.tag] || [];
    LS.set('steht', { ...v, [S.tag]: l.includes(x.steht) ? l.filter(y => y != x.steht) : [...l, x.steht] });
    wegblatt(S.blatt);
  } else if ('geraet' in x) geraet();
  else if (x.ueb) atmen(UEBUNG[x.ueb][1], UEBUNG[x.ueb]);
  else if (x.atemmin) {
    LS.set('atemmin', +x.atemmin);
    mal();
  } else if (x.atem) atmen(+x.atem);
  else if ('ende' in x) zurueck();
  else if (x.klang) {
    klang(x.klang);
    document.querySelectorAll('[data-klang]').forEach(q => q.setAttribute('aria-pressed', K.art == q.dataset.klang));
  } else if (x.halt) {
    S.halt = x.halt;
    mal();
  } else if (x.ww) {
    S.ww = x.ww;
    mal();
  } else if (x.schuhe) {
    LS.set('schuhe', x.schuhe == '1');
    geraet();
  } else if (x.auto) {
    LS.set('auto', x.auto == '1');
    mal();
  } else if ('neu' in x) {
    b.classList.add('laedt');
    Promise.all([wetter(), lawine()]).then(() => mal());
  } else if (x.gpx) gpx(x.gpx);
  else if (x.lage) {
    b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') != 'true');
    lagen();
  } else if (x.frueh) {
    setzFrueh(S.tag, x.frueh == '1');
    $('#blatt').open ? wegblatt(S.blatt) : mal();
  } else if (x.pin) {
    if (nurFrueh(x.pin, S.tag)) setzFrueh(S.tag, 'tour');
    else if (LS.get('fruehT', {})[S.tag] == 'tour') setzFrueh(S.tag, false);
    setz(S.tag, x.pin);
    zuTab('heute');
    mal(1);
  } else if ('passt' in x) {
    zuTab('raus');
    S.filter = 'passt';
    S.q = '';
    mal(1);
    $('#tourl').scrollIntoView();
  } else if ('rangl' in x) {
    zuTab('raus');
    S.filter = 'alle';
    S.q = '';
    mal(1);
    $('[data-rang]').previousElementSibling.previousElementSibling.scrollIntoView();
  } else if ('leer' in x) {
    S.q = '';
    const i = $('#suche');
    i.value = '';
    suchMal();
    i.focus({ preventScroll: true });
  } else if ('ueberall' in x) {
    S.filter = 'alle';
    mal();
    $('.filter').scrollLeft = 0;
  } else if ('ganz' in x) {
    S.ganz = 1;
    mal();
  } else if ('dreh' in x) {
    const s = sortW();
    LS.set('sort', { k: s.k, ab: !s.ab });
    mal();
    $('[data-dreh]')?.focus({ preventScroll: true });
  } else if ('spaeter' in x) {
    LS.set('versatz', x.spaeter ? { d: S.tag, id: ($('#blatt').open && S.blatt) || vorschlag(S.tag), z: x.spaeter, so: x.so ? 1 : 0 } : {});
    $('#blatt').open && S.blatt ? wegblatt(S.blatt) : mal();
  } else if ('teilen' in x) {
    const t = LS.get('buch', {}),
      s = TAGE.filter(d => t[d])
        .map(d => `${lang(d)}\n${FRAGE[d]}\n${t[d]}`)
        .join('\n\n');
    navigator.share ? navigator.share({ text: s }).catch(() => {}) : navigator.clipboard?.writeText(s).then(() => (b.textContent = 'Kopiert'));
  } else if ('ort' in x) {
    const m = $('#ortmsg');
    m.textContent = 'Suche deinen Standort.';
    navigator.geolocation
      ? navigator.geolocation.getCurrentPosition(
          p => {
            const [X, Y] = K2.z0(p.coords.latitude, p.coords.longitude, K2.z),
              u = X - K2.ox,
              v = Y - K2.oy,
              r = $('.karte').getBoundingClientRect();
            if (u < 0 || v < 0 || u > r.width || v > r.height) {
              m.textContent = 'Du bist ausserhalb dieses Kartenausschnitts.';
            } else {
              $('#ich').setAttribute('cx', u);
              $('#ich').setAttribute('cy', v);
              m.textContent = `Blau bist du, auf etwa ${R(p.coords.accuracy)} m genau.`;
            }
          },
          () => (m.textContent = 'Kein Standort. Erlaube den Zugriff in den Einstellungen.'),
          { enableHighAccuracy: true, timeout: 15000 },
        )
      : (m.textContent = 'Dieses Gerät gibt keinen Standort her.');
  }
});
// Die Tastatur verdeckt die untere Hälfte, darum rückt das Feld unter die Tagesleiste
document.addEventListener('focusin', e => {
  if (e.target.id == 'suche' && !gross1())
    setTimeout(() => document.activeElement?.id == 'suche' && $('.such').scrollIntoView({ block: 'start', behavior: 'instant' }), 250);
});
document.addEventListener('keydown', e => {
  if (e.target.id == 'suche' && e.key == 'Enter' && !gross1()) e.target.blur();
});
document.addEventListener('input', e => {
  if (e.target.id == 'suche') {
    S.q = e.target.value;
    suchMal();
  }
  if (e.target.id == 'profz') profilMal();
  if (e.target.id == 'std') kurveText();
  if (e.target.id == 'zeit') {
    S.zeitWahl = +e.target.value;
    e.target.setAttribute('aria-valuetext', uhr(S.zeitWahl) + ' Uhr');
    $('#zeitt').innerHTML = zeitText(S.tag, S.zeitWahl);
    Szene.setz(szeneFuer(S.tag, S.zeitWahl));
  }
  if (e.target.id == 'buch') buch(e.target);
});
document.addEventListener('change', e => {
  if (e.target.id == 'gpxein' && e.target.files[0]) return gpxEin(e.target.files[0]);
});
localStorage.removeItem('br.vorher'); // alte Vorbereitungsliste
$('#blatt').addEventListener('close', () => {
  $('#blatt').classList.remove('unten', 'zieht');
  S.tab == 'heute' && mal();
});
$('#atem').addEventListener('close', atemEnde);
// Termin am Abend: nur die Teile mit Zeiten neu, sonst verliert das Feld beim Tippen den Fokus
document.addEventListener('change', e => {
  if (e.target.id != 'termin' || !S.blatt) return;
  const a = weg(S.blatt),
    d = S.tag;
  LS.set('termin', { ...LS.get('termin', {}), [d]: e.target.value });
  $('#blatt [data-abl]').innerHTML = ablauf(a.id, d);
  $('#blatt [data-wissen]').innerHTML = wissen(a, d)
    .map(x => `<li>${x}</li>`)
    .join('');
  const h = $('#blatt [data-acht]');
  if (h) h.textContent = achtung(a, d);
});
document.addEventListener('change', e => {
  if (e.target.id == 'sort') {
    LS.set('sort', { k: e.target.value });
    mal();
    $('#sort')?.focus({ preventScroll: true });
  }
});
