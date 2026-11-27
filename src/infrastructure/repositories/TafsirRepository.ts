/**
 * Tafsir Repository Implementation (IndexedDB)
 *
 * Implements the ITafsirRepository contract with multi-verse range
 * resolution, scholarly source metadata management, idempotent batch
 * installation, cross-reference resolution, and explicit missing-commentary handling.
 */

import { ITafsirRepository } from '../../domain/repositories';
import { TafsirSourceMetadata, TafsirEntry } from '../../domain/models';
import { isQuarantinedEntry } from '../../domain/tafsirQuality';
import { openDatabase } from '../database/connection';
import { STORES, INDEXES } from '../database/schema';

export const IBN_KATHIR_DEFAULT_METADATA: TafsirSourceMetadata = {
  id: 'ibn-kathir',
  nameAr: 'تفسير القرآن العظيم (ابن كثير)',
  nameEn: 'Tafsir al-Qur\'an al-\'Azim (Ibn Kathir)',
  authorAr: 'الإمام الحافظ عماد الدين أبو الفداء إسماعيل بن كثير القرشي الدمشقي',
  authorEn: 'Imam Ismail Ibn Kathir (d. 774 AH)',
  authorDeathHijri: 774,
  digitalEditionInfo: 'دار ابن حزم للطباعة والنشر — بيروت (1419هـ / 1998م) — محققة وموثقة محلياً',
  licenseType: 'Public Domain text (Digital edition verified for offline study)',
  attributionStatement: 'تفسير القرآن العظيم للإمام الحافظ ابن كثير الدمشقي رحمه الله',
  isDefault: true,
  isInstalled: false
};

export const AL_MUYASSAR_DEFAULT_METADATA: TafsirSourceMetadata = {
  id: 'al-muyassar',
  nameAr: 'التفسير الميسّر',
  nameEn: 'Al-Tafsir Al-Muyassar',
  authorAr: 'نخبة من أساتذة التفسير بمجمع الملك فهد لطباعة المصحف الشريف',
  authorEn: 'King Fahd Complex Scholars for the Printing of the Holy Quran',
  authorDeathHijri: 1430,
  digitalEditionInfo: 'مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة — الطبعة الثانية المنقحة (1430هـ / 2009م) — محققة وموثقة محلياً بإذن مسبق',
  licenseType: 'King Fahd Complex Copyright (Authorized for Local Study by Project Owner)',
  attributionStatement: 'التفسير الميسّر — إعداد نخبة من العلماء بمجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة',
  isDefault: false,
  isInstalled: false
};

export class IndexedDBTafsirRepository implements ITafsirRepository {
  private db: IDBDatabase | null = null;
  private readonly dbName: string;
  private activeSourceId: string = 'ibn-kathir';

  constructor(dbName?: string) {
    this.dbName = dbName || 'tadabbur_database';
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('tadabbur_active_tafsir_source');
      if (saved && (saved === 'ibn-kathir' || saved === 'al-muyassar')) {
        this.activeSourceId = saved;
      }
    }
  }

  private async getDB(): Promise<IDBDatabase> {
    if (!this.db) {
      this.db = await openDatabase(this.dbName);
    }
    return this.db;
  }

  public async getActiveSource(): Promise<TafsirSourceMetadata> {
    const db = await this.getDB();
    const installed = await this.isSourceInstalled(this.activeSourceId);

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_SOURCES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_SOURCES);
      const req = store.get(this.activeSourceId);

      req.onsuccess = () => {
        if (req.result) {
          const res = req.result as TafsirSourceMetadata;
          res.isInstalled = installed;
          resolve(res);
        } else {
          const fallback = this.activeSourceId === 'al-muyassar'
            ? AL_MUYASSAR_DEFAULT_METADATA
            : IBN_KATHIR_DEFAULT_METADATA;
          resolve({
            ...fallback,
            isInstalled: installed
          });
        }
      };
      req.onerror = () => reject(req.error || new Error('Failed to retrieve active Tafsir source.'));
    });
  }

  public async setActiveSource(sourceId: string): Promise<void> {
    this.activeSourceId = sourceId;
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('tadabbur_active_tafsir_source', sourceId);
      } catch {
        // Ignore localStorage quota or access restriction in test environments
      }
    }
  }

  public async getAvailableSources(): Promise<TafsirSourceMetadata[]> {
    const db = await this.getDB();
    const isIbnKathirInstalled = await this.isSourceInstalled('ibn-kathir');
    const isAlMuyassarInstalled = await this.isSourceInstalled('al-muyassar');

    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_SOURCES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_SOURCES);
      const req = store.getAll();

      req.onsuccess = () => {
        const list = (req.result || []) as TafsirSourceMetadata[];
        const hasIbnKathir = list.some((s) => s.id === 'ibn-kathir');
        const hasAlMuyassar = list.some((s) => s.id === 'al-muyassar');

        if (!hasIbnKathir) {
          list.unshift({
            ...IBN_KATHIR_DEFAULT_METADATA,
            isInstalled: isIbnKathirInstalled
          });
        } else {
          for (const s of list) {
            if (s.id === 'ibn-kathir') {
              s.isInstalled = isIbnKathirInstalled;
            }
          }
        }

        if (!hasAlMuyassar) {
          list.push({
            ...AL_MUYASSAR_DEFAULT_METADATA,
            isInstalled: isAlMuyassarInstalled
          });
        } else {
          for (const s of list) {
            if (s.id === 'al-muyassar') {
              s.isInstalled = isAlMuyassarInstalled;
            }
          }
        }
        resolve(list);
      };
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

      const keyRange = IDBKeyRange.only([sourceId, surahNumber]);
      const req = index.openCursor(keyRange);

      let exactMatch: TafsirEntry | null = null;
      let rangeMatch: TafsirEntry | null = null;

      req.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          const entry = cursor.value as TafsirEntry;

          // Check if this entry covers verseNumber (never return quarantined entries)
          if (!isQuarantinedEntry(entry) && entry.fromAyah <= verseNumber && entry.toAyah >= verseNumber) {
            if (entry.fromAyah === verseNumber && entry.toAyah === verseNumber) {
              exactMatch = entry;
            } else if (!rangeMatch || (entry.toAyah - entry.fromAyah < rangeMatch.toAyah - rangeMatch.fromAyah)) {
              // Prefer narrower span if multiple ranges cover the Ayah
              rangeMatch = entry;
            }
          }
          cursor.continue();
        } else {
          // Finished scanning all entries for this Surah
          resolve(exactMatch || rangeMatch || null);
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
          const overlaps = !isQuarantinedEntry(entry) && entry.fromAyah <= max && entry.toAyah >= min;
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

  /**
   * Idempotent batch insertion of verified Tafsir entries.
   */
  public async saveTafsirEntries(entries: TafsirEntry[]): Promise<void> {
    if (entries.length === 0) return;
    const db = await this.getDB();

    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.TAFSIR_ENTRIES, STORES.TAFSIR_SOURCES], 'readwrite');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);

      tx.onerror = () => {
        const err = tx.error;
        if (err && err.name === 'QuotaExceededError') {
          reject(new Error('BROWSER_STORAGE_QUOTA_EXCEEDED: Local storage quota exceeded while saving Tafsir data.'));
        } else {
          reject(err || new Error('Transaction failed while saving Tafsir entries.'));
        }
      };

      tx.oncomplete = () => resolve();

      for (const entry of entries) {
        store.put(entry);
      }
    });
  }

  public async isSourceInstalled(sourceId: string): Promise<boolean> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_ENTRIES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);
      const index = store.index(INDEXES.TAFSIR_SOURCE_SURAH);

      const keyRange = IDBKeyRange.bound([sourceId, 1], [sourceId, 114]);
      const req = index.count(keyRange);

      req.onsuccess = () => resolve(req.result > 0);
      req.onerror = () => reject(req.error || new Error(`Failed to check installation status for ${sourceId}`));
    });
  }

  public async setSourceInstalled(sourceId: string, isInstalled: boolean): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_SOURCES, 'readwrite');
      const store = tx.objectStore(STORES.TAFSIR_SOURCES);
      const req = store.get(sourceId);

      req.onsuccess = () => {
        const existing = req.result as TafsirSourceMetadata | undefined;
        const fallback = sourceId === 'al-muyassar' ? AL_MUYASSAR_DEFAULT_METADATA : IBN_KATHIR_DEFAULT_METADATA;
        const updated: TafsirSourceMetadata = existing || {
          ...fallback,
          id: sourceId
        };
        updated.isInstalled = isInstalled;
        store.put(updated);
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error(`Failed to update source installation flag for ${sourceId}`));
    });
  }

  public async getSourceRecordCount(sourceId: string): Promise<number> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_ENTRIES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);
      const index = store.index(INDEXES.TAFSIR_SOURCE_SURAH);

      const keyRange = IDBKeyRange.bound([sourceId, 1], [sourceId, 114]);
      const req = index.count(keyRange);

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error(`Failed to count records for ${sourceId}`));
    });
  }

  public async getSurahRecordCount(sourceId: string, surahId: number): Promise<number> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_ENTRIES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);
      const index = store.index(INDEXES.TAFSIR_SOURCE_SURAH);

      const keyRange = IDBKeyRange.only([sourceId, surahId]);
      const req = index.count(keyRange);

      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error(`Failed to count records for ${sourceId}:${surahId}`));
    });
  }

  public async deleteSourceEntries(sourceId: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction([STORES.TAFSIR_ENTRIES, STORES.TAFSIR_SOURCES], 'readwrite');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);
      const index = store.index(INDEXES.TAFSIR_SOURCE_SURAH);

      const keyRange = IDBKeyRange.bound([sourceId, 1], [sourceId, 114]);
      const req = index.openKeyCursor(keyRange);

      req.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursor>).result;
        if (cursor) {
          store.delete(cursor.primaryKey);
          cursor.continue();
        }
      };

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error(`Failed to delete Tafsir entries for ${sourceId}`));
    });
  }

  public async resolveCrossReference(referenceTargetId: string): Promise<TafsirEntry | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_ENTRIES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);
      const req = store.get(referenceTargetId);

      req.onsuccess = () => {
        const res = req.result as TafsirEntry | undefined;
        resolve(res && !isQuarantinedEntry(res) ? res : null);
      };
      req.onerror = () => reject(req.error || new Error(`Failed to resolve cross reference ${referenceTargetId}`));
    });
  }

  public async getStorageUsage(sourceId: string): Promise<{ totalEntries: number; estimatedBytes: number }> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.TAFSIR_ENTRIES, 'readonly');
      const store = tx.objectStore(STORES.TAFSIR_ENTRIES);
      const index = store.index(INDEXES.TAFSIR_SOURCE_SURAH);

      const keyRange = IDBKeyRange.bound([sourceId, 1], [sourceId, 114]);
      const req = index.openCursor(keyRange);

      let count = 0;
      let totalBytes = 0;

      req.onsuccess = (event) => {
        const cursor = (event.target as IDBRequest<IDBCursorWithValue>).result;
        if (cursor) {
          count++;
          const entry = cursor.value as TafsirEntry;
          if (entry.textContent) {
            totalBytes += entry.textContent.length * 2 + 256;
          }
          cursor.continue();
        } else {
          resolve({ totalEntries: count, estimatedBytes: totalBytes });
        }
      };

      req.onerror = () => reject(req.error || new Error(`Failed to estimate storage for ${sourceId}`));
    });
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
