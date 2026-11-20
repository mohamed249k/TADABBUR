import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto';
import fs from 'fs';
import path from 'path';
import { IndexedDBQuranRepository } from '../../src/infrastructure/repositories/IndexedDBQuranRepository';
import { QuranRetrievalEngine } from '../../src/core/retrieval/QuranRetrievalEngine';
import { SURAHS_METADATA } from '../../src/core/quran/surahs';
import { CanonicalVerseRecord, TanzilManifest } from '../../scripts/quran/import-quran';
import { deleteDatabase } from '../../src/infrastructure/database/connection';

describe('QuranRetrievalEngine End-to-End Search & Retrieval Tests', () => {
  const TEST_DB_NAME = 'tadabbur_retrieval_test_db';
  let repo: IndexedDBQuranRepository;
  let engine: QuranRetrievalEngine;

  const canonicalPath = path.resolve(process.cwd(), 'src/data/canonical/quran-uthmani.json');
  const manifestPath = path.resolve(process.cwd(), 'src/data/manifests/tanzil-manifest.json');

  const canonicalRecords: CanonicalVerseRecord[] = JSON.parse(fs.readFileSync(canonicalPath, 'utf-8'));
  const manifest: TanzilManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  beforeEach(async () => {
    await deleteDatabase(TEST_DB_NAME);
    repo = new IndexedDBQuranRepository(TEST_DB_NAME);
    engine = new QuranRetrievalEngine(repo);
  });

  afterEach(async () => {
    repo.close();
    await deleteDatabase(TEST_DB_NAME);
  });

  it('returns DATABASE_NOT_INITIALIZED when querying unseeded storage', async () => {
    const res = await engine.resolveAndRetrieve('البقرة 255');
    expect(res.status).toBe('ERROR');
    if (res.status === 'ERROR') {
      expect(res.errorCode).toBe('DATABASE_NOT_INITIALIZED');
    }
  });

  describe('Post-Seeding Retrieval Scenarios', () => {
    beforeEach(async () => {
      await repo.seedDatabase(SURAHS_METADATA, canonicalRecords, manifest.files.canonicalUthmani.sha256);
    });

    it('retrieves single verse: "تفسير الآية 255 من سورة البقرة"', async () => {
      const res = await engine.resolveAndRetrieve('تفسير الآية 255 من سورة البقرة');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.surah.nameAr).toBe('البقرة');
        expect(res.verses.length).toBe(1);
        expect(res.verses[0].verseNumber).toBe(255);
        expect(res.verses[0].textUthmani).toContain('ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ');
        expect(res.attribution.sourceName).toBe('Tanzil Project');
      }
    });

    it('retrieves continuous verse range: "آل عمران 13-15"', async () => {
      const res = await engine.resolveAndRetrieve('آل عمران 13-15');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(3);
        expect(res.verses.length).toBe(3);
        expect(res.verses[0].verseNumber).toBe(13);
        expect(res.verses[1].verseNumber).toBe(14);
        expect(res.verses[2].verseNumber).toBe(15);
      }
    });

    it('retrieves discrete verse list: "النساء 5 و7 و9"', async () => {
      const res = await engine.resolveAndRetrieve('النساء 5 و7 و9');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(4);
        expect(res.verses.length).toBe(3);
        expect(res.verses.map(v => v.verseNumber)).toEqual([5, 7, 9]);
      }
    });

    it('retrieves English coordinate format: "Al-Baqarah 2:255"', async () => {
      const res = await engine.resolveAndRetrieve('2:255');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.verses[0].verseNumber).toBe(255);
      }
    });

    it('retrieves Eastern Arabic-Indic numerals: "البقرة ٢٥٥"', async () => {
      const res = await engine.resolveAndRetrieve('البقرة ٢٥٥');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.verses[0].verseNumber).toBe(255);
      }
    });

    it('retrieves historical alias: "بني إسرائيل 1"', async () => {
      const res = await engine.resolveAndRetrieve('بني إسرائيل 1');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(17); // Surah Al-Isra
        expect(res.verses[0].verseNumber).toBe(1);
      }
    });

    it('rejects out of bounds verse: "الفاتحة 8"', async () => {
      const res = await engine.resolveAndRetrieve('الفاتحة 8');
      expect(res.status).toBe('ERROR');
      if (res.status === 'ERROR') {
        expect(res.errorCode).toBe('VERSE_OUT_OF_BOUNDS');
        expect(res.messageAr).toContain('الفاتحة تحتوي على 7 آية فقط');
      }
    });

    it('rejects unknown Surah: "سورة الديناصور 1"', async () => {
      const res = await engine.resolveAndRetrieve('سورة الديناصور 1');
      expect(res.status).toBe('ERROR');
      if (res.status === 'ERROR') {
        expect(res.errorCode).toBe('UNKNOWN_SURAH');
      }
    });

    it('rejects empty query: ""', async () => {
      const res = await engine.resolveAndRetrieve('');
      expect(res.status).toBe('ERROR');
      if (res.status === 'ERROR') {
        expect(res.errorCode).toBe('EMPTY_QUERY');
      }
    });
  });
});
