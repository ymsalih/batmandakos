/**
 * three.js yüzey yönlerini köşe köşe nesne kurarak hesaplar; açılıştaki hesabın onda biri buna gidiyordu.
 * Aynı hesap düz dizilerle yapılır, sonuç aynıdır. Alışılmadık diziler three.js'in kendi yoluna gider.
 */
import * as THREE from 'three';

const asil = THREE.BufferGeometry.prototype.computeVertexNormals;
THREE.BufferGeometry.prototype.computeVertexNormals = function (this: THREE.BufferGeometry): void {
  const a = this.getAttribute('position') as THREE.BufferAttribute | undefined;
  const eski = this.getAttribute('normal') as THREE.BufferAttribute | undefined;
  if (!(a?.isBufferAttribute && a.array instanceof Float32Array && a.itemSize === 3) || (eski && !(eski.array instanceof Float32Array && eski.isBufferAttribute))) return asil.call(this);
  const p = a.array;
  const n = eski ? (eski.array as Float32Array).fill(0) : new Float32Array(p.length);
  const ix = this.index?.array;
  const adet = ix ? ix.length : a.count;
  for (let i = 0; i + 2 < adet; i += 3) {
    const [A, B, C] = ix ? [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3] : [i * 3, i * 3 + 3, i * 3 + 6];
    const ux = p[C] - p[B];
    const uy = p[C + 1] - p[B + 1];
    const uz = p[C + 2] - p[B + 2];
    const vx = p[A] - p[B];
    const vy = p[A + 1] - p[B + 1];
    const vz = p[A + 2] - p[B + 2];
    const x = uy * vz - uz * vy;
    const y = uz * vx - ux * vz;
    const z = ux * vy - uy * vx;
    n[A] += x; n[A + 1] += y; n[A + 2] += z;
    n[B] += x; n[B + 1] += y; n[B + 2] += z;
    n[C] += x; n[C + 1] += y; n[C + 2] += z;
  }
  for (let i = 0; i < n.length; i += 3) {
    const b = Math.sqrt(n[i] * n[i] + n[i + 1] * n[i + 1] + n[i + 2] * n[i + 2]) || 1;
    n[i] /= b; n[i + 1] /= b; n[i + 2] /= b;
  }
  if (eski) eski.needsUpdate = true;
  else this.setAttribute('normal', new THREE.BufferAttribute(n, 3));
};
