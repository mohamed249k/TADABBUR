import { describe, it, expect } from 'vitest';
import { parseQuranQuery } from '../src/core/search/parser';

describe('Deterministic Natural Language Query Parser Suite', () => {
  describe('Single Ayah Parsing', () => {
    it('parses direct Arabic Surah and Ayah', () => {
      const res = parseQuranQuery('البقرة 255');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.ayahs).toEqual([255]);
      }
    });

    it('parses conversational Arabic intent with keywords', () => {
      const res = parseQuranQuery('تفسير الآية 10 من سورة البقرة');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.ayahs).toEqual([10]);
      }
    });

    it('parses English transliteration and keywords', () => {
      const res = parseQuranQuery('Explain Al-Baqarah verse 255');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.ayahs).toEqual([255]);
      }
    });

    it('parses colon coordinate notation "2:255"', () => {
      const res = parseQuranQuery('2:255');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.ayahs).toEqual([255]);
      }
    });
  });

  describe('Eastern Arabic-Indic Numerals Support', () => {
    it('parses Arabic-Indic numerals in single verse', () => {
      const res = parseQuranQuery('البقرة ٢٥٥');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(2);
        expect(res.ayahs).toEqual([255]);
      }
    });

    it('parses Arabic-Indic numerals in ranges', () => {
      const res = parseQuranQuery('آل عمران ١٣-١٥');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(3);
        expect(res.ayahs).toEqual([13, 14, 15]);
      }
    });
  });

  describe('Continuous Verse Ranges', () => {
    it('parses hyphenated range: "آل عمران 13-15"', () => {
      const res = parseQuranQuery('آل عمران 13-15');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(3);
        expect(res.ayahs).toEqual([13, 14, 15]);
      }
    });

    it('parses verbal Arabic range: "من 10 إلى 15 من سورة النساء"', () => {
      const res = parseQuranQuery('من 10 إلى 15 من سورة النساء');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(4);
        expect(res.ayahs).toEqual([10, 11, 12, 13, 14, 15]);
      }
    });

    it('parses English range: "Ali \'Imran 13-15"', () => {
      const res = parseQuranQuery("Ali 'Imran 13-15");
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(3);
        expect(res.ayahs).toEqual([13, 14, 15]);
      }
    });
  });

  describe('Discrete Ayah Lists', () => {
    it('parses conjunction list: "النساء 5 و7 و9"', () => {
      const res = parseQuranQuery('النساء 5 و7 و9');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(4);
        expect(res.ayahs).toEqual([5, 7, 9]);
      }
    });

    it('parses comma-separated list: "An-Nisa 5, 7, 9"', () => {
      const res = parseQuranQuery('An-Nisa 5, 7, 9');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(4);
        expect(res.ayahs).toEqual([5, 7, 9]);
      }
    });
  });

  describe('Historical Aliases Resolution', () => {
    it('resolves "بني إسرائيل" to Surah 17 (Al-Isra)', () => {
      const res = parseQuranQuery('بني إسرائيل 1');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(17);
        expect(res.ayahs).toEqual([1]);
      }
    });

    it('resolves "تبارك" to Surah 67 (Al-Mulk)', () => {
      const res = parseQuranQuery('تبارك 2');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(67);
        expect(res.ayahs).toEqual([2]);
      }
    });

    it('resolves "عم" to Surah 78 (An-Naba)', () => {
      const res = parseQuranQuery('عم 1');
      expect(res.status).toBe('SUCCESS');
      if (res.status === 'SUCCESS') {
        expect(res.surah.id).toBe(78);
        expect(res.ayahs).toEqual([1]);
      }
    });
  });

  describe('Boundary Enforcement & Error Handling', () => {
    it('rejects Ayah out of bounds: "الفاتحة 8"', () => {
      const res = parseQuranQuery('الفاتحة 8');
      expect(res.status).toBe('ERROR');
      if (res.status === 'ERROR') {
        expect(res.errorCode).toBe('VERSE_OUT_OF_BOUNDS');
        expect(res.messageAr).toContain('الفاتحة تحتوي على 7 آية فقط');
      }
    });

    it('rejects Ayah 287 of Al-Baqarah: "البقرة 287"', () => {
      const res = parseQuranQuery('البقرة 287');
      expect(res.status).toBe('ERROR');
      if (res.status === 'ERROR') {
        expect(res.errorCode).toBe('VERSE_OUT_OF_BOUNDS');
        expect(res.messageAr).toContain('286 آية فقط');
      }
    });

    it('rejects unknown Surah: "سورة الديناصور 1"', () => {
      const res = parseQuranQuery('سورة الديناصور 1');
      expect(res.status).toBe('ERROR');
      if (res.status === 'ERROR') {
        expect(res.errorCode).toBe('UNKNOWN_SURAH');
      }
    });

    it('rejects empty query: ""', () => {
      const res = parseQuranQuery('');
      expect(res.status).toBe('ERROR');
      if (res.status === 'ERROR') {
        expect(res.errorCode).toBe('EMPTY_QUERY');
      }
    });
  });
});
