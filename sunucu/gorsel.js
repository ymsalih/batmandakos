/** Panelden yüklenen reklam görseli: /api/gorsel?k=<adı>. Adı içeriğinden gelir, bu yüzden sonsuza dek saklanabilir */
export function GET(req, { depo }) {
  const k = new URL(req.url).searchParams.get('k') ?? '';
  const v = /^[0-9a-f]{24}$/.test(k) && depo.gorsel(k);
  if (!v) return new Response(null, { status: 404 });
  const b = Buffer.from(v, 'base64');
  return new Response(b, { headers: { 'content-type': b[0] === 0xff ? 'image/jpeg' : 'image/webp', 'cache-control': 'public, max-age=31536000, immutable', 'x-content-type-options': 'nosniff' } });
}
