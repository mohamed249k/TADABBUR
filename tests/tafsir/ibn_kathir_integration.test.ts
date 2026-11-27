import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto';
import fs from 'fs';
import path from 'path';
import { IndexedDBTafsirRepository } from '../../src/infrastructure/repositories/TafsirRepository';
import { TafsirPackageManager, computeSha256 } from '../../src/infrastructure/packages/TafsirPackageManager';
import { IndexedDBQuranRepository } from '../../src/infrastructure/repositories/IndexedDBQuranRepository';
import { QuranRetrievalEngine } from '../../src/core/retrieval/QuranRetrievalEngine';
import { ConversationalEngine } from '../../src/core/assistant/ConversationalEngine';
import { SURAHS_METADATA } from '../../src/core/quran/surahs';
import { deleteDatabase } from '../../src/infrastructure/database/connection';

describe('Ibn Kathir Tafsir Integration & Production Feature Tests', () => {
  const TEST_DB_NAME = 'tadabbur_tafsir_test_db';
  let tafsirRepo: IndexedDBTafsirRepository;
  let quranRepo: IndexedDBQuranRepository;
  let packageManager: TafsirPackageManager;
  let retrievalEngine: QuranRetrievalEngine;
  let convEngine: ConversationalEngine;

  const reviewQueuePath = path.resolve(process.cwd(), 'tests/fixtures/ibn-kathir-excluded-review-queue.fixture.json');
  const canonicalPath = path.resolve(process.cwd(), 'src/data/canonical/quran-uthmani.json');
  const tanzilManifestPath = path.resolve(process.cwd(), 'src/data/manifests/tanzil-manifest.json');

  const canonicalRecords = JSON.parse(fs.readFileSync(canonicalPath, 'utf-8'));
  const tanzilManifest = JSON.parse(fs.readFileSync(tanzilManifestPath, 'utf-8'));
  const reviewQueue = JSON.parse(fs.readFileSync(reviewQueuePath, 'utf-8'));

  beforeEach(async () => {
    await deleteDatabase(TEST_DB_NAME);
    tafsirRepo = new IndexedDBTafsirRepository(TEST_DB_NAME);
    quranRepo = new IndexedDBQuranRepository(TEST_DB_NAME);
    const customLoader = async (relPath: string) => {
      const localPath = path.resolve(process.cwd(), 'public/data/tafsir/ibn-kathir', relPath.replace(/^\//, ''));
      return fs.readFileSync(localPath, 'utf-8');
    };
    packageManager = new TafsirPackageManager(tafsirRepo, '/data/tafsir/ibn-kathir', customLoader);
    retrievalEngine = new QuranRetrievalEngine(quranRepo, tafsirRepo);
    convEngine = new ConversationalEngine(retrievalEngine);

    // Seed canonical Quran
    await quranRepo.seedDatabase(
      SURAHS_METADATA,
      canonicalRecords,
      tanzilManifest.files.canonicalUthmani.sha256
    );
  });

  afterEach(async () => {
    tafsirRepo.close();
    quranRepo.close();
    await deleteDatabase(TEST_DB_NAME);
  });

  describe('1. Package Integrity & Manifest Invariants', () => {
    it('verifies public manifest structure, counts, and cryptographic checksums', async () => {
      const manifest = await packageManager.fetchManifest();

      expect(manifest.packageId).toBe('ibn-kathir-v1');
      expect(manifest.sourceId).toBe('ibn-kathir');
      expect(manifest.version).toBe('1.2.0');
      expect(manifest.totalSurahs).toBe(114);
      expect(manifest.totalVerifiedRecords).toBe(1071);
      expect(manifest.excludedNeedsReviewRecords).toBe(157);
      expect(manifest.qualityTiers?.sourceVerifiedRecords).toBe(78);
      expect(manifest.qualityTiers?.structurallyCheckedRecords).toBe(993);
      expect(manifest.qualityTiers?.quarantinedRecords).toBe(157);

      // Verify SHA-256 for packages
      for (const [surahIdStr, pkgMeta] of Object.entries(manifest.surahPackages)) {
        const filePath = path.resolve(process.cwd(), 'public/data/tafsir/ibn-kathir', pkgMeta.file);
        expect(fs.existsSync(filePath)).toBe(true);

        const fileContent = fs.readFileSync(filePath, 'utf-8');
        const computedSha = await computeSha256(fileContent);
        expect(computedSha).toBe(pkgMeta.sha256);

        const parsed = JSON.parse(fileContent);
        expect(parsed.surahId).toBe(Number(surahIdStr));
        expect(parsed.records.length).toBe(pkgMeta.recordCount);
      }
    });

    it('confirms that all needs_review records (27 original + 130 quarantined) and 305 page flags are strictly excluded from production packages', async () => {
      const manifest = await packageManager.fetchManifest();

      // Gather all production passage IDs and quality tier counts across 114 Surah packages
      const productionIds = new Set<string>();
      let sourceVerifiedCount = 0;
      let structurallyCheckedCount = 0;
      const stage1SavedIds = new Set<string>();

      for (const pkgMeta of Object.values(manifest.surahPackages)) {
        const filePath = path.resolve(process.cwd(), 'public/data/tafsir/ibn-kathir', pkgMeta.file);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        for (const r of data.records) {
          productionIds.add(r.id);
          expect(r.fromAyah).toBeGreaterThanOrEqual(1);
          expect(r.toAyah).toBeGreaterThanOrEqual(r.fromAyah);
          expect(r.verificationStatus).not.toBe('verified');
          if (r.qualityTier === 'SOURCE_VERIFIED') {
            expect(r.verificationStatus).toBe('source_verified');
            sourceVerifiedCount++;
            if (r.verificationStage === 1) stage1SavedIds.add(r.id);
          } else {
            expect(r.qualityTier).toBe('STRUCTURALLY_CHECKED');
            expect(r.verificationStatus).toBe('structurally_checked');
            structurallyCheckedCount++;
          }
        }
      }

      expect(productionIds.size).toBe(1071);
      expect(sourceVerifiedCount).toBe(78);
      expect(structurallyCheckedCount).toBe(993);
      expect(stage1SavedIds.size).toBe(24);

      // Verify Stage-1 24 records match Stage-1 corrections intact
      const s1Path = path.resolve(process.cwd(), 'src/data/tafsir/ibn-kathir-corrections.json');
      const s1Doc = JSON.parse(fs.readFileSync(s1Path, 'utf-8'));
      expect(s1Doc.corrections.length).toBe(24);
      for (const c of s1Doc.corrections) {
        expect(stage1SavedIds.has(c.correctedId)).toBe(true);
      }

      // Verify traceable Stage-2 corrections log
      const s2Path = path.resolve(process.cwd(), 'src/data/tafsir/ibn-kathir-second-stage-corrections.json');
      const s2Doc = JSON.parse(fs.readFileSync(s2Path, 'utf-8'));
      expect(s2Doc.corrections.length).toBe(54);
      for (const c of s2Doc.corrections) {
        expect(productionIds.has(c.correctedId)).toBe(true);
        expect(c.verificationStatus).toBe('source_verified');
        expect(typeof c.correctedText).toBe('string');
        expect(c.correctedText.length).toBeGreaterThan(100);
      }

      // Check review queue items
      const reviewPassages = reviewQueue.filter((x: { id?: string }) => x.id?.startsWith('ibn-kathir:'));
      const pageFlags = reviewQueue.filter((x: { id?: string }) => !x.id?.startsWith('ibn-kathir:'));

      expect(reviewPassages.length).toBe(27);
      expect(pageFlags.length).toBe(305);

      // None of the 27 original needs_review passages should be in the production package!
      for (const rev of reviewPassages) {
        expect(productionIds.has(rev.id)).toBe(false);
      }

      // None of the 130 quarantined structural defects (118 Stage-1 + 12 Stage-2) should be in production!
      const quarantinePath = path.resolve(process.cwd(), 'src/data/tafsir/ibn-kathir-quarantined-review.json');
      const quarantined = JSON.parse(fs.readFileSync(quarantinePath, 'utf-8'));
      expect(quarantined.records.length).toBe(130);
      for (const q of quarantined.records) {
        expect(productionIds.has(q.id)).toBe(false);
      }

      // None of the 305 page flags should be in production
      for (const flag of pageFlags) {
        expect(productionIds.has(flag.id)).toBe(false);
      }
    });
  });

  describe('2. Database Installation & Resumption', () => {
    it('imports all 1,071 Stage-2 production records (78 SOURCE_VERIFIED + 993 STRUCTURALLY_CHECKED) idempotently and verifies storage', async () => {
      expect(await tafsirRepo.isSourceInstalled('ibn-kathir')).toBe(false);

      await packageManager.installAll();

      expect(await tafsirRepo.isSourceInstalled('ibn-kathir')).toBe(true);
      const recordCount = await tafsirRepo.getSourceRecordCount('ibn-kathir');
      expect(recordCount).toBe(1071);

      // Re-running installAll must be strictly idempotent
      await packageManager.installAll();
      const reCount = await tafsirRepo.getSourceRecordCount('ibn-kathir');
      expect(reCount).toBe(1071);

      // Storage usage estimation check
      const usage = await packageManager.getStorageEstimate();
      expect(usage.totalEntries).toBe(1071);
      expect(parseFloat(usage.estimatedSizeMB)).toBeGreaterThan(0);
    });

    it('supports interrupted installation and safe resumption without duplicate records', async () => {
      const manifest = await packageManager.fetchManifest();

      // Step 1: Install Surahs 1 through 10 only
      for (let sId = 1; sId <= 10; sId++) {
        await packageManager.installSurahPackage(sId, manifest);
      }

      const partialStatus = await packageManager.getInstallationStatus();
      expect(partialStatus.isFullyInstalled).toBe(false);
      expect(partialStatus.completedSurahs).toContain(1);
      expect(partialStatus.completedSurahs).toContain(10);
      expect(partialStatus.remainingSurahs).toContain(11);

      const partialCount = await tafsirRepo.getSourceRecordCount('ibn-kathir');
      expect(partialCount).toBeGreaterThan(0);
      expect(partialCount).toBeLessThan(1071);

      // Step 2: Resume full installation
      await packageManager.installAll();

      const finalStatus = await packageManager.getInstallationStatus();
      expect(finalStatus.isFullyInstalled).toBe(true);
      expect(finalStatus.installedRecords).toBe(1071);
      expect(await tafsirRepo.getSourceRecordCount('ibn-kathir')).toBe(1071);
    });

    it('uninstalls package and deletes local storage cleanly', async () => {
      await packageManager.installAll();
      expect(await tafsirRepo.isSourceInstalled('ibn-kathir')).toBe(true);

      await packageManager.uninstall();

      expect(await tafsirRepo.isSourceInstalled('ibn-kathir')).toBe(false);
      expect(await tafsirRepo.getSourceRecordCount('ibn-kathir')).toBe(0);
    });
  });

  describe('3. Verse-Level Retrieval & Exegesis Precision', () => {
    beforeEach(async () => {
      await packageManager.installAll();
    });

    it('retrieves single-verse commentary for Ayat Al-Kursi (Al-Baqarah 255) without Ayah 254 leakage', async () => {
      const entry = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 255);
      expect(entry).not.toBeNull();
      expect(entry!.surahId).toBe(2);
      expect(entry!.fromAyah).toBeLessThanOrEqual(255);
      expect(entry!.toAyah).toBeGreaterThanOrEqual(255);
      expect(entry!.textContent).toContain('هذه آية الكرسي');
      expect(entry!.textContent).not.toContain('هذه الحياة الدنيا');
      expect(entry!.pageStart).toBe(316);
      expect(entry!.pageEnd).toBe(321);
      expect(entry!.volumeNumber).toBe(1);

      // Verify Al-Baqarah 55 no longer serves Ayat al-Kursi (P317 hijack fixed)
      const entry55 = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 55);
      expect(entry55).not.toBeNull();
      expect(entry55!.pageStart).toBe(131);
      expect(entry55!.textContent).not.toContain('هذه آية الكرسي');

      // Verify Al-Fatihah 1 opens properly with Basmalah across P61-67
      const fatihah1 = await tafsirRepo.getTafsirEntry('ibn-kathir', 1, 1);
      expect(fatihah1).not.toBeNull();
      expect(fatihah1!.pageStart).toBe(61);
      expect(fatihah1!.pageEnd).toBe(67);
      expect(fatihah1!.textContent).toContain('افتتح بها الصحابة كتاب الله');
      expect(fatihah1!.textContent.startsWith('أسلمته أمه')).toBe(false);
    });

    it('retrieves multi-Ayah commentary for verses in a group (e.g. Al-Baqarah 23-24)', async () => {
      const entry23 = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 23);
      const entry24 = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 24);

      expect(entry23).not.toBeNull();
      expect(entry24).not.toBeNull();
      // Both point to the same multi-Ayah passage
      expect(entry23!.id).toBe(entry24!.id);
      expect(entry23!.fromAyah).toBeLessThanOrEqual(23);
      expect(entry23!.toAyah).toBeGreaterThanOrEqual(24);
      expect(entry23!.isMultiAyah).toBe(true);
    });

    it('preserves and resolves cross-reference for Al-Fatihah 3 to Al-Fatihah 1', async () => {
      const entryFatihah3 = await tafsirRepo.getTafsirEntry('ibn-kathir', 1, 3);
      expect(entryFatihah3).not.toBeNull();
      expect(entryFatihah3!.entryType).toBe('cross_reference');
      expect(entryFatihah3!.referenceTargetId).toBe('ibn-kathir:1:1_1');

      // Resolve reference target
      const target = await tafsirRepo.resolveCrossReference(entryFatihah3!.referenceTargetId!);
      expect(target).not.toBeNull();
      expect(target!.id).toBe('ibn-kathir:1:1_1');
      expect(target!.surahId).toBe(1);
      expect(target!.fromAyah).toBe(1);
    });

    it('preserves composite cross-Surah link for Al-Muawwidhatayn (Al-Falaq and An-Nas)', async () => {
      const entryFalaq = await tafsirRepo.getTafsirEntry('ibn-kathir', 113, 1);
      const entryNas = await tafsirRepo.getTafsirEntry('ibn-kathir', 114, 1);

      expect(entryFalaq).not.toBeNull();
      expect(entryNas).not.toBeNull();

      expect(entryFalaq!.surahId).toBe(113);
      expect(entryNas!.surahId).toBe(114);

      // Shared passage linkage
      expect(entryFalaq!.sharedPassageId).toBe('ibn-kathir:passage:muawwidhatayn');
      expect(entryNas!.sharedPassageId).toBe('ibn-kathir:passage:muawwidhatayn');
      expect(entryFalaq!.linkedSurahs).toEqual([114]);
      expect(entryNas!.linkedSurahs).toEqual([113]);
    });

    it('returns null for unannotated Ayahs without hallucinating text', async () => {
      // Surah 109 (Al-Kafirun) is unannotated in explicit headers
      const entry = await tafsirRepo.getTafsirEntry('ibn-kathir', 109, 1);
      expect(entry).toBeNull();
    });

    it('verifies Stage-2 unique Ayah coverage count matches 4,653 out of 6,236 after excluding 157 quarantined defects', async () => {
      // Query all entries across all 114 Surahs
      const coveredAyahs = new Set<string>();

      for (let sId = 1; sId <= 114; sId++) {
        const surahEntries = await tafsirRepo.getTafsirEntriesForRange(
          'ibn-kathir',
          sId,
          1,
          canonicalRecords.filter((v: { surahId: number }) => v.surahId === sId).length
        );

        for (const e of surahEntries) {
          if (e.fromAyah > 0) {
            for (let a = e.fromAyah; a <= e.toAyah; a++) {
              coveredAyahs.add(`${sId}:${a}`);
            }
          }
        }
      }

      // Exactly 4,653 unique Ayahs are covered after Stage-2 rescues & quarantining structural defects
      expect(coveredAyahs.size).toBe(4653);
      expect(canonicalRecords.length).toBe(6236);
      const coveragePct = (coveredAyahs.size / 6236) * 100;
      expect(Math.round(coveragePct * 100) / 100).toBe(74.62);
    });

    it('retrieves Stage-2 rescued Surahs (47, 70, 87, 91, 94, 95, 96, 101, 106) and corrected boundaries cleanly from IndexedDB', async () => {
      const rescuedTargets: Array<[number, number, string]> = [
        [47, 14, 'ibn-kathir:47:14_15'],
        [70, 1, 'ibn-kathir:70:1_7'],
        [87, 1, 'ibn-kathir:87:1_13'],
        [91, 5, 'ibn-kathir:91:1_15'],
        [94, 1, 'ibn-kathir:94:1_8'],
        [95, 1, 'ibn-kathir:95:1_8'],
        [96, 1, 'ibn-kathir:96:1_5'],
        [101, 1, 'ibn-kathir:101:1_11'],
        [106, 1, 'ibn-kathir:106:1_4'],
        [14, 15, 'ibn-kathir:14:13_17'],
        [24, 35, 'ibn-kathir:24:35_35'],
        [36, 60, 'ibn-kathir:36:59_67'],
      ];
      for (const [surahId, ayahNum, expectedId] of rescuedTargets) {
        const entry = await tafsirRepo.getTafsirEntry('ibn-kathir', surahId, ayahNum);
        expect(entry).not.toBeNull();
        expect(entry!.id).toBe(expectedId);
        expect(entry!.qualityTier).toBe('SOURCE_VERIFIED');
        expect(entry!.verificationStatus).toBe('source_verified');
      }
    });
  });

  describe('4. End-to-End Retrieval & Conversational Engine Tests', () => {
    beforeEach(async () => {
      await packageManager.installAll();
    });

    it('retrieves verse and verified Tafsir via QuranRetrievalEngine', async () => {
      const result = await retrievalEngine.resolveAndRetrieve('تفسير آية الكرسي');

      expect(result.status).toBe('SUCCESS');
      if (result.status === 'SUCCESS') {
        expect(result.surah.id).toBe(2);
        expect(result.verses.length).toBe(1);
        expect(result.verses[0].verseNumber).toBe(255);
        expect(result.isTafsirRequest).toBe(true);
        expect(result.tafsirInstalled).toBe(true);
        expect(result.tafsirEntries).toBeDefined();
        expect(result.tafsirEntries!.length).toBeGreaterThan(0);
        expect(result.tafsirEntries![0].textContent).toBeTruthy();
      }
    });

    it('produces verified conversational response for Tafsir request', async () => {
      const res = await convEngine.processMessage('تفسير سورة البقرة الآية 255', 'ar');

      expect(res.message.retrievalResult).toBeDefined();
      expect(res.message.retrievalResult!.status).toBe('SUCCESS');
      expect(res.message.text).toContain('تفسير القرآن العظيم');
      expect(res.message.text).toContain('ابن كثير');
    });

    it('honestly states absence of standalone Tafsir for unannotated Ayah in ConversationalEngine', async () => {
      const res = await convEngine.processMessage('تفسير سورة الكافرون 1', 'ar');

      expect(res.message.retrievalResult).toBeDefined();
      expect(res.message.retrievalResult!.status).toBe('SUCCESS');
      // Must not fabricate commentary
      expect(res.message.text).toContain('لا يتوفر تفسير مؤكد مستقل لهذه الآية بعينها');
    });

    it('leaves canonical Quran records 100% intact and unaltered', async () => {
      const surahs = await quranRepo.getAllSurahs();
      expect(surahs.length).toBe(114);
      const totalAyahs = surahs.reduce((sum, s) => sum + s.totalVerses, 0);
      expect(totalAyahs).toBe(6236);

      const fatihah1 = await quranRepo.getAyah(1, 1);
      expect(fatihah1).not.toBeNull();
      expect(fatihah1!.textUthmani).toBe(canonicalRecords[0].textUthmani);
    });
  });
});
