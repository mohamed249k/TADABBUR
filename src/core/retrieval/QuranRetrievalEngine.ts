/**
 * Core Retrieval Engine for Tadabbur
 *
 * Connects the deterministic search parser to local IndexedDB repositories.
 * Coordinates input parsing, bounds validation, local verse retrieval, and
 * scholarly Tafsir resolution with zero external network dependencies.
 */

import { parseQuranQuery, ParseQueryResult } from '../search/parser';
import { FAMOUS_PASSAGES } from '../assistant/ConversationalEngine';
import { IQuranRepository, ITafsirRepository } from '../../domain/repositories';
import { SurahMetadata, AyahRecord, TafsirEntry, TafsirSourceMetadata } from '../../domain/models';
import { IBN_KATHIR_DEFAULT_METADATA, AL_MUYASSAR_DEFAULT_METADATA } from '../../infrastructure/repositories/TafsirRepository';

export function detectExplicitTafsirSource(query: string): 'al-muyassar' | 'ibn-kathir' | null {
  const norm = query.toLowerCase();
  if (/(?:تفسير\s+)?(?:ال)?ميسر|muyassar/i.test(norm)) {
    return 'al-muyassar';
  }
  if (/ابن\s*كثير|ابنكثير|ibn[- ]?kathir/i.test(norm)) {
    return 'ibn-kathir';
  }
  return null;
}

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
  isTafsirRequest?: boolean;
  tafsirInstalled?: boolean;
  tafsirEntries?: TafsirEntry[];
  tafsirSource?: TafsirSourceMetadata;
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
  private readonly tafsirRepo?: ITafsirRepository;

  constructor(quranRepo: IQuranRepository, tafsirRepo?: ITafsirRepository) {
    this.quranRepo = quranRepo;
    this.tafsirRepo = tafsirRepo;
  }

  public async resolveAndRetrieve(rawQuery: string, sourceIdOverride?: string): Promise<QuranRetrievalResult> {
    // 0. Stage 0: Resolve famous Quranic passage shortcuts if applicable
    let effectiveQuery = rawQuery.trim();
    for (const item of FAMOUS_PASSAGES) {
      if (item.patterns.some((p) => p.test(effectiveQuery))) {
        const isTafsir = /تفسير|معنى|شرح/i.test(effectiveQuery);
        effectiveQuery = isTafsir ? `تفسير ${item.resolvedQuery}` : item.resolvedQuery;
        break;
      }
    }

    // 1. Stage 1: Deterministic natural language parsing & entity extraction
    const parsed: ParseQueryResult = parseQuranQuery(effectiveQuery);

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

      // 4. Stage 4: Tafsir Exegesis Retrieval (if requested or available)
      const isTafsirRequest = /تفسير|معنى|شرح|tafsir|exegesis|meaning/i.test(rawQuery);
      let tafsirInstalled = false;
      let tafsirEntries: TafsirEntry[] | undefined = undefined;
      let tafsirSource: TafsirSourceMetadata | undefined = undefined;

      if (this.tafsirRepo) {
        const explicitSource = sourceIdOverride || detectExplicitTafsirSource(rawQuery);
        if (explicitSource) {
          const available = await this.tafsirRepo.getAvailableSources();
          const found = available.find((s) => s.id === explicitSource);
          tafsirSource = found || (explicitSource === 'al-muyassar'
            ? { ...AL_MUYASSAR_DEFAULT_METADATA }
            : { ...IBN_KATHIR_DEFAULT_METADATA });
        } else {
          tafsirSource = await this.tafsirRepo.getActiveSource();
        }

        tafsirInstalled = await this.tafsirRepo.isSourceInstalled(tafsirSource.id);
        tafsirSource.isInstalled = tafsirInstalled;

        if (tafsirInstalled) {
          const minAyah = Math.min(...parsed.ayahs);
          const maxAyah = Math.max(...parsed.ayahs);

          if (parsed.ayahs.length === 1) {
            const entry = await this.tafsirRepo.getTafsirEntry(tafsirSource.id, parsed.surah.id, parsed.ayahs[0]);
            if (entry) {
              tafsirEntries = [entry];
            } else {
              tafsirEntries = [];
            }
          } else {
            tafsirEntries = await this.tafsirRepo.getTafsirEntriesForRange(
              tafsirSource.id,
              parsed.surah.id,
              minAyah,
              maxAyah
            );
          }
        }
      }

      return {
        status: 'SUCCESS',
        rawQuery,
        surah: parsed.surah,
        verses,
        ranges: parsed.ranges,
        isWholeSurah: parsed.isWholeSurah,
        attribution: TANZIL_ATTRIBUTION,
        isTafsirRequest,
        tafsirInstalled,
        tafsirEntries,
        tafsirSource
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
