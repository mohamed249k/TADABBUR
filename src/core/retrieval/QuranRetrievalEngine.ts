/**
 * Core Retrieval Engine for Tadabbur
 *
 * Connects the deterministic search parser to local IndexedDB repositories.
 * Coordinates input parsing, bounds validation, and local verse retrieval
 * with zero external network dependencies.
 */

import { parseQuranQuery, ParseQueryResult } from '../search/parser';
import { IQuranRepository } from '../../domain/repositories';
import { SurahMetadata, AyahRecord } from '../../domain/models';

export interface QuranRetrievalSuccess {
  status: 'SUCCESS';
  rawQuery: string;
  surah: SurahMetadata;
  verses: AyahRecord[];
  ranges: Array<{ from: number; to: number }>;
  isWholeSurah: boolean;
  attribution: {
    sourceName: string;
    edition: string;
    license: string;
    url: string;
    copyrightNotice: string;
  };
}

export interface QuranRetrievalError {
  status: 'ERROR';
  rawQuery: string;
  errorCode:
    | 'EMPTY_QUERY'
    | 'UNKNOWN_SURAH'
    | 'AMBIGUOUS_QUERY'
    | 'VERSE_OUT_OF_BOUNDS'
    | 'INVALID_NUMERIC_RANGE'
    | 'NO_VERSE_SPECIFIED'
    | 'DATABASE_NOT_INITIALIZED'
    | 'DATA_INTEGRITY_ERROR'
    | 'REPOSITORY_QUERY_FAILED';
  messageAr: string;
  messageEn: string;
  context?: Record<string, unknown>;
}

export type QuranRetrievalResult = QuranRetrievalSuccess | QuranRetrievalError;

const TANZIL_ATTRIBUTION = {
  sourceName: 'Tanzil Project',
  edition: 'Tanzil Quran Text (Uthmani, Version 1.1)',
  license: 'Creative Commons Attribution 3.0 (with verbatim copying clause)',
  url: 'https://tanzil.net/',
  copyrightNotice: 'Tanzil Quran Text Copyright (C) 2007-2026 Tanzil Project'
};

export class QuranRetrievalEngine {
  private readonly quranRepo: IQuranRepository;

  constructor(quranRepo: IQuranRepository) {
    this.quranRepo = quranRepo;
  }

  public async resolveAndRetrieve(rawQuery: string): Promise<QuranRetrievalResult> {
    // 1. Stage 1: Deterministic natural language parsing & entity extraction
    const parsed: ParseQueryResult = parseQuranQuery(rawQuery);

    if (parsed.status === 'ERROR') {
      return {
        status: 'ERROR',
        rawQuery,
        errorCode: parsed.errorCode,
        messageAr: parsed.messageAr,
        messageEn: parsed.messageEn,
        context: parsed.context
      };
    }

    // 2. Stage 2: Query local IndexedDB repository
    try {
      let verses: AyahRecord[] = [];

      const isContinuousRange =
        parsed.ranges.length === 1 &&
        parsed.ranges[0].to - parsed.ranges[0].from + 1 === parsed.ayahs.length &&
        parsed.ayahs.length > 1;

      if (isContinuousRange) {
        // Continuous sequential range (e.g. 13-15)
        verses = await this.quranRepo.getAyahsRange(
          parsed.surah.id,
          parsed.ranges[0].from,
          parsed.ranges[0].to
        );
      } else if (parsed.ayahs.length === 1) {
        // Single verse
        const singleAyah = await this.quranRepo.getAyah(parsed.surah.id, parsed.ayahs[0]);
        if (singleAyah) {
          verses = [singleAyah];
        }
      } else {
        // Discrete list with gaps (e.g. 5, 7, 9)
        verses = await this.quranRepo.getAyahsList(parsed.surah.id, parsed.ayahs);
      }

      // 3. Stage 3: Verification of retrieval completeness
      if (verses.length === 0) {
        return {
          status: 'ERROR',
          rawQuery,
          errorCode: 'DATABASE_NOT_INITIALIZED',
          messageAr: 'قاعدة البيانات المحلية غير مهيأة بعد. يرجى تهيئة نص المصحف الشريف.',
          messageEn: 'Local database is not initialized. Please seed the Quran text dataset.'
        };
      }

      if (verses.length !== parsed.ayahs.length) {
        return {
          status: 'ERROR',
          rawQuery,
          errorCode: 'DATA_INTEGRITY_ERROR',
          messageAr: `لم يتم العثور على جميع الآيات المطلوبة في قاعدة البيانات المحلية (${verses.length} من أصل ${parsed.ayahs.length}).`,
          messageEn: `Incomplete verse retrieval from local storage (${verses.length} of ${parsed.ayahs.length} found).`,
          context: { requestedAyahs: parsed.ayahs, retrievedAyahs: verses.map((v) => v.verseNumber) }
        };
      }

      return {
        status: 'SUCCESS',
        rawQuery,
        surah: parsed.surah,
        verses,
        ranges: parsed.ranges,
        isWholeSurah: parsed.isWholeSurah,
        attribution: TANZIL_ATTRIBUTION
      };
    } catch (err) {
      return {
        status: 'ERROR',
        rawQuery,
        errorCode: 'REPOSITORY_QUERY_FAILED',
        messageAr: `فشل استرجاع الآيات من التخزين المحلي: ${(err as Error).message}`,
        messageEn: `Failed to retrieve verses from local storage: ${(err as Error).message}`
      };
    }
  }
}
