import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { defineConfig } from 'vite';

const K = import.meta.dirname;
/** Doku çizen dosyalar: biri değişince public/m/t eskir */
export const DOKU_KODU = ['afis', 'ata', 'bulvar', 'dortyol', 'esya', 'gezi', 'geziesya', 'kulliye', 'site', 'stat', 'yerlesya', 'yol'];
export const dokuOzeti = () => {
  const h = createHash('sha1');
  for (const a of DOKU_KODU) h.update(readFileSync(join(K, `src/${a}.ts`), 'utf8').replace(/\r\n/g, '\n'));
  return h.digest('hex').slice(0, 12);
};

/**
 * Reklam paneli bilgisayarda da çalışsın: /api/… istekleri api/ dosyalarına gider, veri .yerel/depo.json dosyasında durur.
 * Yayındaki oyunun reklamlarına dokunmaz. Paneli yalnız bu bilgisayar açabilir.
 */
const yerelApi = {
  name: 'yerel-api',
  apply: 'serve',
  configureServer(s) {
    process.env.KOS_YEREL ??= join(K, '../.yerel/depo.json');
    process.env.PANEL_SIFRE ??= 'batman-deneme';
    s.middlewares.use(async (q, c, sonra) => {
      const u = new URL(q.url, `http://${q.headers.host}`);
      if (u.pathname === '/panel') return c.writeHead(302, { location: '/panel/' }).end();
      const ad = /^\/api\/([a-z]+)$/.exec(u.pathname)?.[1];
      const f = ad && join(K, `../api/${ad}.js`);
      if (!f || !existsSync(f)) return sonra();
      try {
        if (ad === 'panel' && !/^(::1|127\.|::ffff:127\.)/.test(q.socket.remoteAddress ?? '')) return c.writeHead(403).end();
        const m = await import(`${pathToFileURL(f)}?${statSync(f).mtimeMs}`);
        const p = [];
        for await (const b of q) p.push(b);
        const r = await (m[q.method]?.(new Request(u, { method: q.method, headers: q.headers, body: p.length ? Buffer.concat(p) : undefined })) ?? new Response(null, { status: 405 }));
        c.writeHead(r.status, Object.fromEntries(r.headers));
        c.end(Buffer.from(await r.arrayBuffer()));
      } catch (h) {
        console.error(h);
        c.writeHead(500).end();
      }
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
    plugins: [{ name: 'surum', transformIndexHtml: (s) => s.replaceAll('%SURUM%', surum) }, yerelApi],
    build: { rolldownOptions: { input: [join(K, 'index.html'), join(K, 'panel/index.html')] } },
  };
});
