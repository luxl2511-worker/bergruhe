// Verbindung zur Garmin Cirqa einrichten und Aufzeichnungen einlesen.
import { TAGE } from './inhalt.js';
import { $, LS } from './kern.js';
import { S } from './zustand.js';
import { stand } from './laden.js';
import { zuTab } from './navi.js';
import { TB, eigene, garmin, ivKey } from './tagebuch.js';
import { zeig } from './blatt.js';
import { mal } from './seite.js';

export function cirqa(msg = '') {
  const k = ivKey();
  zeig(
    { art: 'cirqa' },
    `${k && TB.fehler != 'key' ? '<h1>Garmin Cirqa</h1><p>Das Band zeichnet auf, dein Tagebuch füllt sich von selbst.</p>' : '<h1>Cirqa verbinden</h1><p>Einmal einrichten, am besten heute im WLAN. Danach zeichnet das Band auf, und dein Tagebuch füllt sich von selbst.</p>'}
  ${k ? `<div class="hinweis ${TB.fehler == 'key' ? 'gelb' : 'ok'}"><b>${TB.fehler == 'key' ? 'Der Schlüssel passt nicht mehr' : 'Verbunden'}</b><p>${TB.fehler == 'key' ? 'Erzeuge auf intervals.icu einen neuen und trag ihn unten ein.' : TB.daten ? `${Object.values(TB.daten.w).filter(x => x.puls || x.schlaf).length} Nächte und ${TB.daten.a.length} Aktivitäten geladen, ${stand(TB.daten.stand)}.` : 'Die ersten Daten kommen mit dem nächsten Netz.'}</p></div>` : ''}
  ${k && TB.fehler != 'key' ? '<details><summary>Einrichtung ansehen</summary>' : ''}<ol class="folge"><li><b>Wege von selbst erkennen</b><p>Garmin Connect, Garmin Devices, Cirqa, Health & Wellness: Schalte Auto-Detected Activities ein und stimm der Nutzung deines Standorts zu. Ab 15 Minuten Gehen zeichnet das Band dann allein auf.</p></li>
  <li><b>Wandern auf den Knopf legen</b><p>Bei deinem Gerät unter Activity Options, Edit. Ein Druck auf das Band startet die Tour, ein zweiter beendet sie. Es vibriert beide Male.</p></li>
  <li><b>Garmin mit intervals.icu verbinden</b><p>Das ist ein kostenloser Dienst, der Garmin-Daten für eigene Apps öffnet. Anmelden, in den Einstellungen Garmin verbinden, Aktivitäten und Wellness einschalten.</p><a class="knopf" href="https://intervals.icu/settings" target="_blank" rel="noopener">intervals.icu öffnen</a></li>
  <li><b>Schlüssel eintragen</b><p>Auf derselben Seite ganz unten, Developer Settings: API Key erzeugen, kopieren, hier einfügen.</p><label class="eing"><span>API Key</span><input id="ivkey" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k ? 'Schon eingetragen' : ''}"></label><button class="knopf voll" data-ivan>${k ? 'Schlüssel ersetzen' : 'Verbinden'}</button>${k && TB.fehler != 'key' ? '' : '<p id="ivmsg" role="status">' + msg + '</p>'}</li></ol>${k && TB.fehler != 'key' ? `</details><p id="ivmsg" role="status">${msg}</p>` : ''}
  <h2>Gut zu wissen</h2><ul class="punkte"><li>Der Cirqa hat kein eigenes GPS. Das Handy muss mit, darf aber die ganze Zeit im Rucksack bleiben. Ohne Handy fehlt nur die Route.</li><li>Netz brauchst du unterwegs nicht. Das Band überträgt später.</li><li>Der Akku hält laut Garmin bis zu 10 Tage. Lade ihn vor der Abfahrt voll.</li><li>Soll jemand zu Hause mitschauen: In Garmin Connect unter Safety & Tracking, LiveTrack, Auto Start einschalten.</li><li>Der Schlüssel bleibt auf diesem Handy und geht nur an intervals.icu.</li></ul>
  <h2>Ohne Konto</h2><p>Du kannst auch eine GPX-Datei aus Garmin Connect oder einer anderen App ins Tagebuch legen.</p><label class="knopf">GPX-Datei wählen<input type="file" id="gpxein" accept=".gpx,application/gpx+xml" hidden></label>${k ? '<button class="knopf" data-ivaus>Verbindung trennen</button>' : ''}`,
  );
}
export async function ivAn() {
  const k = $('#ivkey').value.trim(),
    m = $('#ivmsg');
  if (!k) {
    m.textContent = 'Füge zuerst den Schlüssel ein.';
    return;
  }
  m.textContent = 'Prüfe den Schlüssel.';
  const alt = ivKey();
  LS.set('iv', k);
  const ok = await garmin(k);
  if (ok) {
    cirqa();
    mal();
  } else {
    if (TB.fehler == 'key') {
      LS.set('iv', alt);
      if (!alt) TB.fehler = 0;
      m.textContent = 'intervals.icu kennt diesen Schlüssel nicht. Kopiere ihn noch einmal ganz.';
    } else m.textContent = 'Gerade kein Netz. Der Schlüssel ist gespeichert, die App versucht es später noch einmal.';
  }
}
// Eigene GPX-Datei
export async function gpxEin(f) {
  try {
    const x = new DOMParser().parseFromString(await f.text(), 'text/xml'),
      P = [...x.getElementsByTagName('trkpt')]
        .map(p => [
          +p.getAttribute('lat'),
          +p.getAttribute('lon'),
          +(p.getElementsByTagName('ele')[0]?.textContent || 0),
          p.getElementsByTagName('time')[0]?.textContent,
        ])
        .filter(p => isFinite(p[0]) && p[0]);
    if (P.length < 2) throw 0;
    let km = 0,
      hm = 0,
      hr = P[0][2];
    P.forEach((p, i) => {
      if (i) km += Math.hypot((p[0] - P[i - 1][0]) * 111.2, (p[1] - P[i - 1][1]) * 111.2 * Math.cos((p[0] * Math.PI) / 180));
      if (p[2] > hr + 3) {
        hm += p[2] - hr;
        hr = p[2];
      } else if (p[2] < hr - 3) hr = p[2];
    });
    const ortsz = z => {
        const d = new Date(z);
        return isNaN(d) ? null : d.toLocaleString('sv-SE', { timeZone: 'Europe/Zurich' }).replace(' ', 'T');
      },
      t = (P[0][3] && ortsz(P[0][3])) || S.tag + 'T',
      id = 'd' + Date.now(),
      st = Math.max(1, Math.ceil(P.length / 500)),
      W = P.filter((_, i) => i % st == 0 || i == P.length - 1);
    LS.set('eigen', [
      ...eigene(),
      { id, t, typ: 'Datei', km, hm: Math.round(hm), min: P[0][3] && P.at(-1)[3] ? (new Date(P.at(-1)[3]) - new Date(P[0][3])) / 6e4 : 0 },
    ]);
    LS.set('spur.' + id, { w: W.map(p => [p[0], p[1]]), h: P[0][2] ? W.map(p => p[2]) : null });
    if (TAGE.includes(t.slice(0, 10))) S.tag = t.slice(0, 10);
    zuTab('ruhe');
    mal(1);
    $('#tagebuch')?.scrollIntoView();
  } catch {
    const m = $('#ivmsg');
    if (m) m.textContent = 'In dieser Datei steckt keine Spur. Wähle eine GPX-Datei.';
  }
}
