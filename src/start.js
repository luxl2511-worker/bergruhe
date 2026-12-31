// Startet die App.
import './bedienung.js';
import { nachladen } from './paket.js';
import { navStart } from './navi.js';
import { buehneNach, mal } from './seite.js';
import { frisch } from './auffrischen.js';

mal(1);
navStart();
frisch();
setTimeout(() => nachladen().catch(() => {}), 12000);
addEventListener('resize', () => buehneNach());
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
