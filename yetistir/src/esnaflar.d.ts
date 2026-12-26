export type Yer = 'sokak' | 'giris' | 'tam';
export type Paket = 'bronz' | 'gumus' | 'altin';
export type Olay = 'sokak' | 'giris' | 'acildi' | 'izlendi' | 'tik';
/** Oyuna giden reklam */
export interface Esnaf {
  id: string;
  ad: string;
  kategori: string;
  paket: Paket;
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
export const YERLER: Record<Yer, string>;
export const PAKETLER: Record<Paket, { ad: string; yerler: Yer[] }>;
export const RENKLER: [string, string][];
export const OLAYLAR: Olay[];
