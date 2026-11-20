/**
 * Real IndexedDB Implementation of IQuranRepository
 *
 * Provides high-speed, local-only querying of canonical Quranic verses
 * and Surah metadata from IndexedDB without any external network calls.
 */

import { IQuranRepository } from '../../domain/repositories';
import { SurahMetadata, AyahRecord } from '../../domain/models';
import { openDatabase } from '../database/connection';
import { STORES, INDEXES } from '../database/schema';
import { safeSeedQuranData, checkIsDatabaseSeeded, SeedProgressCallback, SeedResult } from '../database/importSafety';

export class IndexedDBQuranRepository implements IQuranRepository {
  private db: IDBDatabase | null = null;
  private readonly dbName: string;

  constructor(dbName?: string) {
    this.dbName = dbName || 'tadabbur_database';
  }

  private async getDB(): Promise<IDBDatabase> {
    if (!this.db) {
      this.db = await openDatabase(this.dbName);
    }
    return this.db;
  }

  public async isInitialized(): Promise<boolean> {
    const db = await this.getDB();
    return checkIsDatabaseSeeded(db);
  }

  public async seedDatabase(
    surahs: readonly SurahMetadata[],
    ayahs: readonly AyahRecord[],
    manifestChecksum: string,
    onProgress?: SeedProgressCallback
  ): Promise<SeedResult> {
    const db = await this.getDB();
    return safeSeedQuranData(db, surahs, ayahs, manifestChecksum, onProgress);
  }

  public async getAllSurahs(): Promise<SurahMetadata[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SURAHS, 'readonly');
      const store = tx.objectStore(STORES.SURAHS);
      const req = store.getAll();

      req.onsuccess = () => {
        const results = (req.result || []) as SurahMetadata[];
        results.sort((a, b) => a.id - b.id);
        resolve(results);
      };
      req.onerror = () => reject(req.error || new Error('Failed to retrieve Surahs from IndexedDB.'));
    });
  }

  public async getSurahMetadata(surahNumber: number): Promise<SurahMetadata | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.SURAHS, 'readonly');
      const store = tx.objectStore(STORES.SURAHS);
      const req = store.get(surahNumber);

      req.onsuccess = () => resolve((req.result as SurahMetadata) || null);
      req.onerror = () => reject(req.error || new Error(`Failed to retrieve Surah ${surahNumber}`));
    });
  }

  public async getAyah(surahNumber: number, verseNumber: number): Promise<AyahRecord | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.AYAHS, 'readonly');
      const store = tx.objectStore(STORES.AYAHS);
      const index = store.index(INDEXES.AYAHS_SURAH_VERSE);
      const req = index.get([surahNumber, verseNumber]);

      req.onsuccess = () => resolve((req.result as AyahRecord) || null);
      req.onerror = () => reject(req.error || new Error(`Failed to query Ayah (${surahNumber}:${verseNumber})`));
    });
  }

  public async getAyahsRange(surahNumber: number, fromVerse: number, toVerse: number): Promise<AyahRecord[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.AYAHS, 'readonly');
      const store = tx.objectStore(STORES.AYAHS);
      const index = store.index(INDEXES.AYAHS_SURAH_VERSE);

      const min = Math.min(fromVerse, toVerse);
      const max = Math.max(fromVerse, toVerse);
      const keyRange = IDBKeyRange.bound([surahNumber, min], [surahNumber, max]);

      const req = index.getAll(keyRange);
      req.onsuccess = () => {
        const results = (req.result || []) as AyahRecord[];
        results.sort((a, b) => a.verseNumber - b.verseNumber);
        resolve(results);
      };
      req.onerror = () => reject(req.error || new Error(`Failed to query verse range ${surahNumber}:${min}-${max}`));
    });
  }

  public async getAyahsList(surahNumber: number, verseNumbers: number[]): Promise<AyahRecord[]> {
    const db = await this.getDB();
    const sortedVerses = Array.from(new Set(verseNumbers)).sort((a, b) => a - b);
    const results: AyahRecord[] = [];

    // Query in a single readonly transaction using index lookups
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.AYAHS, 'readonly');
      const store = tx.objectStore(STORES.AYAHS);
      const index = store.index(INDEXES.AYAHS_SURAH_VERSE);

      let pending = sortedVerses.length;
      if (pending === 0) return resolve([]);

      for (const verseNum of sortedVerses) {
        const req = index.get([surahNumber, verseNum]);
        req.onsuccess = () => {
          if (req.result) {
            results.push(req.result as AyahRecord);
          }
          pending--;
          if (pending === 0) {
            results.sort((a, b) => a.verseNumber - b.verseNumber);
            resolve(results);
          }
        };
        req.onerror = () => reject(req.error || new Error(`Failed to retrieve verse ${verseNum}`));
      }
    });
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
