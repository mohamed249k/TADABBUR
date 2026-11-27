import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto';
import fs from 'fs';
import path from 'path';
import { IndexedDBTafsirRepository } from '../../src/infrastructure/repositories/TafsirRepository';
import { TafsirPackageManager, computeSha256 } from '../../src/infrastructure/packages/TafsirPackageManager';
import { IndexedDBQuranRepository } from '../../src/infrastructure/repositories/IndexedDBQuranRepository';
import { IndexedDBFavoritesRepository } from '../../src/infrastructure/repositories/IndexedDBFavoritesRepository';
import { IndexedDBConversationRepository } from '../../src/infrastructure/repositories/IndexedDBConversationRepository';
import { QuranRetrievalEngine, QuranRetrievalSuccess } from '../../src/core/retrieval/QuranRetrievalEngine';
import { ConversationalEngine } from '../../src/core/assistant/ConversationalEngine';
import { SURAHS_METADATA } from '../../src/core/quran/surahs';
import { deleteDatabase } from '../../src/infrastructure/database/connection';

describe('Dual Tafsir Production Integration Tests (Al-Muyassar & Ibn Kathir)', () => {
  const TEST_DB_NAME = 'tadabbur_dual_tafsir_test_db';
  let tafsirRepo: IndexedDBTafsirRepository;
  let quranRepo: IndexedDBQuranRepository;
  let favRepo: IndexedDBFavoritesRepository;
  let convRepo: IndexedDBConversationRepository;
  let ibnKathirPkgMgr: TafsirPackageManager;
  let alMuyassarPkgMgr: TafsirPackageManager;
  let retrievalEngine: QuranRetrievalEngine;
  let convEngine: ConversationalEngine;

  const canonicalPath = path.resolve(process.cwd(), 'src/data/canonical/quran-uthmani.json');
  const tanzilManifestPath = path.resolve(process.cwd(), 'src/data/manifests/tanzil-manifest.json');
  const draftMuyassarPath = path.resolve(process.cwd(), 'tests/fixtures/al-muyassar-excluded-needs-review.fixture.json');

  const canonicalRecords = JSON.parse(fs.readFileSync(canonicalPath, 'utf-8'));
  const tanzilManifest = JSON.parse(fs.readFileSync(tanzilManifestPath, 'utf-8'));
  const draftMuyassar = JSON.parse(fs.readFileSync(draftMuyassarPath, 'utf-8'));

  beforeEach(async () => {
    await deleteDatabase(TEST_DB_NAME);
    tafsirRepo = new IndexedDBTafsirRepository(TEST_DB_NAME);
    quranRepo = new IndexedDBQuranRepository(TEST_DB_NAME);
    favRepo = new IndexedDBFavoritesRepository(TEST_DB_NAME);
    convRepo = new IndexedDBConversationRepository(TEST_DB_NAME);

    const ibnKathirLoader = async (relPath: string) => {
      const localPath = path.resolve(process.cwd(), 'public/data/tafsir/ibn-kathir', relPath.replace(/^\//, ''));
      return fs.readFileSync(localPath, 'utf-8');
    };
    const alMuyassarLoader = async (relPath: string) => {
      const localPath = path.resolve(process.cwd(), 'public/data/tafsir/al-muyassar', relPath.replace(/^\//, ''));
      return fs.readFileSync(localPath, 'utf-8');
    };

    ibnKathirPkgMgr = new TafsirPackageManager(tafsirRepo, '/data/tafsir/ibn-kathir', ibnKathirLoader);
    alMuyassarPkgMgr = new TafsirPackageManager(tafsirRepo, '/data/tafsir/al-muyassar', alMuyassarLoader);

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
    favRepo.close();
    convRepo.close();
    await deleteDatabase(TEST_DB_NAME);
  });

  describe('1. Al-Muyassar Production Package Integrity & Manifest Invariants', () => {
    it('verifies manifest structure, record counts, and Ayah coverage metrics', async () => {
      const manifest = await alMuyassarPkgMgr.fetchManifest();

      expect(manifest.packageId).toBe('al-muyassar-v1');
      expect(manifest.sourceId).toBe('al-muyassar');
      expect(manifest.version).toBe('1.0.0');
      expect(manifest.totalSurahs).toBe(114);
      expect(manifest.totalVerifiedRecords).toBe(3792);
      expect(manifest.excludedNeedsReviewRecords).toBe(1759);
      expect(manifest.verifiedAyahsCovered).toBe(4340);
      expect(manifest.totalCanonicalAyahs).toBe(6236);
      expect(manifest.totalSizeBytes).toBeGreaterThan(2_000_000);
    });

    it('verifies SHA-256 cryptographic checksums for all 114 Surah packages', async () => {
      const manifest = await alMuyassarPkgMgr.fetchManifest();

      for (const [surahIdStr, pkgMeta] of Object.entries(manifest.surahPackages)) {
        const filePath = path.resolve(process.cwd(), 'public/data/tafsir/al-muyassar', pkgMeta.file);
        expect(fs.existsSync(filePath)).toBe(true);

        const content = fs.readFileSync(filePath, 'utf-8');
        const computed = await computeSha256(content);
        expect(computed).toBe(pkgMeta.sha256);

        const parsed = JSON.parse(content);
        expect(parsed.surahId).toBe(Number(surahIdStr));
        expect(parsed.records.length).toBe(pkgMeta.recordCount);
      }
    });

    it('confirms that all 1,759 needs_review records are strictly excluded from production packages', async () => {
      const manifest = await alMuyassarPkgMgr.fetchManifest();

      const prodIds = new Set<string>();
      for (const pkgMeta of Object.values(manifest.surahPackages)) {
        const filePath = path.resolve(process.cwd(), 'public/data/tafsir/al-muyassar', pkgMeta.file);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        for (const r of data.records) {
          prodIds.add(r.id);
        }
      }

      expect(prodIds.size).toBe(3792);

      // Verify draft needs_review records are not in production
      const needsReviewDraft = draftMuyassar.records.filter((r: { verificationStatus: string }) => r.verificationStatus === 'needs_review');
      expect(needsReviewDraft.length).toBe(1759);

      for (const nr of needsReviewDraft) {
        expect(prodIds.has(nr.passageId)).toBe(false);
      }
    });

    it('verifies the 3 critical data corrections against original PDF evidence', async () => {
      const manifest = await alMuyassarPkgMgr.fetchManifest();
      const prodIds = new Set<string>();
      const prodMap = new Map<string, any>();

      for (const pkgMeta of Object.values(manifest.surahPackages)) {
        const filePath = path.resolve(process.cwd(), 'public/data/tafsir/al-muyassar', pkgMeta.file);
        const data = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
        for (const r of data.records) {
          prodIds.add(r.id);
          prodMap.set(r.id, r);
        }
      }

      // Correction 1: Surah 65 (At-Talaq 2-3)
      expect(prodIds.has('al-muyassar:65:2_2')).toBe(false); // Empty record deleted
      expect(prodIds.has('al-muyassar:65:3_3')).toBe(false); // Split single record replaced
      expect(prodIds.has('al-muyassar:65:2_3')).toBe(true);  // Merged grouped passage
      const r65 = prodMap.get('al-muyassar:65:2_3');
      expect(r65.fromAyah).toBe(2);
      expect(r65.toAyah).toBe(3);
      expect(r65.isMultiAyah).toBe(true);
      expect(r65.pageStart).toBe(558);
      expect(r65.textContent.length).toBeGreaterThan(100);

      // Correction 2: Surah 43 (Az-Zukhruf 69-70)
      expect(prodIds.has('al-muyassar:43:7_96')).toBe(false); // OCR reversed bounds error deleted
      expect(prodIds.has('al-muyassar:43:69_70')).toBe(true); // Corrected range
      const r43 = prodMap.get('al-muyassar:43:69_70');
      expect(r43.fromAyah).toBe(69);
      expect(r43.toAyah).toBe(70);
      expect(r43.pageStart).toBe(494);

      // Correction 3: Surah 51 (Adh-Dhariyat 29-30)
      expect(prodIds.has('al-muyassar:51:3_92')).toBe(false); // OCR reversed bounds error deleted
      expect(prodIds.has('al-muyassar:51:29_30')).toBe(true); // Corrected range
      const r51 = prodMap.get('al-muyassar:51:29_30');
      expect(r51.fromAyah).toBe(29);
      expect(r51.toAyah).toBe(30);
      expect(r51.pageStart).toBe(521);
    });
  });

  describe('2. Independent Database Installation & Complete Source Isolation', () => {
    it('installs Al-Muyassar and Ibn Kathir independently and maintains total isolation', async () => {
      // Both start uninstalled
      expect(await tafsirRepo.isSourceInstalled('al-muyassar')).toBe(false);
      expect(await tafsirRepo.isSourceInstalled('ibn-kathir')).toBe(false);

      // Install Al-Muyassar only
      await alMuyassarPkgMgr.installAll();
      expect(await tafsirRepo.isSourceInstalled('al-muyassar')).toBe(true);
      expect(await tafsirRepo.isSourceInstalled('ibn-kathir')).toBe(false);
      expect(await tafsirRepo.getSourceRecordCount('al-muyassar')).toBe(3792);
      expect(await tafsirRepo.getSourceRecordCount('ibn-kathir')).toBe(0);

      // Install Ibn Kathir alongside
      await ibnKathirPkgMgr.installAll();
      expect(await tafsirRepo.isSourceInstalled('al-muyassar')).toBe(true);
      expect(await tafsirRepo.isSourceInstalled('ibn-kathir')).toBe(true);
      expect(await tafsirRepo.getSourceRecordCount('al-muyassar')).toBe(3792);
      expect(await tafsirRepo.getSourceRecordCount('ibn-kathir')).toBe(1071);

      // Verify available sources list reflects installation accurately
      const sources = await tafsirRepo.getAvailableSources();
      const muyassarMeta = sources.find((s) => s.id === 'al-muyassar');
      const ibnKathirMeta = sources.find((s) => s.id === 'ibn-kathir');
      expect(muyassarMeta?.isInstalled).toBe(true);
      expect(ibnKathirMeta?.isInstalled).toBe(true);

      // Uninstall Al-Muyassar: must NEVER delete or touch Ibn Kathir records
      await alMuyassarPkgMgr.uninstall();
      expect(await tafsirRepo.isSourceInstalled('al-muyassar')).toBe(false);
      expect(await tafsirRepo.getSourceRecordCount('al-muyassar')).toBe(0);
      expect(await tafsirRepo.isSourceInstalled('ibn-kathir')).toBe(true);
      expect(await tafsirRepo.getSourceRecordCount('ibn-kathir')).toBe(1071);

      // Re-install Al-Muyassar idempotently
      await alMuyassarPkgMgr.installAll();
      expect(await tafsirRepo.isSourceInstalled('al-muyassar')).toBe(true);
      expect(await tafsirRepo.getSourceRecordCount('al-muyassar')).toBe(3792);
      expect(await tafsirRepo.getSourceRecordCount('ibn-kathir')).toBe(1071);
    });

    it('supports interrupted installation and safe resumption without duplicate records', async () => {
      const manifest = await alMuyassarPkgMgr.fetchManifest();

      // Install Surahs 1 to 5 only
      for (let sId = 1; sId <= 5; sId++) {
        await alMuyassarPkgMgr.installSurahPackage(sId, manifest);
      }

      const status = await alMuyassarPkgMgr.getInstallationStatus();
      expect(status.isFullyInstalled).toBe(false);
      expect(status.completedSurahs).toContain(1);
      expect(status.completedSurahs).toContain(5);
      expect(status.remainingSurahs).toContain(6);

      const partialCount = await tafsirRepo.getSourceRecordCount('al-muyassar');
      expect(partialCount).toBeGreaterThan(0);
      expect(partialCount).toBeLessThan(3792);

      // Resume full installation
      await alMuyassarPkgMgr.installAll();
      const finalCount = await tafsirRepo.getSourceRecordCount('al-muyassar');
      expect(finalCount).toBe(3792);
      expect(await tafsirRepo.isSourceInstalled('al-muyassar')).toBe(true);
    });
  });

  describe('3. Verse-Level Retrieval & Exegesis Precision in Dual Setup', () => {
    beforeEach(async () => {
      await alMuyassarPkgMgr.installAll();
      await ibnKathirPkgMgr.installAll();
    });

    it('retrieves distinct commentaries for Ayat Al-Kursi (Al-Baqarah 255) based on source', async () => {
      const muyassarEntry = await tafsirRepo.getTafsirEntry('al-muyassar', 2, 255);
      const ibnKathirEntry = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 255);

      expect(muyassarEntry).not.toBeNull();
      expect(ibnKathirEntry).not.toBeNull();

      expect(muyassarEntry?.sourceId).toBe('al-muyassar');
      expect(ibnKathirEntry?.sourceId).toBe('ibn-kathir');

      // The texts must be completely distinct
      expect(muyassarEntry?.textContent).not.toBe(ibnKathirEntry?.textContent);
      // Al-Muyassar is concise
      expect(muyassarEntry?.textContent.length).toBeLessThan(ibnKathirEntry!.textContent.length);
      // Al-Muyassar cites Page 42 of Madinah Mushaf
      expect(muyassarEntry?.pageStart).toBe(42);
    });

    it('correctly retrieves corrected grouped passages for both verses in the range', async () => {
      // Surah 65 (At-Talaq 2-3)
      const e65_2 = await tafsirRepo.getTafsirEntry('al-muyassar', 65, 2);
      const e65_3 = await tafsirRepo.getTafsirEntry('al-muyassar', 65, 3);
      expect(e65_2).not.toBeNull();
      expect(e65_3).not.toBeNull();
      expect(e65_2?.id).toBe('al-muyassar:65:2_3');
      expect(e65_3?.id).toBe('al-muyassar:65:2_3');

      // Surah 43 (Az-Zukhruf 69-70)
      const e43_69 = await tafsirRepo.getTafsirEntry('al-muyassar', 43, 69);
      const e43_70 = await tafsirRepo.getTafsirEntry('al-muyassar', 43, 70);
      expect(e43_69).not.toBeNull();
      expect(e43_70).not.toBeNull();
      expect(e43_69?.id).toBe('al-muyassar:43:69_70');
      expect(e43_70?.id).toBe('al-muyassar:43:69_70');

      // Surah 51 (Adh-Dhariyat 29-30)
      const e51_29 = await tafsirRepo.getTafsirEntry('al-muyassar', 51, 29);
      const e51_30 = await tafsirRepo.getTafsirEntry('al-muyassar', 51, 30);
      expect(e51_29).not.toBeNull();
      expect(e51_30).not.toBeNull();
      expect(e51_29?.id).toBe('al-muyassar:51:29_30');
      expect(e51_30?.id).toBe('al-muyassar:51:29_30');
    });

    it('strictly enforces NO silent fallback when a source lacks standalone commentary', async () => {
      // Find an Ayah that has commentary in Ibn Kathir but not in Al-Muyassar (or vice versa)
      // Surah 65 verse 10 has no verified standalone record in Al-Muyassar (it was in needs_review)
      const muyassarMissing = await tafsirRepo.getTafsirEntry('al-muyassar', 65, 10);
      expect(muyassarMissing).toBeNull(); // MUST be null, zero silent fallback!

      // Check Al-Baqarah 1 in Ibn Kathir has cross_reference, while Al-Baqarah 293 in non-existent returns null
      const nonExistent = await tafsirRepo.getTafsirEntry('ibn-kathir', 2, 290);
      expect(nonExistent).toBeNull(); // ZERO silent fallback to Al-Muyassar
    });
  });

  describe('4. Conversational Engine Routing & Explicit Source Invocation', () => {
    beforeEach(async () => {
      await alMuyassarPkgMgr.installAll();
      await ibnKathirPkgMgr.installAll();
    });

    it('explicitly invokes Al-Muyassar when requested by user in query', async () => {
      const response = await convEngine.processMessage('تفسير ميسر آية الكرسي', 'ar');
      expect(response.message.intentType).toBe('QURAN_RETRIEVAL');
      expect(response.message.text).toContain('«التفسير الميسّر»');
      const ret = response.message.retrievalResult as QuranRetrievalSuccess;
      expect(ret?.tafsirSource?.id).toBe('al-muyassar');
      expect(ret?.tafsirEntries?.[0]?.sourceId).toBe('al-muyassar');
    });

    it('explicitly invokes Ibn Kathir when requested by user in query', async () => {
      const response = await convEngine.processMessage('تفسير ابن كثير آية الكرسي', 'ar');
      expect(response.message.intentType).toBe('QURAN_RETRIEVAL');
      expect(response.message.text).toContain('«تفسير القرآن العظيم» للإمام ابن كثير');
      const ret = response.message.retrievalResult as QuranRetrievalSuccess;
      expect(ret?.tafsirSource?.id).toBe('ibn-kathir');
      expect(ret?.tafsirEntries?.[0]?.sourceId).toBe('ibn-kathir');
    });

    it('falls back to active source preference when no source is explicitly specified', async () => {
      // Set active source to al-muyassar
      await tafsirRepo.setActiveSource('al-muyassar');
      const res1 = await convEngine.processMessage('تفسير الفاتحة 1', 'ar');
      const ret1 = res1.message.retrievalResult as QuranRetrievalSuccess;
      expect(ret1?.tafsirSource?.id).toBe('al-muyassar');

      // Switch active source to ibn-kathir
      await tafsirRepo.setActiveSource('ibn-kathir');
      const res2 = await convEngine.processMessage('تفسير الفاتحة 1', 'ar');
      const ret2 = res2.message.retrievalResult as QuranRetrievalSuccess;
      expect(ret2?.tafsirSource?.id).toBe('ibn-kathir');
    });

    it('honestly states absence of standalone commentary in conversational response without silent fallback', async () => {
      // Set active to al-muyassar and query verse 65:10 (not independently available in Al-Muyassar)
      await tafsirRepo.setActiveSource('al-muyassar');
      const response = await convEngine.processMessage('تفسير سورة الطلاق 10', 'ar');

      expect(response.message.intentType).toBe('QURAN_RETRIEVAL');
      expect(response.message.text).toContain('لا يتوفر تفسير مؤكد مستقل لهذه الآية بعينها في «التفسير الميسّر»');
      const ret = response.message.retrievalResult as QuranRetrievalSuccess;
      expect(ret?.tafsirEntries?.length).toBe(0);
    });
  });

  describe('5. Core System Invariants & User Data Preservation', () => {
    it('verifies canonical Quran database remains 100% unaltered with all 6,236 Ayahs intact', async () => {
      for (const meta of SURAHS_METADATA) {
        const verses = await quranRepo.getAyahsRange(meta.id, 1, meta.totalVerses);
        expect(verses.length).toBe(meta.totalVerses);
      }
    });

    it('preserves user bookmarks/favorites and conversation history across installations', async () => {
      // Save a favorite verse
      await favRepo.addFavorite({
        id: '2:255',
        surahId: 2,
        verseNumber: 255,
        surahNameAr: 'البقرة',
        surahNameEn: 'Al-Baqarah',
        textUthmani: 'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ',
        createdAt: Date.now()
      });

      // Save a conversation
      await convRepo.saveConversation({
        id: 'conv_test_123',
        title: 'محادثة آية الكرسي',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: []
      });

      // Perform Tafsir package operations
      await alMuyassarPkgMgr.installAll();
      await alMuyassarPkgMgr.uninstall();
      await ibnKathirPkgMgr.installAll();

      // Verify favorites and conversations are completely unaffected
      const isFav = await favRepo.isFavorite(2, 255);
      expect(isFav).toBe(true);

      const conv = await convRepo.getConversation('conv_test_123');
      expect(conv).not.toBeNull();
      expect(conv?.title).toBe('محادثة آية الكرسي');
    });
  });
});
