/** Seçilebilen koşanlar (modelleri: assets_src/gulistan/kisi.py) */
import type { Hal } from './sim.ts';

export interface Kosan {
  /** Modelin adı */
  id: string;
  ad: string;
  /** Seçme ekranındaki tek satırlık üstünlük */
  ne: string;
  /** Batman ağzında sona gelen hitap */
  hitap: 'lo' | 'le';
  /** Gazetede: "Simitçi, … yakaladı" */
  kimi: string;
  hal: Hal;
}

/** İlk sıradaki, açılışta ilk görünendir */
export const KOSANLAR: Kosan[] = [
  { id: 'topcu', ad: 'Topçu', ne: 'Bacağı kuvvetli: daha yükseğe zıplar', hitap: 'lo', kimi: 'koşan topçuyu', hal: { zipla: 1.1 } },
  { id: 'gerkek', ad: 'Genç Erkek', ne: 'Çabuk toparlanır: sendeleyince esnafı çabuk atlatır', hitap: 'lo', kimi: 'koşan genci', hal: { toparla: 0.65 } },
  { id: 'gkiz', ad: 'Genç Kız', ne: 'Gözü açık: yolda daha sık güç bulur', hitap: 'le', kimi: 'koşan genç kızı', hal: { gucAra: 0.7 } },
  { id: 'sdayi', ad: 'Şalvarlı Dayı', ne: 'Tecrübeli: sepet, davul ve kilim daha uzun sürer', hitap: 'lo', kimi: 'koşan dayıyı', hal: { guc: 1.4 } },
  { id: 'teyze', ad: 'Teyze', ne: 'Eli bereketli: her on tanede iki kat ikram alır', hitap: 'le', kimi: 'koşan teyzeyi', hal: { demet: 10 } },
];
