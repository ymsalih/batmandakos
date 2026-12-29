/** Yolda duran, her esnafın kendi yüzü olan alanlar */
export type SokakAlan = 'tavan' | 'duvar' | 'ayakli' | 'ekran' | 'otobus' | 'tak' | 'aski' | 'atla' | 'saha';
export type Alan = SokakAlan | 'giris' | 'tam';
export type Olay = SokakAlan | 'giris' | 'acildi' | 'izlendi' | 'tik';
/** Oyuna giden reklam */
export interface Esnaf {
  id: string;
  ad: string;
  kategori: string;
  /** Satın aldığı reklam alanları */
  alanlar: Alan[];
  /** Reklamın sözü */
  aciklama: string;
  /** Adresi, saatleri */
  satir: string;
  telefon: string;
  adres: string;
  renk: number;
  /** Görselin depodaki adı; yoksa boş */
  gorsel: string;
  /** İlk ve son gün (YYYY-AA-GG); boşsa sınırsız */
  bas: string;
  son: string;
}
export const KATEGORILER: Record<string, string>;
export const ALANLAR: Record<Alan, { ad: string; nerede: string; adet: number; sokak?: boolean }>;
export const SOKAK_ALAN: SokakAlan[];
export function dolu(liste: (Esnaf & { acik: boolean })[], alan: Alan, bas?: string, son?: string, haric?: string): number;
export const RENKLER: [string, string][];
export const OLAYLAR: Olay[];
