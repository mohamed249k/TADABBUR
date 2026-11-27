/**
 * IndexedDB Connection & Lifecycle Management
 *
 * Provides connection opening, upgrade migrations, closing,
 * and availability checks across browser and test environments.
 */

import { TADABBUR_DB_NAME, CURRENT_DB_VERSION, STORES, INDEXES } from './schema';

export function getIndexedDBFactory(): IDBFactory | null {
  if (typeof globalThis !== 'undefined' && globalThis.indexedDB) {
    return globalThis.indexedDB;
  }
  if (typeof window !== 'undefined' && window.indexedDB) {
    return window.indexedDB;
  }
  return null;
}

export function isIndexedDBAvailable(): boolean {
  return getIndexedDBFactory() !== null;
}

export async function openDatabase(
  dbName: string = TADABBUR_DB_NAME,
  version: number = CURRENT_DB_VERSION
): Promise<IDBDatabase> {
  const idb = getIndexedDBFactory();
  if (!idb) {
    throw new Error('IndexedDB is not supported or available in this runtime environment.');
  }

  return new Promise((resolve, reject) => {
    const request = idb.open(dbName, version);

    request.onupgradeneeded = (event: IDBVersionChangeEvent) => {
      const db = request.result;
      const oldVersion = event.oldVersion;

      if (oldVersion < 1) {
        // 1. Surahs Store
        if (!db.objectStoreNames.contains(STORES.SURAHS)) {
          const surahStore = db.createObjectStore(STORES.SURAHS, { keyPath: 'id' });
          surahStore.createIndex('by_name_ar', 'nameAr', { unique: false });
          surahStore.createIndex('by_name_en', 'nameEn', { unique: false });
        }

        // 2. Ayahs Store (Canonical + Search Text)
        if (!db.objectStoreNames.contains(STORES.AYAHS)) {
          const ayahStore = db.createObjectStore(STORES.AYAHS, { keyPath: 'id' });
          ayahStore.createIndex(INDEXES.AYAHS_SURAH_ID, 'surahId', { unique: false });
          ayahStore.createIndex(INDEXES.AYAHS_VERSE_NUMBER, 'verseNumber', { unique: false });
          ayahStore.createIndex(INDEXES.AYAHS_SURAH_VERSE, ['surahId', 'verseNumber'], { unique: true });
          ayahStore.createIndex(INDEXES.AYAHS_CLEAN_TEXT, 'textClean', { unique: false });
        }

        // 3. Tafsir Sources Metadata
        if (!db.objectStoreNames.contains(STORES.TAFSIR_SOURCES)) {
          db.createObjectStore(STORES.TAFSIR_SOURCES, { keyPath: 'id' });
        }

        // 4. Tafsir Entries (Range-aware)
        if (!db.objectStoreNames.contains(STORES.TAFSIR_ENTRIES)) {
          const tafsirStore = db.createObjectStore(STORES.TAFSIR_ENTRIES, { keyPath: 'id' });
          tafsirStore.createIndex(INDEXES.TAFSIR_SOURCE_SURAH, ['sourceId', 'surahId'], { unique: false });
          tafsirStore.createIndex(INDEXES.TAFSIR_SOURCE_RANGE, ['sourceId', 'surahId', 'fromAyah', 'toAyah'], { unique: false });
        }

        // 5. Data Packages Manifests
        if (!db.objectStoreNames.contains(STORES.DATA_PACKAGES)) {
          const pkgStore = db.createObjectStore(STORES.DATA_PACKAGES, { keyPath: 'packageId' });
          pkgStore.createIndex(INDEXES.PACKAGES_STATUS, 'validationStatus', { unique: false });
        }

        // 6. User Preferences & Settings
        if (!db.objectStoreNames.contains(STORES.USER_SETTINGS)) {
          db.createObjectStore(STORES.USER_SETTINGS, { keyPath: 'key' });
        }

        // 7. Favorites
        if (!db.objectStoreNames.contains(STORES.FAVORITES)) {
          const favStore = db.createObjectStore(STORES.FAVORITES, { keyPath: 'id' });
          favStore.createIndex('by_surah', 'surahId', { unique: false });
        }

        // 8. Search History
        if (!db.objectStoreNames.contains(STORES.SEARCH_HISTORY)) {
          db.createObjectStore(STORES.SEARCH_HISTORY, { keyPath: 'id', autoIncrement: true });
        }

        // 9. Database Metadata & Integrity Tracking
        if (!db.objectStoreNames.contains(STORES.DATABASE_METADATA)) {
          db.createObjectStore(STORES.DATABASE_METADATA, { keyPath: 'key' });
        }
      }

      if (oldVersion < 2) {
        // 10. Conversations & Chat History
        if (!db.objectStoreNames.contains(STORES.CONVERSATIONS)) {
          const convStore = db.createObjectStore(STORES.CONVERSATIONS, { keyPath: 'id' });
          convStore.createIndex('by_updatedAt', 'updatedAt', { unique: false });
        }
      }
    };

    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        db.close();
      };
      resolve(db);
    };
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB database.'));
    request.onblocked = () => {
      console.warn('[IndexedDB] Database open blocked by another tab or active connection.');
    };
  });
}

export async function deleteDatabase(dbName: string = TADABBUR_DB_NAME): Promise<void> {
  const idb = getIndexedDBFactory();
  if (!idb) return;

  return new Promise((resolve, reject) => {
    const request = idb.deleteDatabase(dbName);
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error);
    request.onblocked = () => {
      console.warn('[IndexedDB] Database deletion blocked by an open connection.');
      resolve();
    };
  });
}
