import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from 'vite';

const K = import.meta.dirname;
/** Yayındaki adres: linkin önizlemesi tam adres ister. Alan adı alınınca yalnız burası değişir */
const SITE = 'https://batmandakos.aticyazilim.workers.dev';
/** Doku çizen dosyalar: biri değişince public/m/t eskir */
export const DOKU_KODU = ['afis', 'ata', 'bulvar', 'dortyol', 'esya', 'gezi', 'geziesya', 'kulliye', 'site', 'stat', 'yerlesya', 'yol'];
export const dokuOzeti = () => {
  const h = createHash('sha1');
  for (const a of DOKU_KODU) h.update(readFileSync(join(K, `src/${a}.ts`), 'utf8').replace(/\r\n/g, '\n'));
  return h.digest('hex').slice(0, 12);
};

/**
 * Reklam paneli bilgisayarda da çalışsın: /api/… istekleri sunucu/ dosyalarına gider, veri .yerel/depo.sqlite dosyasında durur.
 * Yayındaki oyunun reklamlarına dokunmaz. Paneli yalnız bu bilgisayar açabilir.
 */
const yerelApi = {
  name: 'yerel-api',
  apply: 'serve',
  async configureServer(s) {
    const [{ yonlendir }, { yerelDepo }] = await Promise.all([import('../sunucu/yol.js'), import('../sunucu/yerel.js')]);
    const o = { depo: yerelDepo(join(K, '../.yerel/depo.sqlite')), sifre: 'batman-deneme', yerel: true };
    s.middlewares.use(async (q, c, sonra) => {
      const u = new URL(q.url, `http://${q.headers.host}`);
      if (u.pathname === '/panel') return c.writeHead(302, { location: '/panel/' }).end();
      if (!u.pathname.startsWith('/api/')) return sonra();
      if (u.pathname === '/api/panel' && !/^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress ?? '')) return c.writeHead(403).end();
      const p = [];
      for await (const b of q) p.push(b);
      const r = await yonlendir(new Request(u, { method: q.method, headers: q.headers, body: p.length ? Buffer.concat(p) : undefined }), o);
      c.writeHead(r.status, Object.fromEntries(r.headers));
      c.end(Buffer.from(await r.arrayBuffer()));
    });
  },
};

export default defineConfig(() => {
  const L = join(K, 'public/m/t/liste.json');
  const liste = existsSync(L) ? JSON.parse(readFileSync(L, 'utf8')) : { ozet: '', adlar: [] };
  const guncel = liste.ozet === dokuOzeti();
  if (!guncel) console.warn('\n  Doku kodu değişmiş, telefondaki hazır resimler eski. Telefon bunları kendisi çizer ve geç açılır.\n  Yenilemek için: npm run doku\n');
  const h = createHash('sha1');
  for (const f of readdirSync(join(K, 'public'), { recursive: true, withFileTypes: true }))
    if (f.isFile()) h.update(f.name).update(readFileSync(join(f.parentPath, f.name)));
  const surum = h.digest('hex').slice(0, 8);
  return {
    define: { __HAZIR__: JSON.stringify(guncel ? liste.adlar : []), __SURUM__: JSON.stringify(surum) },
    // İlk manzaranın adresi sayfanın kendisindedir, betik inmeden gelmeye başlar
    plugins: [{ name: 'surum', transformIndexHtml: (s) => s.replaceAll('%SURUM%', surum).replaceAll('%SITE%', SITE) }, yerelApi],
    build: { rolldownOptions: { input: [join(K, 'index.html'), join(K, 'panel/index.html')] } },
  };
});
