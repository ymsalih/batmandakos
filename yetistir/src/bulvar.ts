/**
 * Turgut Özal Bulvarı'nın akşamı: ölçüler, asfalt, gökyüzü, ışık lekeleri ve tabelalar. Hepsi oyun açılırken çizilir.
 * Yolun enine düzeni (x, m): sağda kaldırım ve binalar, koşulan yol ortada, solda refüj, onun ötesinde karşıdan gelen trafik.
 */
import * as THREE from 'three';
import { tuvalDoku } from './hazir.ts';

/** yan: ana yolla yan yolun arası (sağ şerit yan yoldur); karsi: karşıdan gelenler, üçüncüsü onların yan yoludur; karsiYan: oradaki ayraç */
export const YOL = { ref: -5.75, yan: 1.05, karsi: [-8.9, -11.05, -13.75], karsiYan: -12.4, kenar: 3.95, sag: 9.4, sol: -18.8, solKaldirim: -14.9 };
/** Ufuk ve sis aynı renktir: uzaktaki binalar göğe karışır */
export const AKSAM_SIS = 0x6a5260;

/** Bina: genişlik, yükseklik */
export const BLOK: Record<string, [number, number]> = { kule: [20, 34], lacivert: [15, 31.6], tas: [20, 28.8], kavis: [15, 30.8], turuncu: [20, 30] };
export const BLOKLAR = Object.keys(BLOK);

type C = CanvasRenderingContext2D;
export function doku(ad: string, w: number, h: number, ciz: (c: C) => void, aniso = 1): THREE.CanvasTexture {
  const t = tuvalDoku(ad, w, h, (c) => {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    ciz(c);
  });
  t.anisotropy = aniso;
  return t;
}

/** Yolun enine kesiti, 20 m'de bir yinelenir: karo kaldırım, bordür, asfalt, çizgiler, refüjün altı */
export function yolZemini(aniso: number, gunduz = false): THREE.CanvasTexture {
  const [W, H] = [2048, 1456];
  const w = YOL.sag - YOL.sol;
  const X = (x: number) => ((x - YOL.sol) / w) * W;
  const M = W / w;
  const t = doku(gunduz ? 'yol_gunduz' : 'yol_aksam', W, H, (c) => {
    let r = 7;
    const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    // Kaldırım karoları
    c.fillStyle = gunduz ? '#7e7a72' : '#8d8a86';
    c.fillRect(0, 0, W, H);
    const k = M * (gunduz ? 0.34 : 0.5);
    for (let y = 0; y < H; y += H / 40)
      for (let x = 0; x < W; x += k) {
        const g = (gunduz ? 148 : 128) + R() * 26;
        c.fillStyle = `rgb(${g},${g - 3},${g - 8})`;
        c.fillRect(x + 1, y + 1, k - 2, H / 40 - 2);
      }
    // Sarı görme engelli şeridi
    c.fillStyle = gunduz ? '#a8925a' : '#b99a42';
    c.fillRect(X(6.2), 0, M * 0.32, H);
    c.fillStyle = 'rgba(0,0,0,.18)';
    for (let y = 0; y < H; y += 12) c.fillRect(X(6.2), y, M * 0.32, 3);
    // Asfalt
    for (const [a, b] of [[-YOL.kenar - 0.4, YOL.kenar], [YOL.solKaldirim, YOL.ref - 1.45]]) {
      c.fillStyle = gunduz ? '#75757a' : '#46474b';
      c.fillRect(X(a), 0, (b - a) * M, H);
      for (let i = 0; i < 16000; i++) {
        const g = (gunduz ? 92 : 50) + R() * 62;
        c.fillStyle = `rgba(${g},${g},${g + 3},.5)`;
        c.fillRect(X(a + R() * (b - a)), R() * H, 2, 2);
      }
      // Tekerlek izi, yama, çatlak
      for (let i = 0; i < 3; i++)
        for (const s of [-0.65, 0.65]) {
          const m = X((a + b) / 2 + (i - 1) * ((b - a) / 3) + s);
          const g = c.createLinearGradient(m - 26, 0, m + 26, 0);
          g.addColorStop(0, 'rgba(20,20,24,0)');
          g.addColorStop(0.5, 'rgba(20,20,24,.24)');
          g.addColorStop(1, 'rgba(20,20,24,0)');
          c.fillStyle = g;
          c.fillRect(m - 26, 0, 52, H);
        }
      c.fillStyle = gunduz ? 'rgba(60,60,66,.22)' : 'rgba(26,26,30,.5)';
      c.fillRect(X(a + 1.1), H * 0.3, M * 1.5, H * 0.09);
      c.strokeStyle = gunduz ? 'rgba(48,48,52,.4)' : 'rgba(18,18,20,.55)';
      c.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        c.beginPath();
        let [x, y] = [X(a + R() * (b - a)), R() * H * 0.7];
        c.moveTo(x, y);
        for (let q = 0; q < 9; q++) c.lineTo((x += (R() - 0.5) * 26), (y += 16 + R() * 14));
        c.stroke();
      }
    }
    // Yan yolun asfaltı ayrı dökülmüştür, biraz açık durur
    c.fillStyle = gunduz ? 'rgba(150,140,130,.16)' : 'rgba(120,112,108,.14)';
    c.fillRect(X(YOL.yan), 0, (YOL.kenar - YOL.yan) * M, H);
    c.fillRect(X(YOL.solKaldirim), 0, (YOL.karsiYan - YOL.solKaldirim) * M, H);
    // Çizgiler: kenarlar düz, şerit araları kesik (3 m çizgi, 3.67 m boşluk)
    c.fillStyle = 'rgba(226,224,214,.86)';
    const cizgi = (x: number, kesik: boolean) => {
      if (!kesik) return c.fillRect(X(x) - 5, 0, 10, H);
      for (let i = 0; i < 3; i++) c.fillRect(X(x) - 5, (i * H) / 3, 10, H * 0.15);
    };
    for (const [x, q] of [[-3.35, false], [3.35, false], [-1.05, true], [YOL.yan - 0.15, false], [YOL.yan + 0.15, false], [-7.6, false], [-14.6, false], [-9.97, true]] as const) cizgi(x, q);
    // Bordürler
    for (const [x, b] of [[YOL.kenar, 0.3], [YOL.solKaldirim - 0.3, 0.3], [-YOL.kenar - 0.4, 0.22], [YOL.ref - 1.65, 0.22]]) {
      c.fillStyle = '#a8a49c';
      c.fillRect(X(x), 0, b * M, H);
      c.fillStyle = 'rgba(0,0,0,.35)';
      for (let y = 0; y < H; y += H / 20) c.fillRect(X(x), y, b * M, 2);
    }
    c.fillStyle = '#5a3a2a';
    c.fillRect(X(-YOL.kenar - 0.4) - 0, 0, -(-YOL.kenar - 0.4 - (YOL.ref - 1.43)) * M, H);
  }, aniso);
  t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Yaya geçidi: koşu yönünde uzanan kalın beyaz çizgiler */
export const gecitDokusu = (): THREE.CanvasTexture =>
  doku('gecit', 512, 256, (c) => {
    c.clearRect(0, 0, 512, 256);
    for (let i = 0; i < 8; i++) {
      c.fillStyle = 'rgba(228,226,218,.9)';
      c.fillRect(i * 64 + 14, 4, 36, 248);
    }
    c.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 700; i++) {
      c.fillStyle = `rgba(0,0,0,${0.15 + 0.4 * ((i * 7919) % 100) / 100})`;
      c.fillRect((i * 7331) % 512, (i * 4177) % 256, 3 + (i % 5), 2 + (i % 3));
    }
  });

/** Yumuşak ışık lekesi; üst üste binince parlar */
export function isikMat(renk: number, guc: number, tur: 'yuvarlak' | 'uzun' | 'duvar' = 'yuvarlak'): THREE.MeshBasicMaterial {
  const t = doku('', 128, 128, (c) => {
    const d = c.createImageData(128, 128);
    for (let y = 0; y < 128; y++)
      for (let x = 0; x < 128; x++) {
        const [u, v] = [(x - 63.5) / 63.5, (y - 63.5) / 63.5];
        let k = 0;
        if (tur === 'yuvarlak') k = Math.max(0, 1 - Math.hypot(u, v)) ** 2;
        else if (tur === 'uzun') k = Math.max(0, 1 - Math.abs(u)) ** 1.6 * Math.max(0, 1 - Math.abs(v)) ** 1.3;
        else k = Math.min(1, (1 - Math.abs(u)) * 5) * Math.max(0, (1 - v) / 2) ** 1.7; // üst kenardan (vitrinden) aşağı söner
        const n = 1 + (Math.random() - 0.5) * 0.04;
        d.data.set([255, 255, 255, 255 * k * n], (y * 128 + x) * 4);
      }
    c.putImageData(d, 0, 0);
  });
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
  m.color.set(renk).multiplyScalar(guc);
  return m;
}

/** Yere yatık leke */
export const leke = (w: number, l: number, y = 0.03): THREE.BufferGeometry => new THREE.PlaneGeometry(w, l).rotateX(-Math.PI / 2).translate(0, y, 0);

/** Akşam göğü: ufukta pembe-turuncu, tepede lacivert, ince bulutlar. Koşanla birlikte gider, saydamlığı akşamla artar */
export function gokKubbe(): THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial> {
  const m = new THREE.ShaderMaterial({
    uniforms: { ak: { value: 0 }, sis: { value: new THREE.Color(AKSAM_SIS) } },
    side: THREE.BackSide,
    transparent: true,
    depthWrite: false,
    vertexShader: 'varying vec3 y; void main(){ y=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `varying vec3 y; uniform float ak; uniform vec3 sis;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      void main(){
        vec3 d=normalize(y); float e=max(d.y,0.);
        vec3 c=mix(vec3(.62,.27,.17),vec3(.36,.17,.23),smoothstep(.03,.2,e));
        c=mix(c,vec3(.085,.09,.2),smoothstep(.14,.46,e));
        c=mix(c,vec3(.018,.028,.085),smoothstep(.4,.95,e));
        // Batan güneşin kalan parıltısı sol önde
        float g=pow(max(dot(normalize(vec3(d.x,0.,d.z)),normalize(vec3(-.45,0.,-1.))),0.),6.);
        c+=vec3(.55,.2,.06)*g*exp(-e*9.);
        vec2 p=d.xz/(d.y+.12); float b=n(p*vec2(.9,2.4))*.55+n(p*vec2(2.1,5.2)+7.)*.3+n(p*vec2(4.5,11.)+3.)*.15;
        c=mix(c,mix(vec3(.62,.25,.2),vec3(.1,.07,.14),smoothstep(.1,.5,e)),smoothstep(.52,.78,b)*.6*smoothstep(.02,.12,e));
        c=mix(sis,c,smoothstep(.0,.07,d.y));
        gl_FragColor=vec4(c,ak);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const g = new THREE.Mesh(new THREE.SphereGeometry(300, 32, 20), m);
  g.renderOrder = -10;
  g.frustumCulled = false;
  g.visible = false;
  return g;
}

/** Işıklı tabelalar: [yazı, zemin, harf]. İşletme değişince yalnız burası değişir; adlar uydurmadır */
const TABELA: Record<string, [string, string, string][]> = {
  kule: [['EVİN KÖŞESİ MOBİLYA', '#f2f2ee', '#a3201c'], ['KOLTUKÇU DAYI', '#1c2a3a', '#ffe9b8']],
  lacivert: [['KÖZ BAŞI DÖNER', '#8e1512', '#fff4d8'], ['BACANAK OCAKBAŞI', '#17120f', '#ffb648']],
  tas: [['ŞERBETLİ BAKLAVA', '#3a1f10', '#ffd98a'], ['TATLI KÖŞE', '#0f4a45', '#fff1cf']],
  kavis: [['LÂL MODA', '#f4efe8', '#8a1d45'], ['REKLAMIN BURADA', '#c4261b', '#ffffff']],
  turuncu: [['MAHALLE MARKET', '#c9540f', '#ffffff'], ['BU TABELA SENİN OLSUN', '#12324a', '#ffc93c']],
};
export const bulvarTabela = (aniso: number): THREE.CanvasTexture =>
  doku('tabela_bulvar', 2048, 1024, (c) => {
    BLOKLAR.forEach((b, i) =>
      TABELA[b].forEach(([yazi, bg, fg], k) => {
        const [x, y, w, h] = [k * 1024, i * 160, 1024, 160];
        c.fillStyle = bg;
        c.fillRect(x, y, w, h);
        const g = c.createLinearGradient(0, y, 0, y + h);
        g.addColorStop(0, 'rgba(255,255,255,.16)');
        g.addColorStop(1, 'rgba(0,0,0,.2)');
        c.fillStyle = g;
        c.fillRect(x, y, w, h);
        c.font = "800 104px 'Segoe UI', Arial, sans-serif";
        const s = Math.min(1, 900 / c.measureText(yazi).width);
        c.save();
        c.translate(x + w / 2, y + h / 2 + 4);
        c.scale(s, Math.min(1, s * 1.15));
        c.shadowColor = fg;
        c.shadowBlur = bg === '#f2f2ee' || bg === '#f4efe8' ? 0 : 22;
        c.fillStyle = fg;
        c.fillText(yazi, 0, 0);
        c.restore();
      }),
    );
    // Alt sıra: midyecinin yazısı
    c.fillStyle = '#123a5c';
    c.fillRect(1024, 800, 600, 112);
    c.fillStyle = '#ffe9b0';
    c.font = "900 84px 'Segoe UI', Arial, sans-serif";
    c.fillText('MİDYE DOLMA', 1324, 860, 560);
  }, aniso);
type UV = [number, number, number, number];
export const bulvarUV = (b: string, k: number): UV => {
  const i = BLOKLAR.indexOf(b);
  return [k / 2, 1 - (i + 1) * 0.15625, k / 2 + 0.5, 1 - i * 0.15625];
};
export const MIDYE_UV: UV = [0.5, 0.109375, 0.79297, 0.21875];

// ------------------------------------------------------------------ AVM'ler ve şehrin simgeleri
/** AVM yoldan bu kadar geridedir; önünde kalan yer meydandır */
export const MEYDAN = 7.5;
/** AVM önündeki 50 m'lik meydanların bulvardaki yeri: hangi AVM, hangi simge, yan duvarda hangi resim */
export const AVMLER = [
  { bas: 100, model: 'avmpark', simge: 'havuz', resim: 0 },
  { bas: 300, model: 'avmkuyu', simge: 'pompa', resim: 1 },
] as const;

/** Mağaza adları uydurmadır; her göz gerçek bir işletmeye satılabilir */
const MAGAZA: [string, string][] = [
  ['Adım Ayakkabı', '#ff6a52'], ['LÂL MODA', '#ffffff'], ['Demli Çay', '#ffc65a'], ['KÖZ BAŞI', '#ff8a3c'], ['Şerbetli', '#ffe0a0'], ['Göz Nuru Optik', '#8fd8ff'],
  ['DİCLE KİTAP', '#a8f0c8'], ['Minik Adımlar', '#ffa8cf'], ['Koltukçu Dayı', '#ffffff'], ['BACANAK TEKNO', '#7ab8ff'], ['Mahalle Market', '#9cf07c'], ['BU YER SENİN', '#ffd23c'],
];
const F = "'Segoe UI', Arial, sans-serif";
/** AVM yazıları; harflerin çevresi saydamdır */
export const avmTabela = (aniso: number): THREE.CanvasTexture =>
  doku('tabela_avm', 2048, 1024, (c) => {
    const yaz = (t: string, x: number, y: number, en: number, boy: number, renk: string, kalin = 800, isik = 0) => {
      c.font = `${kalin} ${boy}px ${F}`;
      c.fillStyle = renk;
      c.shadowColor = renk;
      c.shadowBlur = isik;
      c.fillText(t, x, y, en);
      c.shadowBlur = 0;
    };
    // Raman Park: iki dağ çizgisi ve yazı
    c.lineJoin = c.lineCap = 'round';
    c.lineWidth = 22;
    for (const [r, p] of [['#5af0e2', [[70, 200], [190, 60], [262, 142]]], ['#8cff9a', [[214, 200], [300, 100], [386, 200]]]] as const) {
      c.strokeStyle = c.shadowColor = r;
      c.shadowBlur = 24;
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    }
    c.shadowBlur = 0;
    yaz('RAMAN', 850, 136, 860, 214, '#a8f6ff', 800, 26);
    yaz('PARK', 1640, 136, 640, 214, '#a4ffae', 800, 26);
    // Kuyubaşı AVM: petrol damlası ve yazı
    c.fillStyle = '#ffb02e';
    c.beginPath();
    c.moveTo(150, 268);
    c.bezierCurveTo(190, 330, 214, 352, 214, 386);
    c.arc(150, 386, 60, 0, Math.PI);
    c.bezierCurveTo(90, 352, 112, 330, 150, 268);
    c.fill();
    yaz('KUYUBAŞI', 860, 358, 1160, 180, '#ffffff', 900, 14);
    yaz('AVM', 1720, 358, 420, 180, '#8dff6a', 900, 14);
    // Mağaza adları panosu
    const pano = (x: number, y: number, w: number, h: number, sut: number, sat: number, bas: number, zemin: string) => {
      c.fillStyle = zemin;
      c.fillRect(x, y, w, h);
      const [gw, gh] = [w / sut, h / sat];
      for (let i = 0; i < sut * sat; i++) {
        const [t, r] = MAGAZA[(i + bas) % MAGAZA.length];
        const [gx, gy] = [x + (i % sut) * gw, y + Math.floor(i / sut) * gh];
        const dolu = t === 'BU YER SENİN';
        c.fillStyle = dolu ? '#c4261b' : 'rgba(255,255,255,.07)';
        c.fillRect(gx + 7, gy + 7, gw - 14, gh - 14);
        yaz(t, gx + gw / 2, gy + gh / 2 + 3, gw - 44, Math.min(gh * 0.42, 58), dolu ? '#ffffff' : r, 800);
      }
    };
    pano(0, 448, 1024, 576, 3, 4, 3, '#111c33');
    // Yol kenarı kuleleri: üstte AVM adı, altta kiralık yüzler
    for (const [x, a, b, r] of [[1024, 'RAMAN', 'PARK', '#0f5f78'], [1232, 'KUYU', 'BAŞI', '#2d6b24']] as const) {
      c.fillStyle = '#10151d';
      c.fillRect(x, 448, 200, 576);
      c.fillStyle = r;
      c.fillRect(x, 448, 200, 150);
      yaz(a, x + 100, 494, 176, 62, '#ffffff', 900);
      yaz(b, x + 100, 556, 176, 62, '#ffffff', 900);
      ['REKLAMIN|BURADA', 'Demli|Çay', 'LÂL|MODA'].forEach((t, i) => {
        const y = 610 + i * 138;
        c.fillStyle = ['#c4261b', '#6a3a14', '#efe6dc'][i];
        c.fillRect(x + 8, y, 184, 126);
        t.split('|').forEach((s, k) => yaz(s, x + 100, y + 40 + k * 48, 164, 46, i === 2 ? '#8a1d45' : '#ffffff', 800));
      });
    }
    // Pompa kirişindeki ve kaidelerdeki yazılar
    yaz('B A T M A N', 1744, 496, 590, 96, '#15264a', 900);
    c.fillStyle = '#7a1510';
    c.fillRect(1440, 560, 608, 90);
    yaz('KARA ALTIN  ·  1940', 1744, 608, 580, 62, '#ffe9b8', 700);
    c.fillStyle = '#1f5f68';
    c.fillRect(1440, 654, 608, 90);
    pano(1440, 748, 608, 276, 2, 3, 3, '#16181c');
  }, aniso);
const U = (x: number, y: number, w: number, h: number): UV => [x / 2048, 1 - (y + h) / 1024, (x + w) / 2048, 1 - y / 1024];
export const AVM_UV = {
  raman: U(0, 0, 2048, 256), kuyu: U(40, 256, 1960, 192), pano: U(0, 448, 1024, 432), kule: [U(1024, 448, 200, 576), U(1232, 448, 200, 576)], kose: U(1440, 748, 608, 276),
  batman: U(1440, 448, 608, 96), yazi: { pompa: U(1440, 560, 608, 90) },
};

/** Meydana bakan bina yan duvarlarındaki iki büyük resim (yan yana, her biri 1:3): Hasankeyf ve petrol */
export const duvarResmi = (aniso: number): THREE.CanvasTexture =>
  doku('duvar_bulvar', 1024, 1536, (c) => {
    let r = 11;
    const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const gok = (x: number, renk: string[]) => {
      const g = c.createLinearGradient(0, 0, 0, 1536);
      renk.forEach((q, i) => g.addColorStop((i / (renk.length - 1)) * 0.8, q));
      c.fillStyle = g;
      c.fillRect(x, 0, 512, 1536);
    };
    const cok = (renk: string, p: number[][]) => {
      c.fillStyle = renk;
      c.beginPath();
      p.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.fill();
    };
    const sirt = (x0: number, y: number, dal: number, renk: string, alt = 1536) => cok(renk, [[x0, alt], ...Array.from({ length: 17 }, (_, i) => [x0 + i * 32, y + Math.sin(i * 0.9 + y) * dal + R() * dal * 0.7]), [x0 + 512, alt]]);
    const yazi = (t: string, x: number, y: number, boy: number, renk: string) => {
      c.font = `900 ${boy}px ${F}`;
      c.fillStyle = renk;
      c.fillText(t, x, y, 460);
    };
    // Hasankeyf: kayalık ve mağaralar, minare, Dicle ve eski köprünün ayakları
    gok(0, ['#1f4a5c', '#3f7f86', '#d9b27a', '#efd3a0']);
    c.fillStyle = '#f6dfae';
    c.beginPath();
    c.arc(150, 470, 74, 0, 7);
    c.fill();
    sirt(0, 640, 34, '#a98a72');
    sirt(0, 760, 26, '#8f6a4c');
    cok('#b98755', [[0, 1100], [0, 610], [60, 590], [118, 640], [150, 760], [230, 800], [262, 900], [350, 930], [512, 950], [512, 1100]]);
    for (let i = 0; i < 26; i++) {
      const [x, y] = [14 + R() * 210, 680 + R() * 330];
      if (y < 650 + x * 0.9) continue;
      c.fillStyle = '#5c3b26';
      c.beginPath();
      c.arc(x, y, 9 + R() * 8, Math.PI, 0);
      c.rect(x - 10, y, 20, 14);
      c.fill();
    }
    // Minare: silindir gövde, bilezikler, şerefe, küçük külah
    const min = c.createLinearGradient(330, 0, 412, 0);
    ['#e0b27a', '#c18a54', '#7d5230'].forEach((q, i) => min.addColorStop(i / 2, q));
    c.fillStyle = min;
    c.fillRect(334, 380, 74, 640);
    c.fillRect(320, 900, 102, 140);
    c.fillRect(322, 362, 98, 26);
    c.fillRect(350, 290, 42, 76);
    c.beginPath();
    c.arc(371, 292, 22, Math.PI, 0);
    c.fill();
    c.fillStyle = 'rgba(70,40,20,.5)';
    for (let y = 420; y < 900; y += 74) {
      c.fillRect(334, y, 74, 7);
      for (let i = 0; i < 6; i++) c.fillRect(338 + i * 12, y + 14 + (i % 2) * 9, 7, 20);
    }
    // Dicle
    const su = c.createLinearGradient(0, 1020, 0, 1536);
    ['#5fa8a4', '#2f7680', '#184652'].forEach((q, i) => su.addColorStop(i / 2, q));
    c.fillStyle = su;
    c.fillRect(0, 1030, 512, 506);
    for (const x of [40, 210, 400]) cok('#9c6d44', [[x, 1130], [x + 6, 960], [x + 30, 938], [x + 60, 946], [x + 74, 1130]]);
    c.strokeStyle = '#8d623e';
    c.lineWidth = 26;
    c.beginPath();
    c.arc(177, 1040, 66, Math.PI * 1.02, Math.PI * 1.98);
    c.stroke();
    c.fillStyle = 'rgba(240,225,180,.35)';
    for (let i = 0; i < 60; i++) c.fillRect(R() * 480, 1150 + R() * 360, 20 + R() * 60, 3);
    yazi('HASANKEYF', 256, 150, 88, '#fff1cf');
    // Petrol: günbatımı, Raman Dağı, kuleler ve at başları
    gok(512, ['#2a1c33', '#7c3140', '#d8733a', '#f2bd62']);
    c.fillStyle = '#ffe2a0';
    c.beginPath();
    c.arc(770, 700, 128, 0, 7);
    c.fill();
    sirt(512, 800, 40, '#7e3f35');
    sirt(512, 930, 24, '#4c2529');
    c.strokeStyle = '#1b1216';
    // Sondaj kulesi
    c.lineWidth = 9;
    for (const s of [-1, 1]) {
      c.beginPath();
      c.moveTo(900 + s * 74, 1080);
      c.lineTo(900 + s * 16, 360);
      c.stroke();
    }
    c.lineWidth = 5;
    for (let i = 0; i < 9; i++) {
      const [a, b] = [i / 9, (i + 1) / 9];
      const X = (t: number) => 74 - 58 * t;
      c.beginPath();
      c.moveTo(900 - X(a), 1080 - 720 * a);
      c.lineTo(900 + X(b), 1080 - 720 * b);
      c.lineTo(900 - X(b), 1080 - 720 * b);
      c.lineTo(900 + X(a), 1080 - 720 * a);
      c.stroke();
    }
    c.fillStyle = '#1b1216';
    c.fillRect(876, 336, 48, 28);
    sirt(512, 1066, 10, '#1b1216');
    // At başı
    c.lineWidth = 20;
    c.beginPath();
    c.moveTo(620, 1090);
    c.lineTo(668, 830);
    c.lineTo(724, 1090);
    c.stroke();
    c.lineWidth = 28;
    c.beginPath();
    c.moveTo(566, 800);
    c.lineTo(780, 866);
    c.stroke();
    cok('#1b1216', [[590, 742], [548, 770], [536, 818], [544, 862], [582, 838]]);
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(540, 840);
    c.lineTo(540, 1090);
    c.moveTo(770, 866);
    c.lineTo(770, 1090);
    c.stroke();
    // Toprağın altı: katmanlar, inen boru ve petrol
    for (const [y, q] of [[1150, '#3a231d'], [1230, '#5a3626'], [1310, '#3f2720'], [1400, '#0c0a0c']] as const) sirt(512, y, 9, q);
    c.fillStyle = '#d8733a';
    c.fillRect(896, 1080, 8, 350);
    c.fillRect(536, 1080, 8, 350);
    yazi('1940', 716, 1478, 84, '#f2bd62');
    yazi('KARA ALTININ', 768, 130, 70, '#ffe9b8');
    yazi('ŞEHRİ', 768, 224, 108, '#ffe9b8');
    // Boya duvara işlemiş gibi: ince sıva dokusu
    for (let i = 0; i < 9000; i++) {
      c.fillStyle = R() < 0.5 ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.05)';
      c.fillRect(R() * 1024, R() * 1536, 3, 3);
    }
  }, aniso);
