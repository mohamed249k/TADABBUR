/**
 * Safe Staged Import & Transaction Management
 *
 * Implements:
 * 1. Idempotent seeding (skips if identical verified checksum already committed).
 * 2. Atomic, staged transactional batching (prevents half-populated state).
 * 3. QuotaExceededError and abort handling.
 * 4. Best-effort persistent storage request (navigator.storage.persist()).
 */

import { STORES, DatabaseMetadataRecord } from './schema';
import { SurahMetadata, AyahRecord } from '../../domain/models';

export interface SeedProgressCallback {
  (current: number, total: number, message: string): void;
}

export interface SeedResult {
  success: boolean;
  surahCount: number;
  ayahCount: number;
  alreadySeeded: boolean;
  error?: string;
}

export async function requestPersistentStorage(): Promise<{ persisted: boolean; message: string }> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.persist) {
    try {
      const isPersisted = await navigator.storage.persist();
      return {
        persisted: isPersisted,
        message: isPersisted
          ? 'Browser granted persistent local storage.'
          : 'Storage is non-persistent (may be evicted by browser under severe storage pressure).'
      };
    } catch (err) {
      return {
        persisted: false,
        message: `Persistent storage request failed: ${(err as Error).message}`
      };
    }
  }
  return {
    persisted: false,
    message: 'Storage Persistence API not supported in this browser runtime.'
  };
}

export async function checkIsDatabaseSeeded(db: IDBDatabase, expectedChecksum?: string): Promise<boolean> {
  return new Promise((resolve) => {
    try {
      if (!db.objectStoreNames.contains(STORES.DATABASE_METADATA)) {
        return resolve(false);
      }

      const tx = db.transaction(STORES.DATABASE_METADATA, 'readonly');
      const store = tx.objectStore(STORES.DATABASE_METADATA);
      const req = store.get('quran_seeded');

      req.onsuccess = () => {
        const record = req.result as DatabaseMetadataRecord | undefined;
        if (!record || record.value !== true) {
          return resolve(false);
        }

        if (expectedChecksum) {
          const checksumReq = store.get('canonical_sha256');
          checksumReq.onsuccess = () => {
            const checksumRecord = checksumReq.result as DatabaseMetadataRecord | undefined;
            resolve(checksumRecord?.value === expectedChecksum);
          };
          checksumReq.onerror = () => resolve(false);
        } else {
          resolve(true);
        }
      };

      req.onerror = () => resolve(false);
    } catch {
      resolve(false);
    }
  });
}

/**
 * Executes a safe, idempotent staged import of Surahs and Ayahs into IndexedDB.
 * Writes records in chunks to prevent blocking the event loop, and sets
 * the 'quran_seeded' metadata key only after all records are successfully committed.
 */
export async function safeSeedQuranData(
  db: IDBDatabase,
  surahs: readonly SurahMetadata[],
  ayahs: readonly AyahRecord[],
  manifestChecksum: string,
  onProgress?: SeedProgressCallback
): Promise<SeedResult> {
  // 1. Check if already seeded with identical checksum
  const isAlreadySeeded = await checkIsDatabaseSeeded(db, manifestChecksum);
  if (isAlreadySeeded) {
    return {
      success: true,
      surahCount: surahs.length,
      ayahCount: ayahs.length,
      alreadySeeded: true
    };
  }

  // 2. Pre-validate dataset invariants before touching storage
  if (surahs.length !== 114) {
    throw new Error(`Pre-import validation failed: expected 114 Surahs, received ${surahs.length}`);
  }
  if (ayahs.length !== 6236) {
    throw new Error(`Pre-import validation failed: expected 6,236 Ayahs, received ${ayahs.length}`);
  }

  onProgress?.(0, 6236, 'Starting database seeding...');

  // 3. Stage 1: Insert all 114 Surahs in a single transaction
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORES.SURAHS], 'readwrite');
    const store = tx.objectStore(STORES.SURAHS);

    for (const s of surahs) {
      store.put(s);
    }

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Transaction failed while inserting Surahs'));
    tx.onabort = () => reject(new Error('Surah insertion transaction aborted.'));
  });

  // 4. Stage 2: Insert 6,236 Ayahs in safe batches of 500
  const BATCH_SIZE = 500;
  for (let offset = 0; offset < ayahs.length; offset += BATCH_SIZE) {
    const batch = ayahs.slice(offset, offset + BATCH_SIZE);

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction([STORES.AYAHS], 'readwrite');
      const store = tx.objectStore(STORES.AYAHS);

      for (const ayah of batch) {
        store.put(ayah);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = (e) => {
        const error = tx.error || (e.target as IDBRequest)?.error;
        if (error && error.name === 'QuotaExceededError') {
          reject(new Error('Storage quota exceeded. The device has insufficient browser storage available.'));
        } else {
          reject(error || new Error('Transaction failed while inserting Ayah batch.'));
        }
      };
      tx.onabort = () => reject(new Error('Ayah insertion transaction aborted.'));
    });

    onProgress?.(Math.min(offset + BATCH_SIZE, ayahs.length), 6236, `Importing verses: ${Math.min(offset + BATCH_SIZE, ayahs.length)} / 6236`);
  }

  // 5. Stage 3: Commit completion metadata
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORES.DATABASE_METADATA], 'readwrite');
    const store = tx.objectStore(STORES.DATABASE_METADATA);

    const now = Date.now();
    store.put({ key: 'quran_seeded', value: true, updatedAt: now });
    store.put({ key: 'canonical_sha256', value: manifestChecksum, updatedAt: now });
    store.put({ key: 'surah_count', value: surahs.length, updatedAt: now });
    store.put({ key: 'ayah_count', value: ayahs.length, updatedAt: now });
    store.put({ key: 'seeded_at', value: new Date().toISOString(), updatedAt: now });

    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error || new Error('Failed to commit database metadata.'));
  });

  onProgress?.(6236, 6236, 'Seeding complete.');

  return {
    success: true,
    surahCount: surahs.length,
    ayahCount: ayahs.length,
    alreadySeeded: false
  };
}
