import { describe, it, expect } from 'vitest';
import { SURAHS_METADATA } from '../src/core/quran/surahs';

describe('Quran Mathematical Invariants Suite', () => {
  it('must contain exactly 114 Surahs', () => {
    expect(SURAHS_METADATA.length).toBe(114);
  });

  it('must sum up to exactly 6,236 Ayahs across all Surahs (Kufan/Hafs standard)', () => {
    const totalAyahs = SURAHS_METADATA.reduce((sum, s) => sum + s.totalVerses, 0);
    expect(totalAyahs).toBe(6236);
  });

  it('must verify verse counts of anchor Surahs', () => {
    const fatiha = SURAHS_METADATA.find(s => s.id === 1);
    const baqarah = SURAHS_METADATA.find(s => s.id === 2);
    const aalImran = SURAHS_METADATA.find(s => s.id === 3);
    const ikhlas = SURAHS_METADATA.find(s => s.id === 112);
    const nas = SURAHS_METADATA.find(s => s.id === 114);

    expect(fatiha?.totalVerses).toBe(7);
    expect(baqarah?.totalVerses).toBe(286);
    expect(aalImran?.totalVerses).toBe(200);
    expect(ikhlas?.totalVerses).toBe(4);
    expect(nas?.totalVerses).toBe(6);
  });

  it('must verify that Surah At-Tawbah (9) has no Bismillah prefix and all other 113 do', () => {
    const tawbah = SURAHS_METADATA.find(s => s.id === 9);
    expect(tawbah?.bismillahPrefixed).toBe(false);

    const otherSurahs = SURAHS_METADATA.filter(s => s.id !== 9);
    expect(otherSurahs.every(s => s.bismillahPrefixed)).toBe(true);
  });

  it('must have contiguous sequential IDs from 1 to 114', () => {
    SURAHS_METADATA.forEach((surah, index) => {
      expect(surah.id).toBe(index + 1);
    });
  });
});
