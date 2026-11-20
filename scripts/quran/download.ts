/**
 * Automated Data Ingestion: Download Script for Tanzil Quran Text
 *
 * Downloads the official, verified Tanzil Quran Text (Version 1.1)
 * directly from Tanzil Project (https://tanzil.net/pub/download/).
 *
 * Sourced files:
 * 1. Uthmani Text with Verse Numbers: quran-uthmani.txt
 * 2. Simple Clean Text with Verse Numbers: quran-simple-clean.txt
 */

import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const RAW_DIR = path.resolve(process.cwd(), 'data/raw/tanzil');

const TANZIL_UTHMANI_URL =
  'https://tanzil.net/pub/download/index.php?quranType=uthmani&outType=txt-2&marks=true&sajdah=true&tatweel=true&agree=true';

const TANZIL_SIMPLE_CLEAN_URL =
  'https://tanzil.net/pub/download/index.php?quranType=simple-clean&outType=txt-2&agree=true';

async function fetchAndSave(url: string, destFileName: string): Promise<{ filePath: string; sha256: string; byteCount: number }> {
  console.log(`[Tanzil Downloader] Fetching: ${url}`);
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'Tadabbur-DataIngestion/1.0 (+https://github.com/tadabbur)',
      'Accept': 'text/plain, */*'
    }
  });

  if (!response.ok) {
    throw new Error(`Failed to download from ${url}: HTTP ${response.status} ${response.statusText}`);
  }

  const text = await response.text();
  if (!text || text.length < 100000) {
    throw new Error(`Downloaded content is unexpectedly short (${text.length} chars). Download may have failed or returned error page.`);
  }

  if (!fs.existsSync(RAW_DIR)) {
    fs.mkdirSync(RAW_DIR, { recursive: true });
  }

  const filePath = path.join(RAW_DIR, destFileName);
  fs.writeFileSync(filePath, text, 'utf-8');

  const sha256 = crypto.createHash('sha256').update(text, 'utf-8').digest('hex');
  const byteCount = Buffer.byteLength(text, 'utf-8');

  console.log(`[Tanzil Downloader] Saved: ${destFileName} (${byteCount} bytes, SHA-256: ${sha256})`);
  return { filePath, sha256, byteCount };
}

async function main() {
  console.log('=====================================================');
  console.log('TADABBUR — Tanzil Quran Text Official Download Script');
  console.log('=====================================================');

  try {
    const uthmani = await fetchAndSave(TANZIL_UTHMANI_URL, 'quran-uthmani.txt');
    const simpleClean = await fetchAndSave(TANZIL_SIMPLE_CLEAN_URL, 'quran-simple-clean.txt');

    const downloadReceipt = {
      project: 'Tadabbur (تَدَبُّر)',
      source: 'Tanzil Project (tanzil.net)',
      retrievalTimestamp: new Date().toISOString(),
      license: 'Creative Commons Attribution 3.0 (with verbatim copying clause)',
      licenseUrl: 'https://tanzil.net/docs/Text_License',
      files: {
        uthmani: {
          fileName: 'quran-uthmani.txt',
          url: TANZIL_UTHMANI_URL,
          byteCount: uthmani.byteCount,
          sha256: uthmani.sha256
        },
        simpleClean: {
          fileName: 'quran-simple-clean.txt',
          url: TANZIL_SIMPLE_CLEAN_URL,
          byteCount: simpleClean.byteCount,
          sha256: simpleClean.sha256
        }
      }
    };

    fs.writeFileSync(path.join(RAW_DIR, 'download-receipt.json'), JSON.stringify(downloadReceipt, null, 2), 'utf-8');
    console.log('[Tanzil Downloader] Download complete and verified.');
  } catch (err) {
    console.error('[Tanzil Downloader] Error during download:', err);
    process.exit(1);
  }
}

main();
