/** Cloudflare'de çalışan sunucu. Reklamlar ve sayılar tek bir Depo nesnesinin içindeki SQLite'ta durur */
import { DurableObject } from 'cloudflare:workers';
import { depoAc } from './depo.js';
import { yonlendir } from './yol.js';

export class Depo extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.depo = depoAc(ctx.storage.sql);
  }
  fetch(req) {
    return yonlendir(req, { depo: this.depo, sifre: this.env.PANEL_SIFRE ?? '' });
  }
}

export default {
  fetch(req, env) {
    if (!new URL(req.url).pathname.startsWith('/api/')) return env.DOSYA.fetch(req);
    return env.DEPO.get(env.DEPO.idFromName('esnaf')).fetch(req);
  },
};
