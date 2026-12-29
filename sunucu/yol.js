/** /api/… isteğini dosyasına gönderir. Cloudflare'de de bilgisayarda da buradan geçilir */
import * as esnaf from './esnaf.js';
import * as gorsel from './gorsel.js';
import * as liste from './liste.js';
import * as panel from './panel.js';

const YOLLAR = { '/api/esnaf': esnaf, '/api/gorsel': gorsel, '/api/liste': liste, '/api/panel': panel };

/** o: { depo, sifre, yerel } */
export async function yonlendir(req, o) {
  const d = YOLLAR[new URL(req.url).pathname];
  if (!d) return new Response(null, { status: 404 });
  const is = { GET: d.GET, POST: d.POST }[req.method];
  if (!is) return new Response(null, { status: 405 });
  try {
    return await is(req, o);
  } catch (h) {
    console.error(h);
    return Response.json({ hata: 'Depoya ulaşılamadı, birazdan yeniden dene.' }, { status: 502 });
  }
}
