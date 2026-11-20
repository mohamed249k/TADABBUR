/**
 * Tafsir Repository Implementation (IndexedDB)
 *
 * Implements the ITafsirRepository contract with multi-verse range
 * resolution, scholarly source metadata management, and explicit
 * missing-commentary handling.
 */

import { ITafsirRepository } from '../../domain/repositories';
import { TafsirSourceMetadata, TafsirEntry } from '../../domain/models';
import { openDatabase } from '../database/connection';
import { STORES, INDEXES } from '../database/schema';

export class IndexedDBTafsirRepository implements ITafsirRepository {
  private db: IDBDatabase | null = null;
  private readonly dbName: string;
  private activeSourceId: string = 'ibn-kathir';

  constructor(dbName?: string) {
    this.dbName = dbName || 'tadabbur_database';
  }

  private async getDB(): Promise<IDBDatabase> {
    if (!this.db) {
      this.db = await openDatabase(this.dbName);
    }
    return this.db;
  }

  public async getActiveSource(): Promise<TafsirSourceMetadata> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_SOURCES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_SOURCES);
      const req = store.get(this.activeSourceId);

      req.onsuccess = () => {
        if (req.result) {
          resolve(req.result as TafsirSourceMetadata);
        } else {
          // Fallback metadata if not yet saved in database
          resolve({
            id: 'ibn-kathir',
            nameAr: 'تفسير القرآن العظيم',
            nameEn: 'Tafsir al-Qur\'an al-\'Azim',
            authorAr: 'الإمام الحافظ ابن كثير',
            authorEn: 'Imam Ibn Kathir',
            authorDeathHijri: 774,
            digitalEditionInfo: 'Digital transcription under verification audit',
            licenseType: 'Public Domain text (Digital edition rights pending)',
            attributionStatement: 'تفسير القرآن العظيم للإمام الحافظ ابن كثير الدمشقي',
            isDefault: true,
            isInstalled: false
          });
        }
      };
      req.onerror = () => reject(req.error || new Error('Failed to retrieve active Tafsir source.'));
    });
  }

  public async setActiveSource(sourceId: string): Promise<void> {
    this.activeSourceId = sourceId;
  }

  public async getAvailableSources(): Promise<TafsirSourceMetadata[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_SOURCES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_SOURCES);
      const req = store.getAll();

      req.onsuccess = () => resolve((req.result || []) as TafsirSourceMetadata[]);
      req.onerror = () => reject(req.error || new Error('Failed to retrieve Tafsir sources list.'));
    });
  }

  /**
   * Resolves a Tafsir entry for a specific Ayah, correctly handling
   * both single-verse commentary and multi-verse ranges.
   * If no commentary covers this Ayah, returns null (explicit unavailable state).
   */
  public async getTafsirEntry(
    sourceId: string,
    surahNumber: number,
    verseNumber: number
  ): Promise<TafsirEntry | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_ENTRIES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);
      const index = store.index(INDEXES.TAFSIR_SOURCE_SURAH);

      // Query all entries for this source and Surah
      const keyRange = IDBKeyRange.only([sourceId, surahNumber]);
      const req = index.openCursor(keyRange);

      req.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          const entry = cursor.value as TafsirEntry;
          if (entry.fromAyah <= verseNumber && entry.toAyah >= verseNumber) {
            return resolve(entry);
          }
          if (entry.fromAyah > verseNumber) {
            // Passed the target verse without matching
            return resolve(null);
          }
          cursor.continue();
        } else {
          resolve(null);
        }
      };

      req.onerror = () => reject(req.error || new Error(`Failed to query Tafsir for ${surahNumber}:${verseNumber}`));
    });
  }

  public async getTafsirEntriesForRange(
    sourceId: string,
    surahNumber: number,
    fromVerse: number,
    toVerse: number
  ): Promise<TafsirEntry[]> {
    const db = await this.getDB();
    const min = Math.min(fromVerse, toVerse);
    const max = Math.max(fromVerse, toVerse);

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_ENTRIES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);
      const index = store.index(INDEXES.TAFSIR_SOURCE_SURAH);

      const keyRange = IDBKeyRange.only([sourceId, surahNumber]);
      const req = index.openCursor(keyRange);
      const matchedEntries: TafsirEntry[] = [];
      const seenIds = new Set<string>();

      req.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          const entry = cursor.value as TafsirEntry;
          // Check range overlap: [entry.fromAyah, entry.toAyah] overlaps [min, max]
          const overlaps = entry.fromAyah <= max && entry.toAyah >= min;
          if (overlaps && !seenIds.has(entry.id)) {
            seenIds.add(entry.id);
            matchedEntries.push(entry);
          }
          cursor.continue();
        } else {
          matchedEntries.sort((a, b) => a.fromAyah - b.fromAyah);
          resolve(matchedEntries);
        }
      };

      req.onerror = () => reject(req.error || new Error(`Failed to query Tafsir entries for range ${surahNumber}:${min}-${max}`));
    });
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
