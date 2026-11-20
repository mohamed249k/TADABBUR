/**
 * IndexedDB Schema & Store Names for Tadabbur
 *
 * Defines the database name, version, object store identifiers,
 * key paths, and index specifications for local persistence.
 */

export const TADABBUR_DB_NAME = 'tadabbur_database';
export const CURRENT_DB_VERSION = 2;

export const STORES = {
  SURAHS: 'surahs',
  AYAHS: 'ayahs',
  TAFSIR_SOURCES: 'tafsir_sources',
  TAFSIR_ENTRIES: 'tafsir_entries',
  DATA_PACKAGES: 'data_packages',
  USER_SETTINGS: 'user_settings',
  FAVORITES: 'favorites',
  SEARCH_HISTORY: 'search_history',
  CONVERSATIONS: 'conversations',
  DATABASE_METADATA: 'database_metadata'
} as const;

export const INDEXES = {
  AYAHS_SURAH_ID: 'by_surahId',
  AYAHS_VERSE_NUMBER: 'by_verseNumber',
  AYAHS_SURAH_VERSE: 'by_surah_verse',
  AYAHS_CLEAN_TEXT: 'by_clean_text',
  TAFSIR_SOURCE_SURAH: 'by_source_surah',
  TAFSIR_SOURCE_RANGE: 'by_source_range',
  PACKAGES_STATUS: 'by_status'
} as const;

export interface DatabaseMetadataRecord {
  key: string;
  value: unknown;
  updatedAt: number;
}
