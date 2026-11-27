/**
 * Tafsir Package Manager for Tadabbur
 *
 * Coordinates downloading, cryptographic SHA-256 validation,
 * resumable batch installation, quota management, and uninstallation
 * of offline Tafsir packages.
 */

import { ITafsirRepository } from '../../domain/repositories';
import { TafsirEntry } from '../../domain/models';

export interface SurahPackageMeta {
  file: string;
  recordCount: number;
  sha256: string;
  sizeBytes: number;
}

export interface TafsirPackageManifest {
  packageId: string;
  sourceId: string;
  version: string;
  nameAr: string;
  nameEn: string;
  authorAr: string;
  authorEn: string;
  authorDeathHijri: number;
  edition: string;
  licenseType: string;
  totalSurahs: number;
  totalVerifiedRecords: number;
  excludedNeedsReviewRecords: number;
  totalSizeBytes: number;
  verifiedAyahsCovered?: number;
  totalCanonicalAyahs?: number;
  qualityTiers?: {
    sourceVerifiedRecords: number;
    structurallyCheckedRecords: number;
    quarantinedRecords: number;
    uniqueAyahsSourceVerified: number;
    uniqueAyahsStructurallyCheckedOnly: number;
    totalUniqueAyahsCovered: number;
  };
  surahPackages: Record<string, SurahPackageMeta>;
}

export interface SurahPackagePayload {
  sourceId: string;
  surahId: number;
  surahNameAr: string;
  totalVerses: number;
  recordCount: number;
  records: TafsirEntry[];
}

export interface InstallationProgress {
  completedSurahsCount: number;
  totalSurahsCount: number;
  installedRecordsCount: number;
  totalVerifiedRecords: number;
  currentSurahNameAr?: string;
  percent: number;
}

export type CustomPackageLoader = (relPath: string) => Promise<string>;

export async function computeSha256(text: string): Promise<string> {
  const enc = new TextEncoder();
  const data = enc.encode(text);
  const hashBuf = await crypto.subtle.digest('SHA-256', data);
  const hashArr = Array.from(new Uint8Array(hashBuf));
  return hashArr.map((b) => b.toString(16).padStart(2, '0')).join('');
}

export function resolveTafsirBaseUrl(sourceId: string): string {
  const rawBase =
    typeof import.meta !== 'undefined' &&
    (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL
      ? (import.meta as { env?: { BASE_URL?: string } }).env!.BASE_URL!
      : './';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  return `${normalizedBase}data/tafsir/${sourceId}`;
}

export class TafsirPackageManager {
  private readonly tafsirRepo: ITafsirRepository;
  private readonly baseUrl: string;
  private readonly customLoader?: CustomPackageLoader;
  private cachedManifest: TafsirPackageManifest | null = null;

  constructor(
    tafsirRepo: ITafsirRepository,
    baseUrl: string = resolveTafsirBaseUrl('ibn-kathir'),
    customLoader?: CustomPackageLoader
  ) {
    this.tafsirRepo = tafsirRepo;
    this.baseUrl = baseUrl.replace(/\/$/, '');
    this.customLoader = customLoader;
  }

  public getBaseUrl(): string {
    return this.baseUrl;
  }

  public getSourceId(): string {
    return this.cachedManifest?.sourceId || (this.baseUrl.includes('al-muyassar') ? 'al-muyassar' : 'ibn-kathir');
  }

  private async loadText(relPath: string): Promise<string> {
    if (this.customLoader) {
      return this.customLoader(relPath);
    }

    const url = `${this.baseUrl}/${relPath.replace(/^\//, '')}`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to load package resource from ${url} (HTTP ${response.status})`);
    }
    return response.text();
  }

  public async fetchManifest(): Promise<TafsirPackageManifest> {
    if (this.cachedManifest) {
      return this.cachedManifest;
    }

    const manifestText = await this.loadText('manifest.json');
    const manifest = JSON.parse(manifestText) as TafsirPackageManifest;
    this.cachedManifest = manifest;
    return manifest;
  }

  public async getInstallationStatus(): Promise<{
    isFullyInstalled: boolean;
    installedRecords: number;
    totalVerifiedRecords: number;
    completedSurahs: number[];
    remainingSurahs: number[];
  }> {
    const manifest = await this.fetchManifest();
    let installedRecords = 0;
    const completedSurahs: number[] = [];
    const remainingSurahs: number[] = [];

    for (let sId = 1; sId <= manifest.totalSurahs; sId++) {
      const expectedMeta = manifest.surahPackages[String(sId)];
      const expectedCount = expectedMeta ? expectedMeta.recordCount : 0;
      const actualCount = await this.tafsirRepo.getSurahRecordCount(manifest.sourceId, sId);

      if (expectedCount === 0 || actualCount >= expectedCount) {
        completedSurahs.push(sId);
        installedRecords += actualCount;
      } else {
        remainingSurahs.push(sId);
        installedRecords += actualCount;
      }
    }

    const isFullyInstalled = remainingSurahs.length === 0 && installedRecords >= manifest.totalVerifiedRecords;
    return {
      isFullyInstalled,
      installedRecords,
      totalVerifiedRecords: manifest.totalVerifiedRecords,
      completedSurahs,
      remainingSurahs
    };
  }

  public async installSurahPackage(
    surahId: number,
    manifest?: TafsirPackageManifest
  ): Promise<{ recordCount: number; surahNameAr: string }> {
    const m = manifest || (await this.fetchManifest());
    const pkgMeta = m.surahPackages[String(surahId)];
    if (!pkgMeta) {
      throw new Error(`Package metadata for Surah ${surahId} not found in manifest.`);
    }

    const pkgText = await this.loadText(pkgMeta.file);

    // Cryptographic integrity verification
    const computedSha = await computeSha256(pkgText);
    if (computedSha !== pkgMeta.sha256) {
      throw new Error(
        `CHECKSUM_MISMATCH: SHA-256 verification failed for Surah ${surahId}. Expected ${pkgMeta.sha256}, got ${computedSha}`
      );
    }

    const payload = JSON.parse(pkgText) as SurahPackagePayload;
    if (payload.records && payload.records.length > 0) {
      await this.tafsirRepo.saveTafsirEntries(payload.records);
    }

    return {
      recordCount: payload.recordCount,
      surahNameAr: payload.surahNameAr
    };
  }

  public async installAll(
    onProgress?: (progress: InstallationProgress) => void,
    signal?: AbortSignal
  ): Promise<void> {
    const manifest = await this.fetchManifest();
    const status = await this.getInstallationStatus();

    let completedSurahs = [...status.completedSurahs];
    let installedRecords = status.installedRecords;

    for (let sId = 1; sId <= manifest.totalSurahs; sId++) {
      if (signal && signal.aborted) {
        throw new Error('INSTALLATION_ABORTED: Tafsir package installation was interrupted by the user.');
      }

      // Check if already completed
      const expectedMeta = manifest.surahPackages[String(sId)];
      const expectedCount = expectedMeta ? expectedMeta.recordCount : 0;
      const actualCount = await this.tafsirRepo.getSurahRecordCount(manifest.sourceId, sId);

      if (expectedCount > 0 && actualCount < expectedCount) {
        const res = await this.installSurahPackage(sId, manifest);
        installedRecords += (res.recordCount - actualCount);
        if (!completedSurahs.includes(sId)) {
          completedSurahs.push(sId);
        }
      } else if (!completedSurahs.includes(sId)) {
        completedSurahs.push(sId);
      }

      if (onProgress) {
        onProgress({
          completedSurahsCount: completedSurahs.length,
          totalSurahsCount: manifest.totalSurahs,
          installedRecordsCount: installedRecords,
          totalVerifiedRecords: manifest.totalVerifiedRecords,
          currentSurahNameAr: manifest.surahPackages[String(sId)] ? `سورة ${sId}` : undefined,
          percent: Math.min(100, Math.round((completedSurahs.length / manifest.totalSurahs) * 100))
        });
      }
    }

    // Mark installed in database
    await this.tafsirRepo.setSourceInstalled(manifest.sourceId, true);
  }

  public async uninstall(): Promise<void> {
    const manifest = await this.fetchManifest();
    await this.tafsirRepo.deleteSourceEntries(manifest.sourceId);
    await this.tafsirRepo.setSourceInstalled(manifest.sourceId, false);
  }

  public async getStorageEstimate(): Promise<{ totalEntries: number; estimatedSizeMB: string }> {
    const manifest = await this.fetchManifest();
    const usage = await this.tafsirRepo.getStorageUsage(manifest.sourceId);
    const mb = (usage.estimatedBytes / (1024 * 1024)).toFixed(2);
    return {
      totalEntries: usage.totalEntries,
      estimatedSizeMB: `${mb} MB`
    };
  }
}
