/**
 * Automated Data Ingestion: Quran Text Importer
 *
 * Reads validated raw Tanzil text files and generates:
 * 1. src/data/canonical/quran-uthmani.json (Verbatim canonical Uthmani text)
 * 2. src/data/canonical/quran-search.json (Separate normalized search index)
 * 3. src/data/manifests/tanzil-manifest.json (Cryptographic provenance manifest)
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const RAW_DIR = path.resolve(process.cwd(), 'data/raw/tanzil');
const CANONICAL_DIR = path.resolve(process.cwd(), 'src/data/canonical');
const MANIFESTS_DIR = path.resolve(process.cwd(), 'src/data/manifests');

const UTHMANI_FILE = path.join(RAW_DIR, 'quran-uthmani.txt');
const SIMPLE_CLEAN_FILE = path.join(RAW_DIR, 'quran-simple-clean.txt');

export interface CanonicalVerseRecord {
  id: number; // 1 - 6236 global sequence
  surahId: number; // 1 - 114
  verseNumber: number; // 1 - N
  textUthmani: string; // Verbatim canonical text from Tanzil (immutable)
  textClean: string; // Derived diacritic-free text for search
  hasBismillahPrefix: boolean; // True for verse 1 of Surahs 2-114 (except 9)
  verseTextWithoutBismillah: string; // Clean derived text for UI components
}

export interface SearchVerseRecord {
  id: number;
  surahId: number;
  verseNumber: number;
  textClean: string; // Simple clean text without diacritics from Tanzil
}

export interface TanzilManifest {
  manifestVersion: string;
  sourceName: string;
  sourceUrl: string;
  sourceEdition: string;
  retrievalTimestamp: string;
  license: string;
  licenseUrl: string;
  copyrightNotice: string;
  termsOfUse: string[];
  totalSurahs: number;
  totalAyahs: number;
  files: {
    rawUthmani: { fileName: string; sha256: string; byteCount: number };
    rawSimpleClean: { fileName: string; sha256: string; byteCount: number };
    canonicalUthmani: { fileName: string; sha256: string; recordCount: number };
    canonicalSearch: { fileName: string; sha256: string; recordCount: number };
  };
  validationStatus: 'VERIFIED';
}

function parseTanzilVerses(filePath: string): Array<{ surahId: number; verseNumber: number; text: string }> {
  const content = fs.readFileSync(filePath, 'utf-8');
  const lines = content.split(/\r?\n/);
  const verses: Array<{ surahId: number; verseNumber: number; text: string }> = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    const parts = trimmed.split('|');
    if (parts.length >= 3) {
      verses.push({
        surahId: parseInt(parts[0], 10),
        verseNumber: parseInt(parts[1], 10),
        text: parts.slice(2).join('|').trim()
      });
    }
  }

  return verses;
}

export function importQuranData(): { canonicalCount: number; manifest: TanzilManifest } {
  console.log('=====================================================');
  console.log('TADABBUR — Tanzil Quran Ingestion & Canonical Export');
  console.log('=====================================================');

  const uthmaniVerses = parseTanzilVerses(UTHMANI_FILE);
  const simpleCleanVerses = parseTanzilVerses(SIMPLE_CLEAN_FILE);

  if (uthmaniVerses.length !== 6236 || simpleCleanVerses.length !== 6236) {
    throw new Error(
      `FATAL: Incomplete dataset. Uthmani count=${uthmaniVerses.length}, Simple Clean count=${simpleCleanVerses.length}`
    );
  }

  const canonicalRecords: CanonicalVerseRecord[] = [];
  const searchRecords: SearchVerseRecord[] = [];

  for (let index = 0; index < 6236; index++) {
    const globalId = index + 1;
    const u = uthmaniVerses[index];
    const s = simpleCleanVerses[index];

    if (u.surahId !== s.surahId || u.verseNumber !== s.verseNumber) {
      throw new Error(`FATAL: Dataset mismatch at index ${index}: (${u.surahId}:${u.verseNumber}) vs (${s.surahId}:${s.verseNumber})`);
    }

    // Basmala handling:
    // Surah 1 verse 1 is itself the Basmala.
    // In Surahs 2-114 (except 9), Tanzil prefixes Basmala onto verse 1.
    const isFirstVerse = u.verseNumber === 1;
    const hasBismillahPrefix = isFirstVerse && u.surahId !== 1 && u.surahId !== 9;

    let verseTextWithoutBismillah = u.text;
    if (hasBismillahPrefix) {
      // Tanzil prefixes "بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ " or "بِّسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ " (Surahs 95, 97)
      const bismillahMatch = u.text.match(/^بِ?ّ?سْمِ\s+ٱللَّهِ\s+ٱلرَّحْمَـٰنِ\s+ٱلرَّحِيمِ\s+/);
      if (bismillahMatch) {
        verseTextWithoutBismillah = u.text.substring(bismillahMatch[0].length).trim();
      }
    }

    canonicalRecords.push({
      id: globalId,
      surahId: u.surahId,
      verseNumber: u.verseNumber,
      textUthmani: u.text,
      textClean: s.text,
      hasBismillahPrefix,
      verseTextWithoutBismillah
    });

    searchRecords.push({
      id: globalId,
      surahId: s.surahId,
      verseNumber: s.verseNumber,
      textClean: s.text
    });
  }

  // Ensure directories exist
  if (!fs.existsSync(CANONICAL_DIR)) fs.mkdirSync(CANONICAL_DIR, { recursive: true });
  if (!fs.existsSync(MANIFESTS_DIR)) fs.mkdirSync(MANIFESTS_DIR, { recursive: true });

  const uthmaniJson = JSON.stringify(canonicalRecords, null, 2);
  const searchJson = JSON.stringify(searchRecords, null, 2);

  const uthmaniJsonPath = path.join(CANONICAL_DIR, 'quran-uthmani.json');
  const searchJsonPath = path.join(CANONICAL_DIR, 'quran-search.json');

  fs.writeFileSync(uthmaniJsonPath, uthmaniJson, 'utf-8');
  fs.writeFileSync(searchJsonPath, searchJson, 'utf-8');

  // Compute Hashes
  const rawUthmaniBytes = fs.readFileSync(UTHMANI_FILE);
  const rawSimpleCleanBytes = fs.readFileSync(SIMPLE_CLEAN_FILE);

  const rawUthmaniHash = crypto.createHash('sha256').update(rawUthmaniBytes).digest('hex');
  const rawSimpleCleanHash = crypto.createHash('sha256').update(rawSimpleCleanBytes).digest('hex');
  const canonicalUthmaniHash = crypto.createHash('sha256').update(uthmaniJson, 'utf-8').digest('hex');
  const canonicalSearchHash = crypto.createHash('sha256').update(searchJson, 'utf-8').digest('hex');

  const manifest: TanzilManifest = {
    manifestVersion: '1.0.0',
    sourceName: 'Tanzil Project',
    sourceUrl: 'https://tanzil.net/',
    sourceEdition: 'Tanzil Quran Text (Uthmani, Version 1.1)',
    retrievalTimestamp: new Date().toISOString(),
    license: 'Creative Commons Attribution 3.0',
    licenseUrl: 'https://tanzil.net/docs/Text_License',
    copyrightNotice: 'Tanzil Quran Text Copyright (C) 2007-2026 Tanzil Project',
    termsOfUse: [
      'Permission is granted to copy and distribute verbatim copies of this text, but CHANGING IT IS NOT ALLOWED.',
      'This Quran text can be used in any website or application, provided that its source (Tanzil Project) is clearly indicated, and a link is made to tanzil.net to enable users to keep track of changes.',
      'This copyright notice shall be included in all verbatim copies of the text, and shall be reproduced appropriately in all files derived from or containing substantial portion of this text.'
    ],
    totalSurahs: 114,
    totalAyahs: 6236,
    files: {
      rawUthmani: {
        fileName: 'quran-uthmani.txt',
        sha256: rawUthmaniHash,
        byteCount: rawUthmaniBytes.length
      },
      rawSimpleClean: {
        fileName: 'quran-simple-clean.txt',
        sha256: rawSimpleCleanHash,
        byteCount: rawSimpleCleanBytes.length
      },
      canonicalUthmani: {
        fileName: 'quran-uthmani.json',
        sha256: canonicalUthmaniHash,
        recordCount: canonicalRecords.length
      },
      canonicalSearch: {
        fileName: 'quran-search.json',
        sha256: canonicalSearchHash,
        recordCount: searchRecords.length
      }
    },
    validationStatus: 'VERIFIED'
  };

  const manifestPath = path.join(MANIFESTS_DIR, 'tanzil-manifest.json');
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

  console.log(`[Importer] Exported 6,236 canonical records to ${uthmaniJsonPath}`);
  console.log(`[Importer] Exported 6,236 search records to ${searchJsonPath}`);
  console.log(`[Importer] Generated cryptographic manifest at ${manifestPath}`);

  return { canonicalCount: canonicalRecords.length, manifest };
}

try {
  importQuranData();
} catch (err) {
  console.error('[Import Error]', err);
  process.exit(1);
}
