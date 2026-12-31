// Pläne als Kalenderdatei ausgeben.
import { uhr, zuMin } from './zeit.js';
import { vorschlag } from './plan.js';
import { schrittListe } from './heute.js';

/* Kalender: das Handy meldet sich vor jedem Bus, ohne dass die App offen ist */
function kalender(d) {
  const id = vorschlag(d),
    L = schrittListe(id, d),
    z = t => {
      const m = zuMin(t) - 60,
        x = new Date(Date.parse(d + 'T00:00Z') + m * 6e4);
      return x.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
    },
    s = t => t.replace(/\s+/g, ' ').replace(/([\\;,])/g, '\\$1'),
    falt = l => l.match(/.{1,60}/gu).join('\r\n ');
  const ev = L.map((x, i) =>
    [
      'BEGIN:VEVENT',
      `UID:${d}-${i}@bergruhe`,
      'DTSTAMP:20261226T120000Z',
      'DTSTART:' + z(x.t),
      'DTEND:' + z(uhr(zuMin(x.t) + 10)),
      'SUMMARY:' + s(x.txt.slice(0, 90)),
      ...(x.bus ? ['BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + s(x.txt.slice(0, 90)), 'TRIGGER:-PT15M', 'END:VALARM'] : []),
      'END:VEVENT',
    ]
      .map(falt)
      .join('\r\n'),
  );
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Bergruhe//DE', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR', ''].join('\r\n');
}
export function kalenderRaus(d) {
  const f = new File([kalender(d)], `bergruhe-${d}.ics`, { type: 'text/calendar' }),
    l = document.createElement('a');
  l.href = URL.createObjectURL(f);
  l.download = f.name;
  l.click();
  setTimeout(() => URL.revokeObjectURL(l.href), 5e3);
}
