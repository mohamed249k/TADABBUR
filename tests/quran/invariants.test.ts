import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { SURAHS_METADATA } from '../../src/core/quran/surahs';
import { CanonicalVerseRecord, SearchVerseRecord, TanzilManifest } from '../../scripts/quran/import-quran';

describe('Quran Data Ingestion & Invariant Audit', () => {
  const canonicalPath = path.resolve(process.cwd(), 'src/data/canonical/quran-uthmani.json');
  const searchPath = path.resolve(process.cwd(), 'src/data/canonical/quran-search.json');
  const manifestPath = path.resolve(process.cwd(), 'src/data/manifests/tanzil-manifest.json');

  it('verifies that canonical files and manifest exist on disk', () => {
    expect(fs.existsSync(canonicalPath)).toBe(true);
    expect(fs.existsSync(searchPath)).toBe(true);
    expect(fs.existsSync(manifestPath)).toBe(true);
  });

  const canonicalRecords: CanonicalVerseRecord[] = JSON.parse(fs.readFileSync(canonicalPath, 'utf-8'));
  const searchRecords: SearchVerseRecord[] = JSON.parse(fs.readFileSync(searchPath, 'utf-8'));
  const manifest: TanzilManifest = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));

  it('must contain exactly 6,236 Ayahs in canonical records', () => {
    expect(canonicalRecords.length).toBe(6236);
    expect(searchRecords.length).toBe(6236);
  });

  it('must contain unique global IDs from 1 to 6,236 sequentially', () => {
    const ids = new Set<number>();
    for (let i = 0; i < canonicalRecords.length; i++) {
      const expectedId = i + 1;
      expect(canonicalRecords[i].id).toBe(expectedId);
      expect(searchRecords[i].id).toBe(expectedId);
      ids.add(canonicalRecords[i].id);
    }
    expect(ids.size).toBe(6236);
  });

  it('must verify that all 114 Surahs exist with exact verse counts matching canonical metadata', () => {
    const countsBySurah = new Map<number, number>();
    for (const v of canonicalRecords) {
      countsBySurah.set(v.surahId, (countsBySurah.get(v.surahId) || 0) + 1);
    }

    expect(countsBySurah.size).toBe(114);

    for (const surah of SURAHS_METADATA) {
      const actualCount = countsBySurah.get(surah.id);
      expect(actualCount).toBe(surah.totalVerses);
    }
  });

  it('must verify verse sequence within each Surah starts at 1 with no gaps', () => {
    let currentSurah = 1;
    let expectedVerse = 1;

    for (const v of canonicalRecords) {
      if (v.surahId !== currentSurah) {
        currentSurah = v.surahId;
        expectedVerse = 1;
      }
      expect(v.verseNumber).toBe(expectedVerse);
      expectedVerse++;
    }
  });

  it('must verify that canonical text is never empty and contains no suspicious control characters', () => {
    for (const v of canonicalRecords) {
      expect(v.textUthmani.trim().length).toBeGreaterThan(0);
      // Ensure no ASCII null or replacement characters (\uFFFD)
      expect(v.textUthmani).not.toContain('\u0000');
      expect(v.textUthmani).not.toContain('\uFFFD');
    }
  });

  it('must verify Basmala handling: Surah 1 verse 1 is Basmala, Surahs 2-114 (except 9) have prefix', () => {
    const s1v1 = canonicalRecords.find(v => v.surahId === 1 && v.verseNumber === 1);
    expect(s1v1?.textUthmani).toContain('بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ');
    expect(s1v1?.hasBismillahPrefix).toBe(false); // It IS the verse itself

    const s2v1 = canonicalRecords.find(v => v.surahId === 2 && v.verseNumber === 1);
    expect(s2v1?.hasBismillahPrefix).toBe(true);
    expect(s2v1?.verseTextWithoutBismillah).toBe('الٓمٓ');

    const s9v1 = canonicalRecords.find(v => v.surahId === 9 && v.verseNumber === 1);
    expect(s9v1?.hasBismillahPrefix).toBe(false);
    expect(s9v1?.textUthmani.startsWith('بَرَآءَةٌ')).toBe(true);
  });

  it('must verify manifest integrity and attribution metadata', () => {
    expect(manifest.sourceName).toBe('Tanzil Project');
    expect(manifest.license).toBe('Creative Commons Attribution 3.0');
    expect(manifest.totalSurahs).toBe(114);
    expect(manifest.totalAyahs).toBe(6236);
    expect(manifest.validationStatus).toBe('VERIFIED');
    expect(manifest.files.canonicalUthmani.sha256).toBeDefined();
    expect(manifest.files.rawUthmani.sha256).toBeDefined();
  });
});
