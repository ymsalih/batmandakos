/** Tarayıcıda (?debug) ölçüm: import('/test/olc.ts') → OLC() her yerin çizim, üçgen ve süre ortalaması; CEK([[sokak, metre], …]) yan yana görüntü */
import './tarayici.ts';
const w = window as any;
const git = (sk: number, q: number) => {
  w.KUR(4, sk);
  const s0 = w.game.sim.s;
  w.GIT((s: any) => ((s.sendeT = 0), (s.over = false), s.s - s0 >= q));
};
w.OLC = (yer = [60, 150, 240], sokaklar?: number[]) => {
  const v = w.game.view;
  const R: Record<string, string> = {};
  const adlar = ['elma', 'carsi', 'gulistan', 'ata', 'ozal', 'istiklal', 'batiraman', 'stadyum', 'site', 'kira', 'malabadi', 'hasankeyf'];
  for (const i of sokaklar ?? adlar.keys()) {
    let [c, u, js, ciz] = [0, 0, 0, 0];
    for (const q of yer) {
      git(i, q);
      const t0 = performance.now();
      for (let k = 0; k < 60; k++) (w.game.sim.sendeT = 0), (w.game.sim.over = false), w.game.update(1 / 60);
      const t1 = performance.now();
      // Telefonda gölge iki karede bir çizilir: tek kareye bakmak yanıltır
      for (let k = 0; k < 20; k++) {
        w.game.render();
        c += v.renderer.info.render.calls / 20;
        u += v.renderer.info.render.triangles / 20;
      }
      js += (t1 - t0) / 60;
      ciz += (performance.now() - t1) / 20;
    }
    const n = yer.length;
    R[adlar[i]] = `${Math.round(c / n)} çizim, ${Math.round(u / n / 1000)}k üçgen, js ${(js / n).toFixed(2)}, çiz ${(ciz / n).toFixed(2)} ms`;
  }
  return R;
};
w.CEK = (l: [number, number][], sutun = 4, h = 812) => {
  const s = w.game.view.renderer.domElement as HTMLCanvasElement;
  document.getElementById('izg')?.remove();
  const cv = document.createElement('canvas');
  cv.id = 'izg';
  const en = Math.round((h * s.width) / s.height);
  [cv.width, cv.height] = [en * sutun, h * Math.ceil(l.length / sutun)];
  cv.style.cssText = 'position:fixed;inset:0;z-index:9999;width:100vw;height:100vh;object-fit:contain;background:#000';
  document.body.append(cv);
  l.forEach(([sk, q], i) => {
    git(sk, q);
    w.game.render();
    cv.getContext('2d')!.drawImage(s, (i % sutun) * en, Math.floor(i / sutun) * h, en, h);
  });
};
export {};
