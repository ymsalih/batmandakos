/** İnsanlar: kalabalık 9 kemikli (assets_src/gulistan/insan.py), oynanan karakterler 13 kemikli (kosan.py). Yüzleri -z'ye bakar. */
import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

export type Kemik = 'Govde' | 'Bacak_L' | 'Bacak_R' | 'Baldir_L' | 'Baldir_R' | 'Kol_L' | 'Kol_R' | 'Onkol_L' | 'Onkol_R' | 'Kalca' | 'Bas' | 'Ayak_L' | 'Ayak_R' | 'Kuyruk';

interface K {
  b: THREE.Object3D;
  /** Ebeveynin dinlenme dönüşü (model ekseninde) ve kemiğin kendi dinlenme dönüşü */
  p: THREE.Quaternion;
  pi: THREE.Quaternion;
  q: THREE.Quaternion;
}

const _e = new THREE.Euler();
const _q = new THREE.Quaternion();

export class Kisi {
  root: THREE.Object3D;
  private k = new Map<string, K>();
  private ag: THREE.Mesh[] = [];
  /** Oynanan karakter: kalçası, başı ve ayağı ayrı oynar */
  tam = false;
  /** Kalçanın yerden yüksekliği ve bacak kemiklerinin boyu (m) */
  olcu = { kalca: 0.92, uyluk: 0.42, baldir: 0.41, bilek: 0.09 };

  constructor(kaynak: THREE.Object3D, mat: (m: THREE.Material) => THREE.Material) {
    this.root = new THREE.Group();
    const m = clone(kaynak);
    m.position.set(0, 0, 0);
    this.root.add(m);
    this.root.updateMatrixWorld(true);
    m.traverse((o) => {
      const s = o as THREE.SkinnedMesh;
      if (s.isMesh) {
        s.material = mat(s.material as THREE.Material);
        s.castShadow = true;
        this.ag.push(s);
        s.frustumCulled = false;
      }
      if ((o as THREE.Bone).isBone) {
        const p = o.parent!.getWorldQuaternion(new THREE.Quaternion());
        // Tek dosyada birleşince aynı adlı kemikler "_1", "_2" eki alır
        this.k.set(o.name.replace(/_\d+$/, ''), { b: o, p, pi: p.clone().invert(), q: o.quaternion.clone() });
      }
    });
    const yer = (ad: Kemik) => this.k.get(ad)!.b.getWorldPosition(new THREE.Vector3());
    const [u, b] = [yer('Bacak_L'), yer('Baldir_L')];
    this.tam = this.k.has('Kalca');
    const a = this.tam ? yer('Ayak_L') : b.clone().setY(0.09);
    this.olcu = { kalca: u.y, uyluk: u.distanceTo(b), baldir: b.distanceTo(a), bilek: a.y };
  }

  golge(acik: boolean): void {
    for (const m of this.ag) m.castShadow = acik;
  }

  /** Başka işte kullanılmadan önce bütün kemikleri dinlenme pozuna alır */
  sifirla(): void {
    for (const k of this.k.values()) k.b.quaternion.copy(k.q);
  }

  /** Kemiği model eksenlerinde döndürür: x>0 uzvu öne kaldırır, z>0 +x yanına açar */
  don(ad: Kemik, x: number, y = 0, z = 0): void {
    const k = this.k.get(ad);
    if (!k) return;
    _q.setFromEuler(_e.set(x, y, z));
    k.b.quaternion.copy(k.pi).multiply(_q).multiply(k.p).multiply(k.q);
  }

  /** Kemiğin ucunun dünya yeri */
  uc(ad: Kemik, boy: number, out: THREE.Vector3): THREE.Vector3 {
    const b = this.k.get(ad)!.b;
    b.updateWorldMatrix(true, false);
    return out.set(0, boy, 0).applyMatrix4(b.matrixWorld);
  }

  /** Yürüyüş: faz radyan, g adım açıklığı */
  yuru(f: number, g = 0.45): void {
    const s = Math.sin(f);
    this.don('Bacak_L', s * g);
    this.don('Bacak_R', -s * g);
    this.don('Baldir_L', -0.12 - Math.max(0, Math.cos(f)) * g * 1.3);
    this.don('Baldir_R', -0.12 - Math.max(0, -Math.cos(f)) * g * 1.3);
    this.don('Kol_L', -s * g * 0.8, 0, -0.06);
    this.don('Kol_R', s * g * 0.8, 0, 0.06);
    this.don('Onkol_L', 0.25 + Math.max(0, -s) * 0.3);
    this.don('Onkol_R', 0.25 + Math.max(0, s) * 0.3);
    this.don('Govde', -0.03, s * 0.05, 0);
  }

  dur(t: number): void {
    const n = Math.sin(t * 1.4) * 0.02;
    for (const u of ['Bacak_L', 'Bacak_R', 'Baldir_L', 'Baldir_R'] as const) this.don(u, 0);
    this.don('Kol_L', 0.08 + n, 0, -0.1);
    this.don('Kol_R', 0.12 - n, 0, 0.1);
    this.don('Onkol_L', 0.35);
    this.don('Onkol_R', 0.5);
    this.don('Govde', n * 0.5, n, 0);
  }
}
