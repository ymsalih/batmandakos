/** Seçilebilen koşanlar (modelleri: assets_src/gulistan/kosan.py) */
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

export const KOSANLAR: Kosan[] = [
  { id: 'gerkek', ad: 'Genç Erkek', ne: 'Çabuk toparlanır: canı daha hızlı yenilenir', hitap: 'lo', kimi: 'koşan genci', hal: { can: 1.6 } },
  { id: 'gkiz', ad: 'Genç Kız', ne: 'Gözü açık: yolda daha sık güç bulur', hitap: 'le', kimi: 'koşan genç kızı', hal: { gucAra: 0.7 } },
  { id: 'topcu', ad: 'Topçu', ne: 'Bacağı kuvvetli: daha yükseğe zıplar', hitap: 'lo', kimi: 'koşan topçuyu', hal: { zipla: 1.1 } },
  { id: 'sdayi', ad: 'Şalvarlı Dayı', ne: 'Tecrübeli: sepet, davul ve kilim daha uzun sürer', hitap: 'lo', kimi: 'koşan dayıyı', hal: { guc: 1.4 } },
  { id: 'teyze', ad: 'Teyze', ne: 'Eli bereketli: her on tanede iki kat ikram alır', hitap: 'le', kimi: 'koşan teyzeyi', hal: { demet: 10 } },
];
