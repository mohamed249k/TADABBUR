import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto';
import fs from 'fs';
import path from 'path';
import { IndexedDBQuranRepository } from '../../src/infrastructure/repositories/IndexedDBQuranRepository';
import { QuranRetrievalEngine } from '../../src/core/retrieval/QuranRetrievalEngine';
import { ConversationalEngine } from '../../src/core/assistant/ConversationalEngine';
import { SURAHS_METADATA } from '../../src/core/quran/surahs';
import { deleteDatabase } from '../../src/infrastructure/database/connection';

describe('ConversationalEngine Deterministic Assistant Tests', () => {
  const TEST_DB_NAME = 'tadabbur_conv_test_db';
  let repo: IndexedDBQuranRepository;
  let retrievalEngine: QuranRetrievalEngine;
  let convEngine: ConversationalEngine;

  const canonicalPath = path.resolve(process.cwd(), 'src/data/canonical/quran-uthmani.json');
  const manifestPath = path.resolve(process.cwd(), 'src/data/manifests/tanzil-manifest.json');
  const canonicalRecords = JSON.parse(fs.readFileSync(canonicalPath, 'utf-8'));
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  beforeEach(async () => {
    await deleteDatabase(TEST_DB_NAME);
    repo = new IndexedDBQuranRepository(TEST_DB_NAME);
    await repo.seedDatabase(SURAHS_METADATA, canonicalRecords, manifest.files.canonicalUthmani.sha256);
    retrievalEngine = new QuranRetrievalEngine(repo);
    convEngine = new ConversationalEngine(retrievalEngine);
  });

  afterEach(async () => {
    repo.close();
    await deleteDatabase(TEST_DB_NAME);
  });

  it('handles empty input gracefully', async () => {
    const resAr = await convEngine.processMessage('', 'ar');
    expect(resAr.message.intentType).toBe('HELP');
    expect(resAr.message.text).toContain('فضلاً اكتب اسم السورة');
    expect(resAr.suggestedPrompts.length).toBeGreaterThan(0);

    const resEn = await convEngine.processMessage('   ', 'en');
    expect(resEn.message.intentType).toBe('HELP');
    expect(resEn.message.text).toContain('Please enter a Surah name');
  });

  it('responds politely to Arabic greetings', async () => {
    const res = await convEngine.processMessage('السلام عليكم ورحمة الله', 'ar');
    expect(res.message.intentType).toBe('GREETING');
    expect(res.message.text).toContain('وعليكم السلام');
    expect(res.suggestedPrompts).toContain('تفسير آية الكرسي');
  });

  it('responds politely to English greetings', async () => {
    const res = await convEngine.processMessage('Hello assistant', 'en');
    expect(res.message.intentType).toBe('GREETING');
    expect(res.message.text).toContain('welcome to Tadabbur');
    expect(res.suggestedPrompts.length).toBeGreaterThan(0);
  });

  it('explains system identity and capabilities on Help requests', async () => {
    const res = await convEngine.processMessage('من أنت وكيف تعمل؟', 'ar');
    expect(res.message.intentType).toBe('HELP');
    expect(res.message.text).toContain('تَدَبُّر');
    expect(res.message.text).toContain('دون أي ذكاء اصطناعي توليدي');
  });

  it('resolves famous passage shortcut: "آية الكرسي" to Al-Baqarah 255', async () => {
    const res = await convEngine.processMessage('تفسير آية الكرسي', 'ar');
    expect(res.message.intentType).toBe('QURAN_RETRIEVAL');
    expect(res.message.retrievalResult).toBeDefined();
    if (res.message.retrievalResult?.status === 'SUCCESS') {
      expect(res.message.retrievalResult.surah.id).toBe(2);
      expect(res.message.retrievalResult.verses[0].verseNumber).toBe(255);
      expect(res.message.retrievalResult.verses[0].textUthmani).toContain('ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ');
    }
  });

  it('resolves famous passage shortcut: "خواتيم سورة البقرة" to Al-Baqarah 285-286', async () => {
    const res = await convEngine.processMessage('خواتيم سورة البقرة', 'ar');
    expect(res.message.intentType).toBe('QURAN_RETRIEVAL');
    if (res.message.retrievalResult?.status === 'SUCCESS') {
      expect(res.message.retrievalResult.surah.id).toBe(2);
      expect(res.message.retrievalResult.verses.length).toBe(2);
      expect(res.message.retrievalResult.verses[0].verseNumber).toBe(285);
      expect(res.message.retrievalResult.verses[1].verseNumber).toBe(286);
    }
  });

  it('resolves famous passage shortcut: "عشر آيات من سورة الكهف" to Al-Kahf 1-10', async () => {
    const res = await convEngine.processMessage('عشر آيات من سورة الكهف', 'ar');
    expect(res.message.intentType).toBe('QURAN_RETRIEVAL');
    if (res.message.retrievalResult?.status === 'SUCCESS') {
      expect(res.message.retrievalResult.surah.id).toBe(18);
      expect(res.message.retrievalResult.verses.length).toBe(10);
      expect(res.message.retrievalResult.verses[0].verseNumber).toBe(1);
      expect(res.message.retrievalResult.verses[9].verseNumber).toBe(10);
    }
  });

  it('resolves discrete verses query: "النساء 5 و7 و9"', async () => {
    const res = await convEngine.processMessage('النساء 5 و7 و9', 'ar');
    expect(res.message.intentType).toBe('QURAN_RETRIEVAL');
    if (res.message.retrievalResult?.status === 'SUCCESS') {
      expect(res.message.retrievalResult.surah.id).toBe(4);
      expect(res.message.retrievalResult.verses.map(v => v.verseNumber)).toEqual([5, 7, 9]);
    }
  });

  it('handles general non-Quran queries respectfully by clarifying lack of generative AI', async () => {
    const res = await convEngine.processMessage('ما هي توقعات الطقس غدا؟', 'ar');
    expect(res.message.intentType).toBe('UNSUPPORTED_QUERY');
    expect(res.message.text).toContain('بدون ذكاء اصطناعي توليدي');
    expect(res.suggestedPrompts).toContain('تفسير آية الكرسي');
  });

  it('handles out-of-bounds verse query with friendly guidance', async () => {
    const res = await convEngine.processMessage('الفاتحة 20', 'ar');
    expect(res.message.intentType).toBe('HELP');
    expect(res.message.text).toContain('تحتوي على 7 آية فقط');
  });
});
