/**
 * Core Domain Models for Tadabbur
 *
 * Implements immutable representations of Quranic structures,
 * scholarly exegeses, package manifests, and query results.
 */

export interface SurahMetadata {
  id: number; // 1 - 114
  nameAr: string; // e.g., "الفاتحة"
  nameEn: string; // e.g., "Al-Faatiha"
  nameTranslation: string; // e.g., "The Opening"
  totalVerses: number; // e.g., 7
  revelationOrder: number;
  revelationType: 'Meccan' | 'Medinan';
  bismillahPrefixed: boolean; // false only for Surah 9 (At-Tawbah)
}

export interface AyahRecord {
  id: number; // 1 - 6236 global sequence
  surahId: number; // 1 - 114
  verseNumber: number; // 1 - N within Surah
  textUthmani: string; // Verbatim Tanzil Uthmani text (immutable)
  textClean: string; // Normalized diacritic-free text for search
  hasBismillahPrefix: boolean; // True for verse 1 of Surahs 2-114 (except 9)
  verseTextWithoutBismillah?: string; // Derived text without unnumbered Bismillah prefix
  juz?: number; // 1 - 30
  hizbQuarter?: number; // 1 - 240
  pageNumber?: number; // 1 - 604 Madinah Mushaf
}

export interface TafsirSourceMetadata {
  id: string; // e.g., "ibn-kathir", "al-qurtubi"
  nameAr: string; // Classical Arabic title (e.g., "تفسير القرآن العظيم")
  nameEn: string;
  authorAr: string; // e.g., "الإمام الحافظ ابن كثير"
  authorEn: string;
  authorDeathHijri: number; // e.g., 774
  digitalEditionInfo: string;
  licenseType: string;
  licenseUrl?: string;
  attributionStatement: string;
  isDefault: boolean;
  isInstalled: boolean;
}

export interface TafsirEntry {
  id: string; // Format: "{sourceId}:{surahId}:{fromAyah}_{toAyah}"
  sourceId: string;
  surahId: number;
  fromAyah: number;
  toAyah: number;
  textContent: string; // Verbatim scholarly exegesis text
  volumeNumber?: number;
  pageNumber?: number;
  pageStart?: number;
  pageEnd?: number;
  lineStart?: number;
  lineEnd?: number;
  isMultiAyah?: boolean;
  entryType?: 'standard' | 'multi_ayah' | 'cross_reference' | 'composite_surah' | 'muqaddimah_surah';
  referenceTargetId?: string;
  linkedSurahs?: number[];
  sharedPassageId?: string;
  verificationStatus?:
    | 'verified'
    | 'needs_review'
    | 'manually_verified_corrected'
    | 'source_verified'
    | 'structurally_checked'
    | 'quarantined';
  qualityTier?: 'SOURCE_VERIFIED' | 'STRUCTURALLY_CHECKED' | 'QUARANTINED';
  verificationStage?: number;
}

export interface DataPackageManifest {
  packageId: string;
  sourceId: string;
  version: string;
  downloadUrl: string;
  checksumSha256: string;
  sizeBytes: number;
  downloadSizeBytes: number;
  installedAt?: number;
  validationStatus: 'VERIFIED' | 'PENDING' | 'CORRUPT' | 'UNINSTALLED';
}

export interface UserFavorite {
  id: string; // "{surahId}:{verseNumber}"
  surahId: number;
  verseNumber: number;
  createdAt: number;
  notes?: string;
}
