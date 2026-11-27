import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto';
import fs from 'fs';
import path from 'path';
import { IndexedDBTafsirRepository } from '../../src/infrastructure/repositories/TafsirRepository';
import { TafsirPackageManager } from '../../src/infrastructure/packages/TafsirPackageManager';
import { IndexedDBQuranRepository } from '../../src/infrastructure/repositories/IndexedDBQuranRepository';
import { SURAHS_METADATA } from '../../src/core/quran/surahs';
import { deleteDatabase } from '../../src/infrastructure/database/connection';
import { resolveTafsirQualityInfo, isQuarantinedEntry } from '../../src/domain/tafsirQuality';
import { TafsirEntry } from '../../src/domain/models';

describe('Tafsir Quality Transparency & Per-Record Verification Semantics', () => {
  const TEST_DB_NAME = 'tadabbur_quality_transparency_test_db';
  let tafsirRepo: IndexedDBTafsirRepository;
  let quranRepo: IndexedDBQuranRepository;
  let ibnKathirPkgMgr: TafsirPackageManager;
  let alMuyassarPkgMgr: TafsirPackageManager;

  const canonicalPath = path.resolve(process.cwd(), 'src/data/canonical/quran-uthmani.json');
  const tanzilManifestPath = path.resolve(process.cwd(), 'src/data/manifests/tanzil-manifest.json');
  const canonicalRecords = JSON.parse(fs.readFileSync(canonicalPath, 'utf-8'));
  const tanzilManifest = JSON.parse(fs.readFileSync(tanzilManifestPath, 'utf-8'));

  beforeEach(async () => {
    await deleteDatabase(TEST_DB_NAME);
    tafsirRepo = new IndexedDBTafsirRepository(TEST_DB_NAME);
    quranRepo = new IndexedDBQuranRepository(TEST_DB_NAME);

    ibnKathirPkgMgr = new TafsirPackageManager(
      tafsirRepo,
      '/data/tafsir/ibn-kathir',
      async (relPath) => fs.readFileSync(path.resolve(process.cwd(), 'public/data/tafsir/ibn-kathir', relPath.replace(/^\//, '')), 'utf-8')
    );

    alMuyassarPkgMgr = new TafsirPackageManager(
      tafsirRepo,
      '/data/tafsir/al-muyassar',
      async (relPath) => fs.readFileSync(path.resolve(process.cwd(), 'public/data/tafsir/al-muyassar', relPath.replace(/^\//, '')), 'utf-8')
    );

    await quranRepo.seedDatabase(SURAHS_METADATA, canonicalRecords, tanzilManifest.files.canonicalUthmani.sha256);
    await ibnKathirPkgMgr.installAll();
    await alMuyassarPkgMgr.installAll();
  });

  afterEach(async () => {
    tafsirRepo.close();
    quranRepo.close();
    await deleteDatabase(TEST_DB_NAME);
  });

  it('distinguishes SOURCE_VERIFIED vs STRUCTURALLY_CHECKED messages with exact required Arabic wording', async () => {
    const levelA = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 255);
    const levelB = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 2);

    expect(levelA).not.toBeNull();
    expect(levelB).not.toBeNull();

    const infoA = resolveTafsirQualityInfo(levelA!);
    const infoB = resolveTafsirQualityInfo(levelB!);

    expect(infoA.tier).toBe('SOURCE_VERIFIED');
    expect(infoA.statementAr).toBe('تمت مراجعة النص مقابل النسخة الأصلية');

    expect(infoB.tier).toBe('STRUCTURALLY_CHECKED');
    expect(infoB.statementAr).toBe('تم فحص الاستخراج والربط آليًا، ولم تتم المراجعة النصية اليدوية بالكامل');
  });

  it('preserves per-record quality inside the same Surah and across grouped multi-Ayah passages', async () => {
    // Mixed Surah 2: Ayat 255 & 55 are Level A, while 2:2 & 2:3 are Level B
    const e2_255 = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 255);
    const e2_55 = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 55);
    const e2_3 = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 3);

    expect(resolveTafsirQualityInfo(e2_255!).tier).toBe('SOURCE_VERIFIED');
    expect(resolveTafsirQualityInfo(e2_55!).tier).toBe('SOURCE_VERIFIED');
    expect(resolveTafsirQualityInfo(e2_3!).tier).toBe('STRUCTURALLY_CHECKED');

    // Grouped Level-A passage (Muhammad 47:1-3 & 47:14-15)
    const e47_1 = await tafsirRepo.getTafsirEntry('ibn-kathir', 47, 1);
    const e47_2 = await tafsirRepo.getTafsirEntry('ibn-kathir', 47, 2);
    const e47_14 = await tafsirRepo.getTafsirEntry('ibn-kathir', 47, 14);
    const e47_15 = await tafsirRepo.getTafsirEntry('ibn-kathir', 47, 15);

    expect(e47_1?.id).toBe('ibn-kathir:47:1_3');
    expect(e47_2?.id).toBe('ibn-kathir:47:1_3');
    expect(resolveTafsirQualityInfo(e47_1!).tier).toBe('SOURCE_VERIFIED');
    expect(resolveTafsirQualityInfo(e47_2!).tier).toBe('SOURCE_VERIFIED');

    expect(e47_14?.id).toBe('ibn-kathir:47:14_15');
    expect(e47_15?.id).toBe('ibn-kathir:47:14_15');
    expect(resolveTafsirQualityInfo(e47_14!).tier).toBe('SOURCE_VERIFIED');
    expect(resolveTafsirQualityInfo(e47_15!).tier).toBe('SOURCE_VERIFIED');

    // Mixed grouped Surah 14: 14:9-12 is STRUCTURALLY_CHECKED while 14:13-17 is SOURCE_VERIFIED
    const e14_10 = await tafsirRepo.getTafsirEntry('ibn-kathir', 14, 10);
    const e14_15 = await tafsirRepo.getTafsirEntry('ibn-kathir', 14, 15);
    expect(e14_10?.id).toBe('ibn-kathir:14:9_12');
    expect(resolveTafsirQualityInfo(e14_10!).tier).toBe('STRUCTURALLY_CHECKED');
    expect(e14_15?.id).toBe('ibn-kathir:14:13_17');
    expect(resolveTafsirQualityInfo(e14_15!).tier).toBe('SOURCE_VERIFIED');

    // Cross-reference record retains accurate per-record quality tier
    const e1_3 = await tafsirRepo.getTafsirEntry('ibn-kathir', 1, 3);
    expect(e1_3).not.toBeNull();
    expect(resolveTafsirQualityInfo(e1_3!).tier).toBe('SOURCE_VERIFIED');
  });

  it('strictly excludes Level-C quarantined records at repository retrieval level even if injected', async () => {
    const fakeQuarantined: TafsirEntry = {
      id: 'ibn-kathir:109:1_6',
      sourceId: 'ibn-kathir',
      surahId: 109,
      fromAyah: 1,
      toAyah: 6,
      textContent: 'Injected quarantined test text',
      qualityTier: 'QUARANTINED',
      verificationStatus: 'quarantined'
    };

    expect(isQuarantinedEntry(fakeQuarantined)).toBe(true);
    expect(resolveTafsirQualityInfo(fakeQuarantined).isQuarantined).toBe(true);

    await tafsirRepo.saveTafsirEntries([fakeQuarantined]);

    const retrievedSingle = await tafsirRepo.getTafsirEntry('ibn-kathir', 109, 1);
    const retrievedRange = await tafsirRepo.getTafsirEntriesForRange('ibn-kathir', 109, 1, 6);
    const resolvedXref = await tafsirRepo.resolveCrossReference('ibn-kathir:109:1_6');

    expect(retrievedSingle).toBeNull();
    expect(retrievedRange).toEqual([]);
    expect(resolvedXref).toBeNull();
  });

  it('confirms exact v1.2.0 manifest counts and ensures TafsirSourcesView reflects accurate figures without stale metrics', async () => {
    const manifest = await ibnKathirPkgMgr.fetchManifest();
    expect(manifest.version).toBe('1.2.0');
    expect(manifest.totalVerifiedRecords).toBe(1071);
    expect(manifest.excludedNeedsReviewRecords).toBe(157);
    expect(manifest.verifiedAyahsCovered).toBe(4653);
    expect(manifest.qualityTiers?.sourceVerifiedRecords).toBe(78);
    expect(manifest.qualityTiers?.uniqueAyahsSourceVerified).toBe(449);
    expect(manifest.qualityTiers?.structurallyCheckedRecords).toBe(993);
    expect(manifest.qualityTiers?.uniqueAyahsStructurallyCheckedOnly).toBe(4204);
    expect(manifest.qualityTiers?.quarantinedRecords).toBe(157);

    const sourcesViewCode = fs.readFileSync(
      path.resolve(process.cwd(), 'src/presentation/components/TafsirSourcesView.tsx'),
      'utf-8'
    );
    expect(sourcesViewCode).not.toContain('1,201');
    expect(sourcesViewCode).not.toContain('4,961');
    expect(sourcesViewCode).toContain('4653');
    expect(sourcesViewCode).toContain('1071');
    expect(sourcesViewCode).toContain('449');
    expect(sourcesViewCode).toContain('993');
    expect(sourcesViewCode).toContain('157');
  });
});
