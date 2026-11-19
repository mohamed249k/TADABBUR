import { SurahMetadata, AyahRecord, TafsirSourceMetadata, TafsirEntry, DataPackageManifest } from './models';

/**
 * Abstract Quran data repository interface.
 * Decouples domain logic from persistence (IndexedDB on Web, SQLite on Android).
 */
export interface IQuranRepository {
  getAllSurahs(): Promise<SurahMetadata[]>;
  getSurahMetadata(surahNumber: number): Promise<SurahMetadata | null>;
  getAyah(surahNumber: number, verseNumber: number): Promise<AyahRecord | null>;
  getAyahsRange(surahNumber: number, fromVerse: number, toVerse: number): Promise<AyahRecord[]>;
  getAyahsList(surahNumber: number, verseNumbers: number[]): Promise<AyahRecord[]>;
}

/**
 * Abstract Tafsir exegesis repository interface.
 * Handles single verse queries, multi-verse ranges, and source switching.
 */
export interface ITafsirRepository {
  getActiveSource(): Promise<TafsirSourceMetadata>;
  setActiveSource(sourceId: string): Promise<void>;
  getAvailableSources(): Promise<TafsirSourceMetadata[]>;
  getTafsirEntry(sourceId: string, surahNumber: number, verseNumber: number): Promise<TafsirEntry | null>;
  getTafsirEntriesForRange(sourceId: string, surahNumber: number, fromVerse: number, toVerse: number): Promise<TafsirEntry[]>;
}

/**
 * Abstract package repository interface.
 * Manages downloading, cryptographic validation, and local storage installation.
 */
export interface IPackageRepository {
  getInstalledPackages(): Promise<DataPackageManifest[]>;
  getPackageCatalog(): Promise<DataPackageManifest[]>;
  installPackage(packageData: ArrayBuffer, manifest: DataPackageManifest): Promise<void>;
  removePackage(packageId: string): Promise<void>;
  verifyPackageIntegrity(packageId: string): Promise<boolean>;
}
