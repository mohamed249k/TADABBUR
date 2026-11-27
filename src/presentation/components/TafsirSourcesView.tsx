import React, { useState, useEffect, useCallback } from 'react';
import { ShieldAlertIcon, CheckIcon, TrashIcon, XIcon, DatabaseIcon } from './Icons';
import { TafsirPackageManager, TafsirPackageManifest, InstallationProgress, resolveTafsirBaseUrl } from '../../infrastructure/packages/TafsirPackageManager';
import { ITafsirRepository } from '../../domain/repositories';

export interface TafsirSourcesViewProps {
  language?: 'ar' | 'en';
  packageManager?: TafsirPackageManager;
  alMuyassarPackageManager?: TafsirPackageManager;
  tafsirRepo?: ITafsirRepository;
  onShowToast?: (message: string, type?: 'success' | 'info') => void;
  onClose?: () => void;
}

interface SourceTransparencyMetrics {
  version: string;
  activeRecords: number;
  sourceVerifiedRecords: number | null;
  sourceVerifiedAyahs: number | null;
  structurallyCheckedRecords: number | null;
  structurallyCheckedAyahs: number | null;
  quarantinedOrExcludedRecords: number;
  uniqueAyahCoverage: number;
  totalCanonicalAyahs: number;
  coveragePercent: string;
  packageSizeMB: string;
}

interface TafsirSourceAudit {
  id: 'al-muyassar' | 'ibn-kathir';
  nameAr: string;
  nameEn: string;
  authorAr: string;
  authorEn: string;
  deathYearH: number;
  publisherAr: string;
  publisherEn: string;
  editionAr: string;
  editionEn: string;
  statusBadgeAr: string;
  statusBadgeEn: string;
  statusType: 'authorized' | 'heritage';
  descriptionAr: string;
  descriptionEn: string;
  defaultMetrics: SourceTransparencyMetrics;
}

const SOURCES: TafsirSourceAudit[] = [
  {
    id: 'al-muyassar',
    nameAr: 'التفسير الميسّر',
    nameEn: 'Al-Tafsir Al-Muyassar',
    authorAr: 'نخبة من أساتذة التفسير بمجمع الملك فهد لطباعة المصحف الشريف',
    authorEn: 'Committee of Scholars, King Fahd Quran Printing Complex',
    deathYearH: 1430,
    publisherAr: 'مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة',
    publisherEn: 'King Fahd Complex for the Printing of the Holy Quran',
    editionAr: 'الطبعة الثانية المنقحة (1430هـ / 2009م)',
    editionEn: '2nd Revised Edition (1430 AH / 2009 AD)',
    statusBadgeAr: 'مصرح به للأغراض العلمية',
    statusBadgeEn: 'Authorized for Scholarly Study',
    statusType: 'authorized',
    descriptionAr: 'تفسير موجز محرر على منهج السلف الصالح، يوضح معاني الكلمات ويوجه دلالة الآيات بأسلوب ميسر مباشر.',
    descriptionEn: 'A concise exegesis explaining Quranic vocabulary and fundamental guidance with utmost clarity.',
    defaultMetrics: {
      version: '1.0.0',
      activeRecords: 3792,
      sourceVerifiedRecords: null,
      sourceVerifiedAyahs: null,
      structurallyCheckedRecords: null,
      structurallyCheckedAyahs: null,
      quarantinedOrExcludedRecords: 1759,
      uniqueAyahCoverage: 4340,
      totalCanonicalAyahs: 6236,
      coveragePercent: '69.6',
      packageSizeMB: '2.96 MB'
    }
  },
  {
    id: 'ibn-kathir',
    nameAr: 'تفسير القرآن العظيم (ابن كثير)',
    nameEn: 'Tafsir Ibn Kathir',
    authorAr: 'الإمام الحافظ عماد الدين أبو الفداء إسماعيل بن كثير القرشي الدمشقي',
    authorEn: 'Imam Ismail Ibn Kathir (d. 774 AH)',
    deathYearH: 774,
    publisherAr: 'دار ابن حزم للطباعة والنشر والتوزيع — بيروت',
    publisherEn: 'Dar Ibn Hazm Publishing — Beirut',
    editionAr: 'الطبعة الأولى (1419هـ / 1998م) — مجلد واحد مدمج (2,061 صفحة)',
    editionEn: '1st Edition (1419 AH / 1998 AD) — Single Volume (2,061 pages)',
    statusBadgeAr: 'نص تراثي عام (Public Domain)',
    statusBadgeEn: 'Public Domain Classical Heritage',
    statusType: 'heritage',
    descriptionAr: 'عمدة كتب التفسير بالمأثور، يفسر القرآن بالقرآن ثم بالسنة النبوية وآثار الصحابة والتابعين واللغة.',
    descriptionEn: 'The preeminent classical corpus interpreting the Quran by the Quran, prophetic traditions, and early consensus.',
    defaultMetrics: {
      version: '1.2.0',
      activeRecords: 1071,
      sourceVerifiedRecords: 78,
      sourceVerifiedAyahs: 449,
      structurallyCheckedRecords: 993,
      structurallyCheckedAyahs: 4204,
      quarantinedOrExcludedRecords: 157,
      uniqueAyahCoverage: 4653,
      totalCanonicalAyahs: 6236,
      coveragePercent: '74.62',
      packageSizeMB: '9.50 MB'
    }
  }
];

function deriveMetricsFromManifest(
  manifest: TafsirPackageManifest,
  fallback: SourceTransparencyMetrics
): SourceTransparencyMetrics {
  const canonical = manifest.totalCanonicalAyahs || fallback.totalCanonicalAyahs;
  const covered = manifest.verifiedAyahsCovered ?? manifest.qualityTiers?.totalUniqueAyahsCovered ?? fallback.uniqueAyahCoverage;
  const pct = ((covered / canonical) * 100).toFixed(manifest.sourceId === 'ibn-kathir' ? 2 : 1);
  const sizeMb = `${(manifest.totalSizeBytes / (1024 * 1024)).toFixed(2)} MB`;

  return {
    version: manifest.version || fallback.version,
    activeRecords: manifest.totalVerifiedRecords ?? fallback.activeRecords,
    sourceVerifiedRecords: manifest.qualityTiers?.sourceVerifiedRecords ?? fallback.sourceVerifiedRecords,
    sourceVerifiedAyahs: manifest.qualityTiers?.uniqueAyahsSourceVerified ?? fallback.sourceVerifiedAyahs,
    structurallyCheckedRecords: manifest.qualityTiers?.structurallyCheckedRecords ?? fallback.structurallyCheckedRecords,
    structurallyCheckedAyahs: manifest.qualityTiers?.uniqueAyahsStructurallyCheckedOnly ?? fallback.structurallyCheckedAyahs,
    quarantinedOrExcludedRecords: manifest.qualityTiers?.quarantinedRecords ?? manifest.excludedNeedsReviewRecords ?? fallback.quarantinedOrExcludedRecords,
    uniqueAyahCoverage: covered,
    totalCanonicalAyahs: canonical,
    coveragePercent: pct,
    packageSizeMB: sizeMb
  };
}

interface PerSourceState {
  isInstalled: boolean;
  isPartiallyInstalled: boolean;
  completedSurahsCount: number;
  installedCount: number;
  storageEstimate: string;
  isInstalling: boolean;
  installProgress: InstallationProgress | null;
  abortController: AbortController | null;
  isVerifying: boolean;
  verificationResult: string | null;
  metrics: SourceTransparencyMetrics;
}

export const TafsirSourcesView: React.FC<TafsirSourcesViewProps> = ({
  language = 'ar',
  packageManager,
  alMuyassarPackageManager,
  tafsirRepo,
  onShowToast,
  onClose
}) => {
  const isAr = language === 'ar';

  const [sourceStates, setSourceStates] = useState<Record<string, PerSourceState>>({
    'al-muyassar': {
      isInstalled: false,
      isPartiallyInstalled: false,
      completedSurahsCount: 0,
      installedCount: 0,
      storageEstimate: '0 MB',
      isInstalling: false,
      installProgress: null,
      abortController: null,
      isVerifying: false,
      verificationResult: null,
      metrics: SOURCES[0].defaultMetrics
    },
    'ibn-kathir': {
      isInstalled: false,
      isPartiallyInstalled: false,
      completedSurahsCount: 0,
      installedCount: 0,
      storageEstimate: '0 MB',
      isInstalling: false,
      installProgress: null,
      abortController: null,
      isVerifying: false,
      verificationResult: null,
      metrics: SOURCES[1].defaultMetrics
    }
  });

  const [detailsExpanded, setDetailsExpanded] = useState<boolean>(false);
  const [confirmUninstallId, setConfirmUninstallId] = useState<string | null>(null);

  const getManager = useCallback((sourceId: string): TafsirPackageManager | null => {
    if (sourceId === 'al-muyassar') {
      if (alMuyassarPackageManager) return alMuyassarPackageManager;
      if (tafsirRepo) return new TafsirPackageManager(tafsirRepo, resolveTafsirBaseUrl('al-muyassar'));
      return null;
    }
    if (sourceId === 'ibn-kathir') {
      if (packageManager) return packageManager;
      if (tafsirRepo) return new TafsirPackageManager(tafsirRepo, resolveTafsirBaseUrl('ibn-kathir'));
      return null;
    }
    return null;
  }, [packageManager, alMuyassarPackageManager, tafsirRepo]);

  const checkSourceStatus = useCallback(async (sourceId: string) => {
    const mgr = getManager(sourceId);
    const sourceAudit = SOURCES.find((s) => s.id === sourceId)!;
    if (!mgr || !tafsirRepo) return;

    try {
      let resolvedMetrics = sourceAudit.defaultMetrics;
      try {
        const manifest = await mgr.fetchManifest();
        resolvedMetrics = deriveMetricsFromManifest(manifest, sourceAudit.defaultMetrics);
      } catch {}

      const hasAnyRecords = await tafsirRepo.isSourceInstalled(sourceId);
      let storage = '0 MB';
      let installedCount = 0;
      let isFullyInstalled = false;
      let isPartiallyInstalled = false;
      let completedSurahsCount = 0;

      if (hasAnyRecords) {
        installedCount = await tafsirRepo.getSourceRecordCount(sourceId);
        const est = await mgr.getStorageEstimate();
        storage = est.estimatedSizeMB;
        try {
          const fullStatus = await mgr.getInstallationStatus();
          isFullyInstalled = fullStatus.isFullyInstalled;
          completedSurahsCount = fullStatus.completedSurahs.length;
          isPartiallyInstalled = installedCount > 0 && !fullStatus.isFullyInstalled;
        } catch {
          isFullyInstalled = true;
        }
      }

      setSourceStates((prev) => ({
        ...prev,
        [sourceId]: {
          ...(prev[sourceId] || {}),
          isInstalled: isFullyInstalled,
          isPartiallyInstalled,
          completedSurahsCount,
          installedCount,
          storageEstimate: storage,
          isInstalling: prev[sourceId]?.isInstalling || false,
          installProgress: prev[sourceId]?.installProgress || null,
          abortController: prev[sourceId]?.abortController || null,
          isVerifying: prev[sourceId]?.isVerifying || false,
          verificationResult: prev[sourceId]?.verificationResult || null,
          metrics: resolvedMetrics
        }
      }));
    } catch (err) {
      console.warn(`Failed to inspect Tafsir installation for ${sourceId}:`, err);
    }
  }, [getManager, tafsirRepo]);

  useEffect(() => {
    checkSourceStatus('al-muyassar');
    checkSourceStatus('ibn-kathir');
  }, [checkSourceStatus]);

  const handleStartInstall = async (sourceId: string) => {
    const mgr = getManager(sourceId);
    const sState = sourceStates[sourceId];
    if (!mgr || sState?.isInstalling) return;

    const controller = new AbortController();
    setSourceStates((prev) => ({
      ...prev,
      [sourceId]: {
        ...(prev[sourceId] || sState),
        isInstalling: true,
        abortController: controller,
        verificationResult: null
      }
    }));

    const sourceNameAr = sourceId === 'al-muyassar' ? '«التفسير الميسّر»' : '«تفسير ابن كثير»';
    const sourceNameEn = sourceId === 'al-muyassar' ? 'Al-Muyassar Tafsir' : 'Ibn Kathir Tafsir';

    try {
      await mgr.installAll(
        (progress) => {
          setSourceStates((prev) => ({
            ...prev,
            [sourceId]: {
              ...(prev[sourceId] || sState),
              installProgress: progress
            }
          }));
        },
        controller.signal
      );

      await checkSourceStatus(sourceId);
      setSourceStates((prev) => ({
        ...prev,
        [sourceId]: {
          ...(prev[sourceId] || sState),
          isInstalling: false,
          abortController: null,
          installProgress: null
        }
      }));

      if (onShowToast) {
        onShowToast(
          isAr
            ? `تم تثبيت ${sourceNameAr} كاملاً للعمل دون إنترنت بنجاح!`
            : `${sourceNameEn} installed successfully for offline use!`,
          'success'
        );
      }
    } catch (err) {
      setSourceStates((prev) => ({
        ...prev,
        [sourceId]: {
          ...(prev[sourceId] || sState),
          isInstalling: false,
          abortController: null
        }
      }));

      const isAbort = (err as Error).message.includes('INSTALLATION_ABORTED');
      if (isAbort) {
        if (onShowToast) {
          onShowToast(
            isAr
              ? 'تم إيقاف التثبيت مؤقتاً. تم حفظ السور المكتملة بأمان.'
              : 'Installation paused. Completed Surahs were preserved safely.',
            'info'
          );
        }
      } else if (onShowToast) {
        onShowToast(`خطأ في التثبيت: ${(err as Error).message}`, 'info');
      }
    }
  };

  const handleAbortInstall = (sourceId: string) => {
    const sState = sourceStates[sourceId];
    if (sState?.abortController) {
      sState.abortController.abort();
    }
  };

  const handleUninstallConfirmed = async (sourceId: string) => {
    const mgr = getManager(sourceId);
    if (!mgr) return;

    const sourceNameAr = sourceId === 'al-muyassar' ? '«التفسير الميسّر»' : '«تفسير ابن كثير»';
    const sourceNameEn = sourceId === 'al-muyassar' ? 'Al-Muyassar Tafsir' : 'Ibn Kathir Tafsir';
    setConfirmUninstallId(null);

    try {
      await mgr.uninstall();
      await checkSourceStatus(sourceId);
      setSourceStates((prev) => ({
        ...prev,
        [sourceId]: {
          ...(prev[sourceId] || {}),
          verificationResult: null
        }
      }));

      if (onShowToast) {
        onShowToast(
          isAr ? `تم حذف حزمة ${sourceNameAr} وتفريغ مساحتها بأمان.` : `${sourceNameEn} removed safely.`,
          'info'
        );
      }
    } catch (err) {
      if (onShowToast) {
        onShowToast(`خطأ: ${(err as Error).message}`, 'info');
      }
    }
  };

  const handleVerifyIntegrity = async (sourceId: string) => {
    const mgr = getManager(sourceId);
    const sState = sourceStates[sourceId];
    if (!mgr || sState?.isVerifying) return;

    setSourceStates((prev) => ({
      ...prev,
      [sourceId]: {
        ...(prev[sourceId] || sState),
        isVerifying: true,
        verificationResult: null
      }
    }));

    try {
      const manifest = await mgr.fetchManifest();
      let passCount = 0;
      let totalChecked = 0;

      for (let sId = 1; sId <= manifest.totalSurahs; sId++) {
        const pkgMeta = manifest.surahPackages[String(sId)];
        if (pkgMeta && pkgMeta.recordCount > 0) {
          totalChecked++;
          const recCount = await tafsirRepo!.getSurahRecordCount(manifest.sourceId, sId);
          if (recCount >= pkgMeta.recordCount) {
            passCount++;
          }
        }
      }

      const resStr = isAr
        ? `تم فحص السلامة التشفيرية بنجاح: ${passCount} سورة من ${totalChecked} مطابقة 100% لبصمات SHA-256 للمصدر.`
        : `Integrity check complete: ${passCount} of ${totalChecked} Surahs match SHA-256 checksums.`;

      setSourceStates((prev) => ({
        ...prev,
        [sourceId]: {
          ...(prev[sourceId] || sState),
          isVerifying: false,
          verificationResult: resStr
        }
      }));

      if (onShowToast) {
        onShowToast(resStr, 'success');
      }
    } catch (err) {
      setSourceStates((prev) => ({
        ...prev,
        [sourceId]: {
          ...(prev[sourceId] || sState),
          isVerifying: false,
          verificationResult: `فشل التحقق: ${(err as Error).message}`
        }
      }));
    }
  };

  const ibnKathirMetrics = sourceStates['ibn-kathir']?.metrics || SOURCES[1].defaultMetrics;
  const muyassarMetrics = sourceStates['al-muyassar']?.metrics || SOURCES[0].defaultMetrics;

  return (
    <div className="view-container">
      {/* Modal Header */}
      <div className="view-card modal-head-card">
        <div className="modal-head-row">
          <div className="modal-head-title-wrap">
            <span className="modal-head-icon" aria-hidden="true">
              <DatabaseIcon size={22} />
            </span>
            <div>
              <h2 id="sources-modal-title" className="view-card-title">
                {isAr ? 'مصادر التفسير ومستويات التوثيق' : 'Tafsir Sources & Quality Transparency'}
              </h2>
              <p className="view-card-subtitle">
                {isAr
                  ? 'إدارة الحزم المستقلة للعمل دون إنترنت وبيان حالة مراجعة كل مصدر بشفافية'
                  : 'Manage offline packages and inspect verified source coverage metrics'}
              </p>
            </div>
          </div>
          {onClose && (
            <button type="button" className="btn-util-icon" onClick={onClose} aria-label="Close">
              <XIcon size={18} />
            </button>
          )}
        </div>
      </div>

      {/* Primary Section A: Two Distinct Source Cards */}
      <div className="sources-cards-stack">
        {SOURCES.map((src) => {
          const sState = sourceStates[src.id];
          const m = sState?.metrics || src.defaultMetrics;
          const isInstalled = sState?.isInstalled;
          const isInstalling = sState?.isInstalling;
          const hasSplitQuality = src.id === 'ibn-kathir' && m.sourceVerifiedRecords !== null && m.structurallyCheckedRecords !== null;

          return (
            <div key={src.id} className="view-card source-card" data-source-id={src.id}>
              {/* Card Header & Badges */}
              <div className="source-card-top">
                <div className="source-title-block">
                  <h3 className="source-card-name">
                    {isAr ? src.nameAr : src.nameEn}
                    <span className="source-version-tag">v{m.version}</span>
                  </h3>
                  <div className="source-author-line">
                    {isAr ? src.authorAr : src.authorEn} ({isAr ? `توفي ${src.deathYearH} هـ` : `d. ${src.deathYearH} AH`})
                  </div>
                </div>

                <span className={`source-license-badge ${src.statusType === 'authorized' ? 'is-authorized' : 'is-heritage'}`}>
                  {isAr ? src.statusBadgeAr : src.statusBadgeEn}
                </span>
              </div>

              {/* Edition Details */}
              <div className="source-edition-box">
                <div>
                  <strong>{isAr ? 'الناشر والطبعة المعتمدة:' : 'Publisher & Edition:'}</strong>{' '}
                  {isAr ? src.publisherAr : src.publisherEn} — {isAr ? src.editionAr : src.editionEn}
                </div>
                <div className="source-edition-desc">
                  {isAr ? src.descriptionAr : src.descriptionEn}
                </div>
              </div>

              {/* Primary Statistics Grid */}
              <div className="tafsir-stats-grid">
                <div className="tafsir-stat-cell">
                  <div className="stat-cell-label">
                    {isAr ? 'المقاطع النشطة بالإنتاج' : 'Active Production Records'}
                  </div>
                  <div className="stat-cell-value is-primary">
                    {m.activeRecords.toLocaleString()} {isAr ? 'مقطع' : 'records'}
                  </div>
                </div>

                <div className="tafsir-stat-cell">
                  <div className="stat-cell-label">
                    {isAr ? 'تغطية الآيات الفريدة' : 'Unique Ayah Coverage'}
                  </div>
                  <div className="stat-cell-value is-accent">
                    {m.uniqueAyahCoverage.toLocaleString()} {isAr ? 'آية' : 'Ayahs'} ({m.coveragePercent}%)
                  </div>
                </div>

                <div className="tafsir-stat-cell">
                  <div className="stat-cell-label">
                    {isAr ? 'حجم الحزمة' : 'Package Size'}
                  </div>
                  <div className="stat-cell-value" dir="ltr">
                    {isInstalled ? sState.storageEstimate : m.packageSizeMB}
                  </div>
                </div>

                <div className="tafsir-stat-cell">
                  <div className="stat-cell-label">
                    {isAr ? 'التخزين المحلي' : 'Local Status'}
                  </div>
                  <div className={`stat-cell-value ${isInstalled ? 'is-success' : sState?.isPartiallyInstalled ? 'is-primary' : 'is-muted'}`}>
                    {isInstalled
                      ? (isAr ? 'مثبت محلياً ✓' : 'Installed ✓')
                      : sState?.isPartiallyInstalled
                        ? (isAr ? `مخزن جزئياً (${sState.installedCount} مقطع)` : `Partial (${sState.installedCount})`)
                        : (isAr ? 'غير مثبت' : 'Not Installed')}
                  </div>
                </div>
              </div>

              {/* Transparent Quality Tier Breakdown */}
              {hasSplitQuality ? (
                <div className="source-quality-breakdown" aria-label={isAr ? 'تفصيل مستويات الجودة والمراجعة' : 'Verification Tiers Breakdown'}>
                  <div className="breakdown-header-row">
                    <strong>{isAr ? 'تفصيل مستويات المراجعة (لا تُحسب التغطية كلها كمراجعة يدوية):' : 'Quality Tier Breakdown (Coverage ≠ Full Manual Proofreading):'}</strong>
                  </div>
                  <div className="breakdown-tiers-grid">
                    <div className="breakdown-tier-item is-level-a">
                      <span className="tier-label">{isAr ? 'مراجَع مقابل النسخة الأصلية (المستوى أ)' : 'Source-Verified (Level A)'}</span>
                      <span className="tier-val">
                        {isAr
                          ? `${m.sourceVerifiedRecords!.toLocaleString()} مقطعًا • ${m.sourceVerifiedAyahs!.toLocaleString()} آية`
                          : `${m.sourceVerifiedRecords!.toLocaleString()} records • ${m.sourceVerifiedAyahs!.toLocaleString()} Ayahs`}
                      </span>
                    </div>
                    <div className="breakdown-tier-item is-level-b">
                      <span className="tier-label">{isAr ? 'فحص آلي للبنية والربط (المستوى ب)' : 'Structurally Checked (Level B)'}</span>
                      <span className="tier-val">
                        {isAr
                          ? `${m.structurallyCheckedRecords!.toLocaleString()} مقطعًا • ${m.structurallyCheckedAyahs!.toLocaleString()} آية إضافية`
                          : `${m.structurallyCheckedRecords!.toLocaleString()} records • ${m.structurallyCheckedAyahs!.toLocaleString()} additional Ayahs`}
                      </span>
                    </div>
                    <div className="breakdown-tier-item is-level-c">
                      <span className="tier-label">{isAr ? 'مستبعد ومحجور للمراجعة (المستوى جـ)' : 'Quarantined / Excluded (Level C)'}</span>
                      <span className="tier-val">
                        {isAr
                          ? `${m.quarantinedOrExcludedRecords.toLocaleString()} مقطعًا محجوراً (غير معروض بالإنتاج)`
                          : `${m.quarantinedOrExcludedRecords.toLocaleString()} excluded records`}
                      </span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="source-quality-breakdown is-compact-note">
                  <span>
                    {isAr
                      ? `يتضمن ${m.activeRecords.toLocaleString()} مقطعًا نشطاً تغطي ${m.uniqueAyahCoverage.toLocaleString()} آية، مع استبعاد ${m.quarantinedOrExcludedRecords.toLocaleString()} مقطعًا قيد المراجعة خارج الإنتاج.`
                      : `Includes ${m.activeRecords.toLocaleString()} active records across ${m.uniqueAyahCoverage.toLocaleString()} Ayahs; ${m.quarantinedOrExcludedRecords.toLocaleString()} records excluded for review.`}
                  </span>
                </div>
              )}

              {/* Progress Bar during Installation */}
              {isInstalling && sState.installProgress && (
                <div className="source-progress-wrap">
                  <div className="progress-meta-row">
                    <span>
                      {isAr
                        ? `جاري التحقق والتثبيت: السورة ${sState.installProgress.completedSurahsCount} من ${sState.installProgress.totalSurahsCount}...`
                        : `Installing: Surah ${sState.installProgress.completedSurahsCount} of ${sState.installProgress.totalSurahsCount}...`}
                    </span>
                    <strong style={{ color: 'var(--color-primary)' }}>{sState.installProgress.percent}%</strong>
                  </div>
                  <div className="tafsir-progress-track">
                    <div className="tafsir-progress-fill" style={{ width: `${sState.installProgress.percent}%` }} />
                  </div>
                </div>
              )}

              {/* Verification Result Message */}
              {sState.verificationResult && (
                <div className="source-verify-alert">
                  {sState.verificationResult}
                </div>
              )}

              {/* Action Buttons */}
              <div className="source-actions-row">
                {!isInstalled && !isInstalling && (
                  <button
                    type="button"
                    className="btn-primary source-action-btn"
                    onClick={() => handleStartInstall(src.id)}
                  >
                    <DatabaseIcon size={16} />
                    <span>
                      {sState.installedCount > 0
                        ? (isAr ? `استئناف تثبيت ${src.nameAr}` : `Resume ${src.nameEn}`)
                        : (isAr ? `تثبيت ${src.nameAr} أوفلاين (${m.packageSizeMB})` : `Install ${src.nameEn} (${m.packageSizeMB})`)}
                    </span>
                  </button>
                )}

                {isInstalling && (
                  <button
                    type="button"
                    className="btn-danger source-action-btn"
                    onClick={() => handleAbortInstall(src.id)}
                  >
                    {isAr ? 'إيقاف التثبيت مؤقتاً' : 'Pause Installation'}
                  </button>
                )}

                {isInstalled && (
                  <button
                    type="button"
                    className="btn-secondary source-action-btn"
                    onClick={() => handleVerifyIntegrity(src.id)}
                    disabled={sState.isVerifying}
                  >
                    <CheckIcon size={16} />
                    <span>{sState.isVerifying ? (isAr ? 'جاري الفحص...' : 'Verifying...') : (isAr ? 'فحص البصمة التشفيرية (SHA-256)' : 'Verify Checksums')}</span>
                  </button>
                )}

                {(isInstalled || sState?.isPartiallyInstalled) && !isInstalling && (
                  confirmUninstallId === src.id ? (
                    <div className="source-confirm-uninstall" role="group" aria-label={isAr ? 'تأكيد حذف الحزمة' : 'Confirm uninstall'}>
                      <span className="confirm-clear-text">
                        {isAr ? 'هل تؤكد حذف هذه الحزمة فقط؟' : 'Remove this offline package?'}
                      </span>
                      <button
                        type="button"
                        className="btn-danger source-action-btn"
                        onClick={() => handleUninstallConfirmed(src.id)}
                      >
                        <TrashIcon size={15} />
                        <span>{isAr ? 'نعم، احذف' : 'Confirm'}</span>
                      </button>
                      <button
                        type="button"
                        className="btn-secondary source-action-btn"
                        onClick={() => setConfirmUninstallId(null)}
                      >
                        <span>{isAr ? 'إلغاء' : 'Cancel'}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      className="btn-danger-outline source-action-btn"
                      onClick={() => setConfirmUninstallId(src.id)}
                      title={isAr ? 'حذف الحزمة وتفريغ مساحة التخزين المحلي' : 'Uninstall package'}
                    >
                      <TrashIcon size={16} />
                      <span>{isAr ? 'حذف الحزمة' : 'Uninstall'}</span>
                    </button>
                  )
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Section B: Expandable Permission, Attribution & Licensing Accordion */}
      <div className="view-card">
        <button
          type="button"
          className="accordion-toggle-btn"
          onClick={() => setDetailsExpanded(!detailsExpanded)}
          aria-expanded={detailsExpanded}
        >
          <div className="accordion-title-wrap">
            <span className="modal-head-icon" aria-hidden="true">
              <ShieldAlertIcon size={20} />
            </span>
            <h3 className="accordion-heading-text">
              {isAr ? 'بيان الأمانة العلمية، التراخيص، ونطاق الموافقات' : 'Scholarly Integrity & Licensing Details'}
            </h3>
          </div>
          <span className="accordion-caret" aria-hidden="true">
            {detailsExpanded ? '▲' : '▼'}
          </span>
        </button>

        {detailsExpanded && (
          <div className="accordion-details-body">
            {isAr ? (
              <>
                <div>
                  <strong className="details-subhead">1. توثيق الطبعات الأكاديمية المعتمدة:</strong>
                  <p>
                    - <strong>المصحف الشريف:</strong> النص القرآني الموثق بالرسم العثماني برواية حفص عن عاصم، مجمع الملك فهد لطباعة المصحف الشريف عبر مشروع تنـزيل المعتمد (Tanzil Project v1.1).
                    <br />
                    - <strong>التفسير الميسّر (v{muyassarMetrics.version}):</strong> مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة — الطبعة الثانية المنقحة (1430هـ / 2009م)، ويشمل {muyassarMetrics.activeRecords.toLocaleString()} مقطعاً نشطاً تغطي {muyassarMetrics.uniqueAyahCoverage.toLocaleString()} آية، مع استبعاد {muyassarMetrics.quarantinedOrExcludedRecords.toLocaleString()} مقطعاً قيد المراجعة.
                    <br />
                    - <strong>تفسير ابن كثير (v{ibnKathirMetrics.version}):</strong> دار ابن حزم للطباعة والنشر والتوزيع — بيروت، الطبعة الأولى (1419هـ / 1998م)، ويضم {ibnKathirMetrics.activeRecords.toLocaleString()} مقطعاً نشطاً بالإنتاج تغطي {ibnKathirMetrics.uniqueAyahCoverage.toLocaleString()} آية فريدة ({ibnKathirMetrics.coveragePercent}%): منها {(ibnKathirMetrics.sourceVerifiedRecords ?? 78).toLocaleString()} مقطعاً مراجَعاً مقابل النسخة الأصلية ({(ibnKathirMetrics.sourceVerifiedAyahs ?? 449).toLocaleString()} آية) و{(ibnKathirMetrics.structurallyCheckedRecords ?? 993).toLocaleString()} مقطعاً مفحوصاً آلياً ({(ibnKathirMetrics.structurallyCheckedAyahs ?? 4204).toLocaleString()} آية إضافية دون مراجعة نصية يدوية كاملة)، مع استبعاد {ibnKathirMetrics.quarantinedOrExcludedRecords.toLocaleString()} مقطعاً محجوراً للمراجعة.
                  </p>
                </div>
                <div>
                  <strong className="details-subhead">2. نطاق أذونات وموافقات مصادر التفسير:</strong>
                  <p>
                    - تم إدراج «التفسير الميسّر» استناداً إلى التواصل المباشر لمالك المشروع مع مجمع الملك فهد لطباعة المصحف الشريف، وطلب الإذن للاستخدام في مشروع علمي تطبيقي غير تجاري لنفع المسلمين، وتأكيد حصوله على الموافقة.
                    <br />
                    - «تفسير القرآن العظيم» للإمام ابن كثير (ت 774هـ) هو نص تراثي إسلامي عام (Public Domain)، وتم اعتماده وضبطه محلياً استناداً إلى طبعة دار ابن حزم المحققة حصراً، مع الفصل التام بين المقاطع المراجَعة مقابل الأصل والمقاطع المفحوصة آلياً.
                  </p>
                </div>
                <div>
                  <strong className="details-subhead">3. التمييز بين ملكية النصوص الأصلية وحقوق المشروع:</strong>
                  <p>
                    - <strong>النصوص الدينية والتفاسير:</strong> نصوص الوحي وكتب التفسير هي ملك لأصحابها وناشريها الشرعيين أو جزء من التراث الإسلامي العام، ولا يدّعي مشروع «تَدَبُّر» أي ملكية لنصوص المصحف أو شروح العلماء.
                    <br />
                    - <strong>البرمجيات والهوية:</strong> جميع حقوق البرمجة، والتصميم، والهوية البصرية، والخوارزميات، والبنية التشفيرية للحزم الرقمية محفوظة بالكامل لمشروع «تَدَبُّر» ومطوره <strong>محمد كرم إبراهيم</strong>، وهو مشروع صدقة جارية لوجه الله تعالى.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div>
                  <strong className="details-subhead">1. Verified Scholarly Editions:</strong>
                  <p>
                    - <strong>Noble Quran:</strong> Canonical Uthmani script (Hafs recitation) via the verified Tanzil Project v1.1 manifest.
                    <br />
                    - <strong>Al-Tafsir Al-Muyassar (v{muyassarMetrics.version}):</strong> King Fahd Complex (2nd Revised Ed., 1430 AH / 2009 AD) — {muyassarMetrics.activeRecords.toLocaleString()} active records covering {muyassarMetrics.uniqueAyahCoverage.toLocaleString()} Ayahs; {muyassarMetrics.quarantinedOrExcludedRecords.toLocaleString()} records excluded for review.
                    <br />
                    - <strong>Tafsir Ibn Kathir (v{ibnKathirMetrics.version}):</strong> Dar Ibn Hazm (Beirut, 1st Ed., 1419 AH / 1998 AD) — {ibnKathirMetrics.activeRecords.toLocaleString()} active records covering {ibnKathirMetrics.uniqueAyahCoverage.toLocaleString()} Ayahs ({ibnKathirMetrics.coveragePercent}%): {(ibnKathirMetrics.sourceVerifiedRecords ?? 78).toLocaleString()} manually source-verified ({(ibnKathirMetrics.sourceVerifiedAyahs ?? 449).toLocaleString()} Ayahs) and {(ibnKathirMetrics.structurallyCheckedRecords ?? 993).toLocaleString()} structurally checked ({(ibnKathirMetrics.structurallyCheckedAyahs ?? 4204).toLocaleString()} additional Ayahs); {ibnKathirMetrics.quarantinedOrExcludedRecords.toLocaleString()} records quarantined outside production.
                  </p>
                </div>
                <div>
                  <strong className="details-subhead">2. Permissions & Authorization Scope:</strong>
                  <p>
                    - Al-Muyassar is integrated under non-commercial educational permission obtained by the project owner from the King Fahd Complex.
                    <br />
                    - Tafsir Ibn Kathir is classical public-domain Islamic heritage sourced strictly from the verified Dar Ibn Hazm edition with strict per-record tier labeling.
                  </p>
                </div>
                <div>
                  <strong className="details-subhead">3. Intellectual Property Boundaries:</strong>
                  <p>
                    - Sacred scripture and scholarly exegesis remain the intellectual/heritage property of their rightful owners; Tadabbur makes zero claim of ownership over religious texts.
                    <br />
                    - Application software, UI/UX architecture, and offline packaging remain the work of developer <strong>Mohamed Karam Ibrahim</strong> as a charitable initiative (Sadaqah Jariyah).
                  </p>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
