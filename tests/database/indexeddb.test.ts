import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto'; // Injects IDBFactory, IDBKeyRange into global scope
import fs from 'fs';
import path from 'path';
import { IndexedDBQuranRepository } from '../../src/infrastructure/repositories/IndexedDBQuranRepository';
import { SURAHS_METADATA } from '../../src/core/quran/surahs';
import { CanonicalVerseRecord, TanzilManifest } from '../../scripts/quran/import-quran';
import { deleteDatabase } from '../../src/infrastructure/database/connection';

describe('IndexedDB Quran Repository & Storage Tests', () => {
  const TEST_DB_NAME = 'tadabbur_test_db';
  let repo: IndexedDBQuranRepository;

  const canonicalPath = path.resolve(process.cwd(), 'src/data/canonical/quran-uthmani.json');
  const manifestPath = path.resolve(process.cwd(), 'src/data/manifests/tanzil-manifest.json');

  const canonicalRecords: CanonicalVerseRecord[] = JSON.parse(fs.readFileSync(canonicalPath, 'utf-8'));
  const manifest: TanzilManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  beforeEach(async () => {
    await deleteDatabase(TEST_DB_NAME);
    repo = new IndexedDBQuranRepository(TEST_DB_NAME);
  });

  afterEach(async () => {
    repo.close();
    await deleteDatabase(TEST_DB_NAME);
  });

  it('reports isInitialized() as false before seeding', async () => {
    const isInit = await repo.isInitialized();
    expect(isInit).toBe(false);
  });

  it('safely seeds all 114 Surahs and 6,236 Ayahs into IndexedDB', async () => {
    const progressLog: number[] = [];
    const seedResult = await repo.seedDatabase(
      SURAHS_METADATA,
      canonicalRecords,
      manifest.files.canonicalUthmani.sha256,
      (current) => progressLog.push(current)
    );

    expect(seedResult.success).toBe(true);
    expect(seedResult.alreadySeeded).toBe(false);
    expect(seedResult.surahCount).toBe(114);
    expect(seedResult.ayahCount).toBe(6236);

    const isInitAfter = await repo.isInitialized();
    expect(isInitAfter).toBe(true);
    expect(progressLog.length).toBeGreaterThan(0);
  });

  it('is strictly idempotent: repeated seeding does not duplicate records or re-import', async () => {
    // First seed
    const firstResult = await repo.seedDatabase(
      SURAHS_METADATA,
      canonicalRecords,
      manifest.files.canonicalUthmani.sha256
    );
    expect(firstResult.alreadySeeded).toBe(false);

    // Second seed with same checksum
    const secondResult = await repo.seedDatabase(
      SURAHS_METADATA,
      canonicalRecords,
      manifest.files.canonicalUthmani.sha256
    );
    expect(secondResult.success).toBe(true);
    expect(secondResult.alreadySeeded).toBe(true);

    // Verify Surahs count is still exactly 114
    const allSurahs = await repo.getAllSurahs();
    expect(allSurahs.length).toBe(114);
  });

  it('retrieves Surah metadata by ID', async () => {
    await repo.seedDatabase(SURAHS_METADATA, canonicalRecords, manifest.files.canonicalUthmani.sha256);

    const fatiha = await repo.getSurahMetadata(1);
    expect(fatiha).not.toBeNull();
    expect(fatiha?.nameAr).toBe('الفاتحة');
    expect(fatiha?.totalVerses).toBe(7);

    const baqarah = await repo.getSurahMetadata(2);
    expect(baqarah?.nameAr).toBe('البقرة');
    expect(baqarah?.totalVerses).toBe(286);

    const invalid = await repo.getSurahMetadata(999);
    expect(invalid).toBeNull();
  });

  it('retrieves a single Ayah by coordinate', async () => {
    await repo.seedDatabase(SURAHS_METADATA, canonicalRecords, manifest.files.canonicalUthmani.sha256);

    // Ayat al-Kursi (2:255)
    const ayatAlKursi = await repo.getAyah(2, 255);
    expect(ayatAlKursi).not.toBeNull();
    expect(ayatAlKursi?.surahId).toBe(2);
    expect(ayatAlKursi?.verseNumber).toBe(255);
    expect(ayatAlKursi?.textUthmani).toContain('ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ');

    // Non-existent Ayah in Surah 1
    const invalidAyah = await repo.getAyah(1, 10);
    expect(invalidAyah).toBeNull();
  });

  it('retrieves a continuous range of Ayahs in order', async () => {
    await repo.seedDatabase(SURAHS_METADATA, canonicalRecords, manifest.files.canonicalUthmani.sha256);

    // Surah 3: 13-15
    const range = await repo.getAyahsRange(3, 13, 15);
    expect(range.length).toBe(3);
    expect(range[0].verseNumber).toBe(13);
    expect(range[1].verseNumber).toBe(14);
    expect(range[2].verseNumber).toBe(15);
  });

  it('retrieves a discrete list of Ayahs: [5, 7, 9]', async () => {
    await repo.seedDatabase(SURAHS_METADATA, canonicalRecords, manifest.files.canonicalUthmani.sha256);

    const list = await repo.getAyahsList(4, [5, 7, 9]);
    expect(list.length).toBe(3);
    expect(list.map(v => v.verseNumber)).toEqual([5, 7, 9]);
  });

  it('preserves data across simulated browser reload / reopening connection', async () => {
    await repo.seedDatabase(SURAHS_METADATA, canonicalRecords, manifest.files.canonicalUthmani.sha256);
    repo.close();

    // Reopen new repository pointing to the same database
    const reopenedRepo = new IndexedDBQuranRepository(TEST_DB_NAME);
    const isInit = await reopenedRepo.isInitialized();
    expect(isInit).toBe(true);

    const ayah = await reopenedRepo.getAyah(112, 1);
    expect(ayah?.verseTextWithoutBismillah).toBe('قُلْ هُوَ ٱللَّهُ أَحَدٌ');
    expect(ayah?.textUthmani).toContain('قُلْ هُوَ ٱللَّهُ أَحَدٌ');
    reopenedRepo.close();
  });
});
