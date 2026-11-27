import { SurahMetadata, AyahRecord, TafsirSourceMetadata, TafsirEntry, DataPackageManifest } from './models';
import { Conversation } from './conversation';
import { FavoriteVerse, AppSettings } from './settings';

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
  saveTafsirEntries(entries: TafsirEntry[]): Promise<void>;
  isSourceInstalled(sourceId: string): Promise<boolean>;
  setSourceInstalled(sourceId: string, isInstalled: boolean): Promise<void>;
  getSourceRecordCount(sourceId: string): Promise<number>;
  getSurahRecordCount(sourceId: string, surahId: number): Promise<number>;
  deleteSourceEntries(sourceId: string): Promise<void>;
  resolveCrossReference(referenceTargetId: string): Promise<TafsirEntry | null>;
  getStorageUsage(sourceId: string): Promise<{ totalEntries: number; estimatedBytes: number }>;
  close(): void;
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

/**
 * Abstract Conversation repository interface.
 * Manages chat conversations and message history.
 */
export interface IConversationRepository {
  getAllConversations(): Promise<Conversation[]>;
  getConversation(id: string): Promise<Conversation | null>;
  saveConversation(conversation: Conversation): Promise<void>;
  deleteConversation(id: string): Promise<void>;
  clearAllConversations(): Promise<void>;
}

/**
 * Abstract Favorites repository interface.
 * Manages bookmarked Quranic verses.
 */
export interface IFavoritesRepository {
  getAllFavorites(): Promise<FavoriteVerse[]>;
  isFavorite(surahId: number, verseNumber: number): Promise<boolean>;
  addFavorite(favorite: FavoriteVerse): Promise<void>;
  removeFavorite(id: string): Promise<void>;
}

/**
 * Abstract User Settings repository interface.
 * Manages UI and reading preferences.
 */
export interface ISettingsRepository {
  getSettings(): Promise<AppSettings>;
  saveSettings(settings: AppSettings): Promise<void>;
}
