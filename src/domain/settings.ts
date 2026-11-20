export interface FavoriteVerse {
  id: string; // e.g. "2:255"
  surahId: number;
  verseNumber: number;
  surahNameAr: string;
  surahNameEn: string;
  textUthmani: string;
  createdAt: number;
  notes?: string;
}

export interface AppSettings {
  language: 'ar' | 'en';
  theme: 'light' | 'dark';
  quranFontSize: 'normal' | 'large' | 'xlarge';
  reducedMotion: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  language: 'ar',
  theme: 'light',
  quranFontSize: 'large',
  reducedMotion: false
};
