/** Sesleri arkada üretir; menü ve yükleme beklemez */
import { tinilar } from './tini.ts';
for (const t of tinilar()) postMessage(t, { transfer: [t.v.buffer] });
postMessage(null);
