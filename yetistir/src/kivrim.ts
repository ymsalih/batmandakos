/**
 * Viraj: oyunun dünyası düz bir hattır; stadyumun çevresini dolanırken görüntü yana bükülür. Bükme çizim programının içindedir,
 * kurallar ve yerler değişmez. Miktarı izdüşüm matrisinin boş bir gözünde taşınır ki her malzemeye ayrı ayar gerekmesin;
 * güneşin gölge kamerası dikeydir, orada bükülmez ve gölge yerini şaşırmaz.
 */
import * as THREE from 'three';
import { PIST, STAT, sokakta } from './sim.ts';

/** Bundan ötesi daha fazla kaymaz (m) */
const SON = 230;
THREE.ShaderChunk.project_vertex = THREE.ShaderChunk.project_vertex.replace('gl_Position = projectionMatrix * mvPosition;', `gl_Position = projectionMatrix * mvPosition;
#ifndef DUZ_KAL
	if (projectionMatrix[2][3] < -0.5 && projectionMatrix[0][3] != 0.0) {
		float bukum = projectionMatrix[0][3];
		vec4 yerdeki = vec4( transformed, 1.0 );
		#ifdef USE_INSTANCING
			yerdeki = instanceMatrix * yerdeki;
		#endif
		float ileri = clamp( cameraPosition.z - 5.6 - ( modelMatrix * yerdeki ).z, 0.0, ${SON}.0 );
		mvPosition.xyz += viewMatrix[0].xyz * ( bukum * ileri * ileri );
		gl_Position = projectionMatrix * mvPosition;
	}
#endif
	gl_Position.w -= projectionMatrix[0][3] * mvPosition.x;`);
/** Bükülmeyecek malzeme (düz ova, ufuk) */
export const duzKal = <M extends THREE.Material>(m: M): M => ((m.defines = { ...m.defines, DUZ_KAL: '' }), m);

/** Stadyumdaki virajlar: [girişi, tam olduğu yer, gevşediği yer, bittiği yer, bükme]. Dışarıda sağa, içeride pistte sola; ikisi birbirini götürür */
const DIS: number[] = [16, 60, 262, 312, 0.0031];
const IC: number[] = [STAT.ic0 - 6, STAT.ic0 + 30, PIST - 48, PIST + 6];
const uzun = ([a, b, c, d]: number[]) => (c + d - a - b) / 2;
IC.push((-DIS[4] * uzun(DIS)) / uzun(IC));
const { smoothstep: S } = THREE.MathUtils;
export interface Viraj {
  /** Yana kayma = k · uzaklık² */
  k: number;
  /** Koşanın dünyadaki dönüşü (sağa artı, radyan) */
  yon: number;
  /** Kameranın virajın içine bakma payı: dışarıda 0–1, içeride 0–1 */
  dis: number;
  ic: number;
}
/** Dönüşün toplamı metre metre hesaplanıp saklanır */
let toplam: Float32Array | undefined;
const buk = (q: number): [number, number] => [DIS, IC].map((v) => S(q, v[0], v[1]) - S(q, v[2], v[3])) as [number, number];
export function viraj(s: number): Viraj {
  const { sokak, q } = sokakta(s);
  if (sokak.id !== 'stadyum') return { k: 0, yon: 0, dis: 0, ic: 0 };
  if (!toplam) {
    toplam = new Float32Array(sokak.uzunluk + 2);
    for (let i = 1; i < toplam.length; i++) {
      const [d, c] = buk(i - 0.5);
      toplam[i] = toplam[i - 1] + 2 * (d * DIS[4] + c * IC[4]);
    }
  }
  const [dis, ic] = buk(q);
  const i = Math.floor(q);
  return { k: dis * DIS[4] + ic * IC[4], yon: toplam[i] + (toplam[i + 1] - toplam[i]) * (q - i), dis, ic };
}
