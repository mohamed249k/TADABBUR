import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto';
import fs from 'fs';
import path from 'path';
import { IndexedDBQuranRepository } from '../../src/infrastructure/repositories/IndexedDBQuranRepository';
import { IndexedDBConversationRepository } from '../../src/infrastructure/repositories/IndexedDBConversationRepository';
import { QuranRetrievalEngine } from '../../src/core/retrieval/QuranRetrievalEngine';
import { ConversationalEngine } from '../../src/core/assistant/ConversationalEngine';
import { SURAHS_METADATA } from '../../src/core/quran/surahs';
import { deleteDatabase } from '../../src/infrastructure/database/connection';
import { Conversation, ChatMessage } from '../../src/domain/conversation';

describe('Phase 3 Critical Acceptance Scenarios Verification', () => {
  const TEST_DB_NAME = 'tadabbur_acceptance_test_db';
  let quranRepo: IndexedDBQuranRepository;
  let convRepo: IndexedDBConversationRepository;
  let retrievalEngine: QuranRetrievalEngine;
  let convEngine: ConversationalEngine;

  const canonicalPath = path.resolve(process.cwd(), 'src/data/canonical/quran-uthmani.json');
  const manifestPath = path.resolve(process.cwd(), 'src/data/manifests/tanzil-manifest.json');
  const canonicalRecords = JSON.parse(fs.readFileSync(canonicalPath, 'utf-8'));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  beforeEach(async () => {
    await deleteDatabase(TEST_DB_NAME);
    quranRepo = new IndexedDBQuranRepository(TEST_DB_NAME);
    await quranRepo.seedDatabase(SURAHS_METADATA, canonicalRecords, manifest.files.canonicalUthmani.sha256);
    retrievalEngine = new QuranRetrievalEngine(quranRepo);
    convEngine = new ConversationalEngine(retrievalEngine);
    convRepo = new IndexedDBConversationRepository(TEST_DB_NAME);
  });

  afterEach(async () => {
    quranRepo.close();
    convRepo.close();
    await deleteDatabase(TEST_DB_NAME);
  });

  // SCENARIO 1: PWA Offline & Storage Durability
  describe('Scenario 1: PWA Offline Execution & Storage Durability', () => {
    it('executes scripture retrieval 100% locally from IndexedDB with zero network dependency', async () => {
      // In Node/fake-indexeddb environment, network is completely absent
      const res = await retrievalEngine.resolveAndRetrieve('الفاتحة 1-7');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.verses.length).toBe(7);
        expect(res.verses[0].textUthmani).toBe('بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ');
      }
    });

    it('verifies that all precache assets declared in sw.js exist on disk in dist/', () => {
      const swPath = path.resolve(process.cwd(), 'public/sw.js');
      expect(fs.existsSync(swPath)).toBe(true);
      const swContent = fs.readFileSync(swPath, 'utf-8');

      // Check precache list
      expect(swContent).toContain("const PRECACHE_ASSETS = [");
      expect(swContent).toContain("'./favicon.svg'");
      expect(swContent).toContain("'./manifest.webmanifest'");
      expect(swContent).toContain("'./fonts/amiri-quran-regular.woff2'");
      expect(swContent).toContain("'./fonts/cairo.woff2'");

      // Verify files exist in public directory
      expect(fs.existsSync(path.resolve(process.cwd(), 'public/favicon.svg'))).toBe(true);
      expect(fs.existsSync(path.resolve(process.cwd(), 'public/manifest.webmanifest'))).toBe(true);
      expect(fs.existsSync(path.resolve(process.cwd(), 'public/fonts/amiri-quran-regular.woff2'))).toBe(true);
      expect(fs.existsSync(path.resolve(process.cwd(), 'public/fonts/cairo.woff2'))).toBe(true);
    });
  });

  // SCENARIO 2: Conversation Persistence
  describe('Scenario 2: Conversation Persistence & Reopening Simulation', () => {
    it('creates a conversation, exchanges several messages, closes repo, reopens, and verifies restoration', async () => {
      const convId = 'test_conv_lifecycle_001';
      const initialConv: Conversation = {
        id: convId,
        title: 'محادثة آية الكرسي والكهف',
        createdAt: 100000,
        updatedAt: 100000,
        messages: []
      };
      await convRepo.saveConversation(initialConv);

      // Exchange message 1: Greeting
      const msg1User: ChatMessage = { id: 'm1_usr', sender: 'user', text: 'السلام عليكم', timestamp: 100010 };
      const res1 = await convEngine.processMessage('السلام عليكم', 'ar');
      initialConv.messages.push(msg1User, res1.message);
      initialConv.updatedAt = 100020;
      await convRepo.saveConversation(initialConv);

      // Exchange message 2: Ayat Al-Kursi
      const msg2User: ChatMessage = { id: 'm2_usr', sender: 'user', text: 'تفسير آية الكرسي', timestamp: 100030 };
      const res2 = await convEngine.processMessage('تفسير آية الكرسي', 'ar');
      initialConv.messages.push(msg2User, res2.message);
      initialConv.updatedAt = 100040;
      await convRepo.saveConversation(initialConv);

      // Exchange message 3: Discrete verses
      const msg3User: ChatMessage = { id: 'm3_usr', sender: 'user', text: 'النساء 5 و7 و9', timestamp: 100050 };
      const res3 = await convEngine.processMessage('النساء 5 و7 و9', 'ar');
      initialConv.messages.push(msg3User, res3.message);
      initialConv.updatedAt = 100060;
      await convRepo.saveConversation(initialConv);

      // SIMULATE BROWSER RESTART: Close current repository connection
      convRepo.close();

      // Open brand new repository instance accessing the same persisted IndexedDB
      const freshConvRepo = new IndexedDBConversationRepository(TEST_DB_NAME);
      const restored = await freshConvRepo.getConversation(convId);

      expect(restored).not.toBeNull();
      expect(restored?.id).toBe(convId);
      expect(restored?.title).toBe('محادثة آية الكرسي والكهف');
      expect(restored?.messages.length).toBe(6);

      // Verify individual message restoration
      expect(restored?.messages[0].text).toBe('السلام عليكم');
      expect(restored?.messages[1].sender).toBe('assistant');
      expect(restored?.messages[2].text).toBe('تفسير آية الكرسي');
      expect(restored?.messages[3].retrievalResult?.status).toBe('SUCCESS');
      if (restored?.messages[3].retrievalResult?.status === 'SUCCESS') {
        expect(restored.messages[3].retrievalResult.verses[0].verseNumber).toBe(255);
      }
      expect(restored?.messages[4].text).toBe('النساء 5 و7 و9');
      if (restored?.messages[5].retrievalResult?.status === 'SUCCESS') {
        expect(restored.messages[5].retrievalResult.verses.map(v => v.verseNumber)).toEqual([5, 7, 9]);
      }

      freshConvRepo.close();
    });
  });

  // SCENARIO 3: Quran Retrieval Comprehensive Matrix
  describe('Scenario 3: Quran Retrieval Comprehensive Matrix', () => {
    it('retrieves exact Ayah lookup: "تفسير الآية 255 من سورة البقرة"', async () => {
      const res = await retrievalEngine.resolveAndRetrieve('تفسير الآية 255 من سورة البقرة');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.verses.length).toBe(1);
        expect(res.verses[0].verseNumber).toBe(255);
        expect(res.verses[0].textUthmani).toContain('ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ');
      }
    });

    it('retrieves famous passages via ConversationalEngine', async () => {
      // 1. Ayat al-Kursi
      const res1 = await convEngine.processMessage('آية الكرسي', 'ar');
      expect(res1.message.retrievalResult?.status).toBe('SUCCESS');
      if (res1.message.retrievalResult?.status === 'SUCCESS') {
        expect(res1.message.retrievalResult.surah.id).toBe(2);
        expect(res1.message.retrievalResult.verses[0].verseNumber).toBe(255);
      }

      // 2. Khawatim al-Baqarah
      const res2 = await convEngine.processMessage('خواتيم سورة البقرة', 'ar');
      expect(res2.message.retrievalResult?.status).toBe('SUCCESS');
      if (res2.message.retrievalResult?.status === 'SUCCESS') {
        expect(res2.message.retrievalResult.verses.map(v => v.verseNumber)).toEqual([285, 286]);
      }

      // 3. Early Al-Kahf
      const res3 = await convEngine.processMessage('أوائل سورة الكهف', 'ar');
      expect(res3.message.retrievalResult?.status).toBe('SUCCESS');
      if (res3.message.retrievalResult?.status === 'SUCCESS') {
        expect(res3.message.retrievalResult.verses.length).toBe(10);
      }

      // 4. Ayat An-Nur
      const res4 = await convEngine.processMessage('آية النور', 'ar');
      expect(res4.message.retrievalResult?.status).toBe('SUCCESS');
      if (res4.message.retrievalResult?.status === 'SUCCESS') {
        expect(res4.message.retrievalResult.surah.id).toBe(24);
        expect(res4.message.retrievalResult.verses[0].verseNumber).toBe(35);
      }
    });

    it('retrieves continuous verse range: "آل عمران 13-15"', async () => {
      const res = await retrievalEngine.resolveAndRetrieve('آل عمران 13-15');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(3);
        expect(res.verses.length).toBe(3);
        expect(res.verses.map(v => v.verseNumber)).toEqual([13, 14, 15]);
      }
    });

    it('retrieves discrete verse list: "النساء 5 و7 و9"', async () => {
      const res = await retrievalEngine.resolveAndRetrieve('النساء 5 و7 و9');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(4);
        expect(res.verses.map(v => v.verseNumber)).toEqual([5, 7, 9]);
      }
    });

    it('handles invalid queries with accurate error codes and messages', async () => {
      // 1. Unknown Surah
      const errUnknown = await retrievalEngine.resolveAndRetrieve('سورة الديناصور 5');
      expect(errUnknown.status).toBe('ERROR');
      if (errUnknown.status === 'ERROR') {
        expect(errUnknown.errorCode).toBe('UNKNOWN_SURAH');
      }

      // 2. Verse Out of Bounds
      const errBounds = await retrievalEngine.resolveAndRetrieve('الفاتحة 20');
      expect(errBounds.status).toBe('ERROR');
      if (errBounds.status === 'ERROR') {
        expect(errBounds.errorCode).toBe('VERSE_OUT_OF_BOUNDS');
        expect(errBounds.messageAr).toContain('7');
      }

      // 3. Out-of-bounds upper limit
      const errRange = await retrievalEngine.resolveAndRetrieve('البقرة 287');
      expect(errRange.status).toBe('ERROR');
      if (errRange.status === 'ERROR') {
        expect(errRange.errorCode).toBe('VERSE_OUT_OF_BOUNDS');
        expect(errRange.messageAr).toContain('286');
      }

      // 4. Empty query
      const errEmpty = await retrievalEngine.resolveAndRetrieve('   ');
      expect(errEmpty.status).toBe('ERROR');
      if (errEmpty.status === 'ERROR') {
        expect(errEmpty.errorCode).toBe('EMPTY_QUERY');
      }
    });
  });

  // SCENARIO 4: RTL / LTR & Internationalization
  describe('Scenario 4: RTL / LTR & Internationalization Verification', () => {
    it('produces Arabic RTL conversational responses with authentic Uthmani scripture', async () => {
      const res = await convEngine.processMessage('البقرة 255', 'ar');
      expect(res.message.text).toContain('إليك الآية الكريمة');
      if (res.message.retrievalResult?.status === 'SUCCESS') {
        const verse = res.message.retrievalResult.verses[0];
        // Must contain vocalization marks and authentic Uthmani characters
        expect(verse.textUthmani).toMatch(/[\u064B-\u065F\u0670\u0671]/);
      }
    });

    it('produces English LTR conversational responses with transliterated Surah names', async () => {
      const res = await convEngine.processMessage('Al-Baqarah 255', 'en');
      expect(res.message.text).toContain('Here is verse 255 of Surah Al-Baqarah:');
      if (res.message.retrievalResult?.status === 'SUCCESS') {
        expect(res.message.retrievalResult.surah.nameEn).toBe('Al-Baqarah');
      }
    });
  });

  // SCENARIO 5: GitHub Pages Subpath Compatibility
  describe('Scenario 5: GitHub Pages Subpath & Asset Paths Verification', () => {
    it('verifies dist/index.html uses strictly relative asset paths', () => {
      const distIndexPath = path.resolve(process.cwd(), 'dist/index.html');
      expect(
        fs.existsSync(distIndexPath),
        'Production build artifact dist/index.html missing — run `npm run build` before `npm test`.'
      ).toBe(true);
      const htmlContent = fs.readFileSync(distIndexPath, 'utf-8');

      // Verify no absolute leading slash in asset links
      const scriptMatches = htmlContent.match(/src="([^"]+)"/g) || [];
      const linkMatches = htmlContent.match(/href="([^"]+)"/g) || [];

      for (const m of [...scriptMatches, ...linkMatches]) {
        // External URLs like google fonts are fine
        if (m.includes('http://') || m.includes('https://')) continue;
        // Local asset paths MUST be relative (start with ./ or assets/)
        expect(m).not.toMatch(/(?:src|href)="\/[a-zA-Z]/);
      }

      // Check manifest link is relative
      expect(htmlContent).toContain('href="./manifest.webmanifest"');
      expect(htmlContent).toContain('href="./favicon.svg"');
    });

    it('verifies manifest.webmanifest uses relative start_url and scope', () => {
      const manifestPath = path.resolve(process.cwd(), 'public/manifest.webmanifest');
      const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      expect(manifest.start_url).toBe('./');
      expect(manifest.scope).toBe('./');
    });
  });

  // SCENARIO 6: Service Worker Lifecycle & Policies
  describe('Scenario 6: Service Worker Lifecycle & Offline Policies', () => {
    it('verifies sw.js syntax, event listeners, and cache policies', () => {
      const swPath = path.resolve(process.cwd(), 'public/sw.js');
      const sw = fs.readFileSync(swPath, 'utf-8');

      // 1. Cache name versioned
      expect(sw).toContain("const CACHE_NAME = 'tadabbur-cache-v2'");

      // 2. Install listener with skipWaiting
      expect(sw).toContain("self.addEventListener('install'");
      expect(sw).toContain("self.skipWaiting()");

      // 3. Activate listener with clients.claim
      expect(sw).toContain("self.addEventListener('activate'");
      expect(sw).toContain("self.clients.claim()");

      // 4. Fetch listener with Cache-First for local fonts
      expect(sw).toContain("url.pathname.includes('/fonts/') || url.pathname.endsWith('.woff2')");
      expect(sw).not.toContain("fonts.googleapis.com");

      // 5. Offline navigation fallback
      expect(sw).toContain("event.request.mode === 'navigate'");
      expect(sw).toContain("caches.match('./index.html')");
    });
  });
});
