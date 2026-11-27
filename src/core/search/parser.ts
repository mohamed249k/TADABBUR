import { SURAHS_METADATA } from '../quran/surahs';
import { normalizeForSearch, convertEasternNumerals } from './normalizer';
import { SurahMetadata } from '../../domain/models';

export interface ParsedQuerySuccess {
  status: 'SUCCESS';
  rawQuery: string;
  surah: SurahMetadata;
  ayahs: number[];
  ranges: Array<{ from: number; to: number }>;
  isWholeSurah: boolean;
}

export interface ParsedQueryError {
  status: 'ERROR';
  rawQuery: string;
  errorCode:
    | 'EMPTY_QUERY'
    | 'UNKNOWN_SURAH'
    | 'AMBIGUOUS_QUERY'
    | 'VERSE_OUT_OF_BOUNDS'
    | 'INVALID_NUMERIC_RANGE'
    | 'NO_VERSE_SPECIFIED';
  messageAr: string;
  messageEn: string;
  context?: Record<string, unknown>;
}

export type ParseQueryResult = ParsedQuerySuccess | ParsedQueryError;

// Map of standalone aliases and common transliterations
const SURAH_ALIASES: Record<string, number> = {
  // Historical / alternate names in Arabic
  'بني اسرائيل': 17, // الإسراء
  'بني إسرائيل': 17,
  'تبارك': 67, // الملك
  'الملائكه': 35, // فاطر
  'الملائكة': 35,
  'المؤمن': 40, // غافر
  'عم': 78, // النبأ
  'الدهر': 76, // الإنسان
  'الانسان': 76,
  'المص': 7, // الأعراف
  'الر': 10, // يونس
  'المر': 13, // الرعد
  'طسم': 26, // الشعراء
  'يس': 36,
  'حم': 40, // غافر
  'ق': 50,
  'ن': 68, // القلم
  'ص': 38,

  // Common English Transliteration Variants
  'al baqarah': 2,
  'al baqara': 2,
  'baqarah': 2,
  'baqara': 2,
  'albaqarah': 2,
  'albaqara': 2,
  'the cow': 2,
  'ali imran': 3,
  'al imran': 3,
  'aal imran': 3,
  'aal-i-imraan': 3,
  'aliimran': 3,
  'alimran': 3,
  'family of imran': 3,
  'an nisa': 4,
  'an nisaa': 4,
  'annisa': 4,
  'annisaa': 4,
  'nisa': 4,
  'nisaa': 4,
  'women': 4,
  'the women': 4,
  'al maidah': 5,
  'al maida': 5,
  'maidah': 5,
  'al anaam': 6,
  'al anam': 6,
  'al araf': 7,
  'al anfal': 8,
  'at tawbah': 9,
  'at tawba': 9,
  'tawbah': 9,
  'al kahf': 18,
  'kahf': 18,
  'alkahf': 18,
  'the cave': 18,
  'al ikhlas': 112,
  'ikhlas': 112,
  'alikhlas': 112,
  'al falaq': 113,
  'falaq': 113,
  'alfalaq': 113,
  'an nas': 114,
  'nas': 114,
  'annas': 114,
};

// Build index of normalized Surah names to metadata
interface SurahLookupEntry {
  surah: SurahMetadata;
  normalizedAr: string;
  nameWithAl: string;
  nameWithoutAl: string;
  normalizedEn: string;
}

const SURAH_INDEX: SurahLookupEntry[] = SURAHS_METADATA.map((s) => {
  const normAr = normalizeForSearch(s.nameAr);
  const withoutAl = normAr.startsWith('ال') ? normAr.slice(2) : normAr;
  return {
    surah: s,
    normalizedAr: normAr,
    nameWithAl: normAr.startsWith('ال') ? normAr : 'ال' + normAr,
    nameWithoutAl: withoutAl,
    normalizedEn: s.nameEn.toLowerCase().replace(/[^a-z0-9]/g, ''),
  };
});

// Stop words to strip out from intent
const STOP_WORDS_AR = new Set([
  'تفسير', 'معنى', 'شرح', 'سورة', 'سوره', 'اية', 'آية', 'آيات', 'ايات',
  'رقم', 'من', 'في', 'عن', 'الي', 'إلى', 'حتى', 'بيان', 'الايه', 'الايات',
  'ميسر', 'الميسر', 'ابن', 'كثير', 'ابنكثير'
]);

const STOP_WORDS_EN = new Set([
  'tafsir', 'tafseer', 'explain', 'explanation', 'meaning', 'surah', 'sura',
  'chapter', 'ayah', 'ayahs', 'verse', 'verses', 'of', 'in', 'from', 'to',
  'muyassar', 'kathir', 'ibn-kathir'
]);

/**
 * Deterministic natural language query parser for Quranic coordinates.
 */
export function parseQuranQuery(rawQuery: string): ParseQueryResult {
  if (!rawQuery || rawQuery.trim() === '') {
    return {
      status: 'ERROR',
      rawQuery,
      errorCode: 'EMPTY_QUERY',
      messageAr: 'يرجى إدخال اسم السورة ورقم الآية للبحث.',
      messageEn: 'Please enter a Surah name and Ayah number to search.'
    };
  }

  const queryWithWesternDigits = convertEasternNumerals(rawQuery.trim());

  // Check direct colon coordinate format: "2:255" or "18:10-15"
  const colonMatch = queryWithWesternDigits.match(/^(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?$/);
  if (colonMatch) {
    const surahId = parseInt(colonMatch[1], 10);
    const startAyah = parseInt(colonMatch[2], 10);
    const endAyah = colonMatch[3] ? parseInt(colonMatch[3], 10) : startAyah;

    const surah = SURAHS_METADATA.find((s) => s.id === surahId);
    if (!surah) {
      return {
        status: 'ERROR',
        rawQuery,
        errorCode: 'UNKNOWN_SURAH',
        messageAr: `رقم السورة (${surahId}) غير صحيح. السور من 1 إلى 114.`,
        messageEn: `Surah number (${surahId}) is invalid. Surahs range from 1 to 114.`
      };
    }

    return validateAndBuildSuccess(rawQuery, surah, startAyah, endAyah);
  }

  // Attempt entity extraction
  const resolved = resolveSurahAndAyahs(queryWithWesternDigits);
  if (resolved.status === 'ERROR') {
    return resolved;
  }

  return validateAndBuildSuccess(rawQuery, resolved.surah, resolved.startAyah, resolved.endAyah, resolved.discreteList);
}

function tokenizeWords(text: string): string[] {
  return text.split(/[\s,،؛:]+/).filter(Boolean);
}

function resolveSurahAndAyahs(input: string): 
  | { status: 'SUCCESS'; surah: SurahMetadata; startAyah: number; endAyah: number; discreteList?: number[] }
  | ParsedQueryError {
  
  const rawTokens = tokenizeWords(input);
  const normalizedTokens = rawTokens.map(t => normalizeForSearch(t));
  const cleanEnglishTokens = rawTokens.map(t => t.toLowerCase().replace(/[^a-z0-9]/g, '')).filter(Boolean);

  // 1. Check alias dictionary (both Arabic and English variants)
  for (const [alias, surahId] of Object.entries(SURAH_ALIASES)) {
    const isArabicAlias = /[\u0600-\u06FF]/.test(alias);
    const aliasTokens = isArabicAlias 
      ? tokenizeWords(normalizeForSearch(alias))
      : tokenizeWords(alias.toLowerCase().replace(/[^a-z0-9\s]/g, ''));
    
    const targetTokens = isArabicAlias ? normalizedTokens : cleanEnglishTokens;
    const matchIndex = findTokenSubsequence(targetTokens, aliasTokens);

    if (matchIndex !== -1) {
      const surah = SURAHS_METADATA.find(s => s.id === surahId);
      if (surah) {
        const remainingTokens = [
          ...rawTokens.slice(0, matchIndex),
          ...rawTokens.slice(matchIndex + aliasTokens.length)
        ];
        const numericTokens = extractNumbersFromTokens(remainingTokens);
        return buildFromNumericTokens(input, surah, numericTokens);
      }
    }
  }

  // 2. Check canonical Arabic names and English transliterations
  const sortedIndex = [...SURAH_INDEX].sort((a, b) => b.normalizedAr.length - a.normalizedAr.length);

  for (const entry of sortedIndex) {
    const arTokens = tokenizeWords(entry.normalizedAr);
    const matchIndex = findTokenSubsequence(normalizedTokens, arTokens);

    if (matchIndex !== -1) {
      const remainingTokens = [
        ...rawTokens.slice(0, matchIndex),
        ...rawTokens.slice(matchIndex + arTokens.length)
      ];
      const numericTokens = extractNumbersFromTokens(remainingTokens);
      return buildFromNumericTokens(input, entry.surah, numericTokens);
    }

    // Check without "ال" (e.g. "بقرة")
    if (entry.nameWithoutAl.length >= 3) {
      const withoutAlTokens = tokenizeWords(entry.nameWithoutAl);
      const matchWithoutAl = findTokenSubsequence(normalizedTokens, withoutAlTokens);
      if (matchWithoutAl !== -1) {
        const remainingTokens = [
          ...rawTokens.slice(0, matchWithoutAl),
          ...rawTokens.slice(matchWithoutAl + withoutAlTokens.length)
        ];
        const numericTokens = extractNumbersFromTokens(remainingTokens);
        return buildFromNumericTokens(input, entry.surah, numericTokens);
      }
    }

    // Check English names
    const cleanEnName = entry.normalizedEn;
    const enMatchIndex = cleanEnglishTokens.indexOf(cleanEnName);
    if (enMatchIndex !== -1) {
      const remainingTokens = [
        ...rawTokens.slice(0, enMatchIndex),
        ...rawTokens.slice(enMatchIndex + 1)
      ];
      const numericTokens = extractNumbersFromTokens(remainingTokens);
      return buildFromNumericTokens(input, entry.surah, numericTokens);
    }

    // Check multi-word English like "aal-i-imraan"
    const enNameParts = entry.surah.nameEn.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    if (enNameParts.length > 1) {
      const matchEnSeq = findTokenSubsequence(cleanEnglishTokens, enNameParts);
      if (matchEnSeq !== -1) {
        const remainingTokens = [
          ...rawTokens.slice(0, matchEnSeq),
          ...rawTokens.slice(matchEnSeq + enNameParts.length)
        ];
        const numericTokens = extractNumbersFromTokens(remainingTokens);
        return buildFromNumericTokens(input, entry.surah, numericTokens);
      }
    }
  }

  // 3. Check plain number coordinates: "2 255"
  const hasUnrecognizedWords = rawTokens.some(t => {
    const norm = normalizeForSearch(t);
    return isNaN(Number(t)) && !STOP_WORDS_AR.has(norm) && !STOP_WORDS_EN.has(t.toLowerCase());
  });

  if (!hasUnrecognizedWords) {
    const allNumbers = extractNumbersFromTokens(rawTokens);
    if (allNumbers.length >= 2) {
      const potentialSurahId = allNumbers[0];
      const surah = SURAHS_METADATA.find(s => s.id === potentialSurahId);
      if (surah) {
        return buildFromNumericTokens(input, surah, allNumbers.slice(1));
      }
    }
  }

  return {
    status: 'ERROR',
    rawQuery: input,
    errorCode: 'UNKNOWN_SURAH',
    messageAr: 'لم يتم التعرف على اسم السورة في طلبك. يرجى كتابة اسم السورة بوضوح (مثال: "البقرة 255").',
    messageEn: 'Could not identify the Surah name in your query. Please provide a clear Surah name (e.g., "Al-Baqarah 255").'
  };
}

function findTokenSubsequence(tokens: string[], subseq: string[]): number {
  if (subseq.length === 0 || tokens.length < subseq.length) return -1;
  for (let i = 0; i <= tokens.length - subseq.length; i++) {
    let match = true;
    for (let j = 0; j < subseq.length; j++) {
      if (tokens[i + j] !== subseq[j]) {
        match = false;
        break;
      }
    }
    if (match) return i;
  }
  return -1;
}

function extractNumbersFromTokens(tokens: string[]): number[] {
  const result: number[] = [];
  for (const token of tokens) {
    const norm = normalizeForSearch(token);
    if (STOP_WORDS_AR.has(norm) || STOP_WORDS_EN.has(token.toLowerCase())) {
      continue;
    }
    const matches = token.match(/\d+/g);
    if (matches) {
      for (const m of matches) {
        const num = parseInt(m, 10);
        if (!isNaN(num)) {
          result.push(num);
        }
      }
    }
  }
  return result;
}

function buildFromNumericTokens(rawQuery: string, surah: SurahMetadata, numbers: number[]):
  | { status: 'SUCCESS'; surah: SurahMetadata; startAyah: number; endAyah: number; discreteList?: number[] }
  | ParsedQueryError {
  
  if (numbers.length === 0) {
    return {
      status: 'SUCCESS',
      surah,
      startAyah: 1,
      endAyah: surah.totalVerses,
      discreteList: undefined
    };
  }

  if (numbers.length === 1) {
    return {
      status: 'SUCCESS',
      surah,
      startAyah: numbers[0],
      endAyah: numbers[0]
    };
  }

  const isRange = /[-–—]|(?:^|\s)(إلى|الي|حتى|to)(?:\s|$)/i.test(rawQuery);
  if (isRange && numbers.length === 2) {
    const min = Math.min(numbers[0], numbers[1]);
    const max = Math.max(numbers[0], numbers[1]);
    return {
      status: 'SUCCESS',
      surah,
      startAyah: min,
      endAyah: max
    };
  }

  const sortedUnique = Array.from(new Set(numbers)).sort((a, b) => a - b);
  return {
    status: 'SUCCESS',
    surah,
    startAyah: sortedUnique[0],
    endAyah: sortedUnique[sortedUnique.length - 1],
    discreteList: sortedUnique
  };
}

function validateAndBuildSuccess(
  rawQuery: string,
  surah: SurahMetadata,
  startAyah: number,
  endAyah: number,
  discreteList?: number[]
): ParseQueryResult {
  const targetAyahs = discreteList ?? Array.from({ length: endAyah - startAyah + 1 }, (_, i) => startAyah + i);

  for (const ayahNum of targetAyahs) {
    if (ayahNum < 1 || ayahNum > surah.totalVerses) {
      return {
        status: 'ERROR',
        rawQuery,
        errorCode: 'VERSE_OUT_OF_BOUNDS',
        messageAr: `سورة ${surah.nameAr} تحتوي على ${surah.totalVerses} آية فقط. الآية المطلوبة (${ayahNum}) غير صحيحة.`,
        messageEn: `Surah ${surah.nameEn} contains only ${surah.totalVerses} verses. Requested verse (${ayahNum}) is out of bounds.`,
        context: { surahId: surah.id, totalVerses: surah.totalVerses, requestedAyah: ayahNum }
      };
    }
  }

  return {
    status: 'SUCCESS',
    rawQuery,
    surah,
    ayahs: targetAyahs,
    ranges: [{ from: targetAyahs[0], to: targetAyahs[targetAyahs.length - 1] }],
    isWholeSurah: targetAyahs.length === surah.totalVerses
  };
}
