/** Köşe renkli geometri araçları: engeller ve toplananlar bunlarla kurulur. Oyun yeri: +z koşana bakar */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

export type G = THREE.BufferGeometry;
export type F = (x: number, y: number, z: number) => number;
export const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

export function boya(g: G, h: number, f?: F): G {
  const c = new THREE.Color(h);
  const q = g.index ? g.toNonIndexed() : g;
  const p = q.getAttribute('position');
  const a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = f ? f(p.getX(i), p.getY(i), p.getZ(i)) : 1;
    a[i * 3] = c.r * k;
    a[i * 3 + 1] = c.g * k;
    a[i * 3 + 2] = c.b * k;
  }
  q.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return q;
}
export const kat = (l: G[]): G => mergeGeometries(l)!;
export const K = (w: number, h: number, d: number, x: number, y: number, z: number, r: number, don = 0): G => boya(new THREE.BoxGeometry(w, h, d).rotateZ(don).translate(x, y, z), r);
export const S = (r: number, x: number, y: number, z: number, h: number, sx = 1, sy = 1, sz = 1, f?: F): G => boya(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(x, y, z), h, f);
export const C = (r1: number, r0: number, b: number, x: number, y: number, z: number, h: number, n = 10): G => boya(new THREE.CylinderGeometry(r1, r0, b, n).translate(x, y, z), h);
export const T = (p: [number, number, number][], r: number, h: number, n = 8, f?: F): G => boya(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(([x, y, z]) => V(x, y, z))), n, r, 6), h, f);
export const L = (p: [number, number][], h: number, n = 14, f?: F): G => boya(new THREE.LatheGeometry(p.map(([r, y]) => new THREE.Vector2(r, y)), n), h, f);
export const teker = (x: number, z: number, r: number): G[] => [boya(new THREE.TorusGeometry(r, 0.03, 6, 18).rotateY(Math.PI / 2).translate(x, r, z), 0x2a2623), ...[0, 1, 2, 3].map((i) => boya(new THREE.BoxGeometry(0.02, r * 2, 0.025).rotateX((i * Math.PI) / 4).translate(x, r, z), 0x7a4a2a)), C(0.04, 0.04, 0.08, x, r, z, 0x3a3230)];
/** Dilimli tente: x yönünde renkleri değişir */
export const tente = (w: number, d: number, y: number, a: number, b: number, z = 0): G[] => {
  const n = 7;
  return Array.from({ length: n }, (_, i) => {
    const s = new THREE.Shape([[-d / 2, -0.14], [-d / 2, 0], [0, 0.26], [d / 2, 0], [d / 2, -0.14], [d / 2 - 0.02, -0.14], [d / 2 - 0.02, -0.02], [0, 0.23], [-d / 2 + 0.02, -0.02], [-d / 2 + 0.02, -0.14]].map(([p, q]) => new THREE.Vector2(p, q)));
    return boya(new THREE.ExtrudeGeometry(s, { depth: w / n, bevelEnabled: false }).rotateY(Math.PI / 2).translate(-w / 2 + (i * w) / n, y, z), i % 2 ? b : a);
  });
};
export const semsiye = (y: number, r: number, a: number, b: number): G[] => Array.from({ length: 8 }, (_, i) => boya(new THREE.ConeGeometry(r, 0.42, 3, 1, true, (i * Math.PI) / 4, Math.PI / 4).translate(0, y, 0), i % 2 ? a : b));
