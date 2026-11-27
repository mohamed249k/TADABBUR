import React, { useState, useEffect, useCallback, useRef } from 'react';
import { SURAHS_METADATA } from '../../core/quran/surahs';
import { SurahMetadata, AyahRecord, TafsirEntry } from '../../domain/models';
import { isQuarantinedEntry, resolveTafsirQualityInfo } from '../../domain/tafsirQuality';
import { IQuranRepository, ITafsirRepository } from '../../domain/repositories';
import { TafsirPackageManager, InstallationProgress, resolveTafsirBaseUrl } from '../../infrastructure/packages/TafsirPackageManager';
import { TafsirQualityBadge } from './TafsirQualityBadge';
import {
  BookmarkIcon,
  BookmarkSolidIcon,
  CopyIcon,
  CheckIcon,
  MessageSquareIcon,
  ChevronRightIcon,
  ChevronLeftIcon,
  DatabaseIcon,
  InfoIcon
} from './Icons';

export interface TafsirStudyViewProps {
  repository: IQuranRepository;
  tafsirRepo: ITafsirRepository;
  packageManager?: TafsirPackageManager;
  alMuyassarPackageManager?: TafsirPackageManager;
  initialSurahId?: number;
  initialAyahNumber?: number;
  isFavoritedMap: Record<string, boolean>;
  onToggleFavorite: (verse: AyahRecord, surah: SurahMetadata) => void;
  onCopyText: (text: string) => void;
  onOpenInChat: (query: string) => void;
  onNavigateToSources: () => void;
  language?: 'ar' | 'en';
}

function splitReadableParagraphs(text: string): string[] {
  const blocks = text
    .split(/\r?\n\s*\r?\n+/)
    .map((b) => b.trim())
    .filter(Boolean);

  const expanded: string[] = [];
  for (const block of blocks.length > 0 ? blocks : [text.trim()].filter(Boolean)) {
    if (block.length <= 750) {
      expanded.push(block);
      continue;
    }
    const sentences = block.split(/(?<=\.)\s+/);
    let current = '';
    for (const sentence of sentences) {
      if (current && current.length + sentence.length > 620) {
        expanded.push(current);
        current = sentence;
      } else {
        current = current ? `${current} ${sentence}` : sentence;
      }
    }
    if (current) expanded.push(current);
  }
  return expanded;
}

export const TafsirStudyView: React.FC<TafsirStudyViewProps> = ({
  repository,
  tafsirRepo,
  packageManager,
  alMuyassarPackageManager,
  initialSurahId = 1,
  initialAyahNumber = 1,
  isFavoritedMap,
  onToggleFavorite,
  onCopyText,
  onOpenInChat,
  onNavigateToSources,
  language = 'ar'
}) => {
  const isAr = language === 'ar';

  const [selectedSurahId, setSelectedSurahId] = useState<number>(initialSurahId);
  const [selectedAyahNumber, setSelectedAyahNumber] = useState<number>(initialAyahNumber);
  const [currentAyahRecord, setCurrentAyahRecord] = useState<AyahRecord | null>(null);
  const [activeSourceId, setActiveSourceId] = useState<'al-muyassar' | 'ibn-kathir'>(() => {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('tadabbur_active_tafsir_source');
      if (saved === 'al-muyassar' || saved === 'ibn-kathir') return saved;
    }
    return 'al-muyassar';
  });

  const [tafsirEntry, setTafsirEntry] = useState<TafsirEntry | null | 'NOT_INSTALLED'>(null);
  const [alternateAvailable, setAlternateAvailable] = useState<boolean>(false);
  const [isLoadingTafsir, setIsLoadingTafsir] = useState<boolean>(false);
  const [isInstallingFull, setIsInstallingFull] = useState<boolean>(false);
  const [installProgress, setInstallProgress] = useState<InstallationProgress | null>(null);
  const [isSourceFullyInstalled, setIsSourceFullyInstalled] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [readingProgress, setReadingProgress] = useState<number>(0);
  const proseContainerRef = useRef<HTMLDivElement | null>(null);

  // Sync external navigation targets if updated while mounted
  useEffect(() => {
    setSelectedSurahId(initialSurahId);
    setSelectedAyahNumber(initialAyahNumber);
  }, [initialSurahId, initialAyahNumber]);

  const currentSurah = SURAHS_METADATA.find((s) => s.id === selectedSurahId) || SURAHS_METADATA[0];

  const getManager = useCallback((sourceId: 'al-muyassar' | 'ibn-kathir'): TafsirPackageManager => {
    if (sourceId === 'al-muyassar') {
      return alMuyassarPackageManager || new TafsirPackageManager(tafsirRepo, resolveTafsirBaseUrl('al-muyassar'));
    }
    return packageManager || new TafsirPackageManager(tafsirRepo, resolveTafsirBaseUrl('ibn-kathir'));
  }, [alMuyassarPackageManager, packageManager, tafsirRepo]);

  // Check full installation status on mount or source change
  useEffect(() => {
    let isMounted = true;
    async function checkFullStatus() {
      try {
        const mgr = getManager(activeSourceId);
        const status = await mgr.getInstallationStatus();
        if (isMounted) {
          setIsSourceFullyInstalled(status.isFullyInstalled);
        }
      } catch {
        try {
          const hasAny = await tafsirRepo.isSourceInstalled(activeSourceId);
          if (isMounted) setIsSourceFullyInstalled(hasAny);
        } catch {}
      }
    }
    checkFullStatus();
    return () => { isMounted = false; };
  }, [activeSourceId, getManager, tafsirRepo]);

  // Fetch current Ayah record
  useEffect(() => {
    let isMounted = true;
    async function loadAyah() {
      try {
        const verse = await repository.getAyah(selectedSurahId, selectedAyahNumber);
        if (isMounted && verse) {
          setCurrentAyahRecord(verse);
        }
      } catch (err) {
        console.error('Failed to load verse for Tafsir study:', err);
      }
    }
    loadAyah();
    return () => { isMounted = false; };
  }, [selectedSurahId, selectedAyahNumber, repository]);

  // Load Tafsir entry and accurately verify alternate availability when missing
  const loadTafsir = useCallback(async (surahId: number, ayahNum: number, sourceId: 'al-muyassar' | 'ibn-kathir') => {
    setIsLoadingTafsir(true);
    setTafsirEntry(null);
    setAlternateAvailable(false);
    setReadingProgress(0);

    const checkAlternate = async () => {
      const altId = sourceId === 'al-muyassar' ? 'ibn-kathir' : 'al-muyassar';
      try {
        let altEntry = await tafsirRepo.getTafsirEntry(altId, surahId, ayahNum);
        if (!altEntry) {
          const altCount = await tafsirRepo.getSurahRecordCount(altId, surahId);
          if (altCount === 0) {
            const altMgr = getManager(altId);
            await altMgr.installSurahPackage(surahId);
            altEntry = await tafsirRepo.getTafsirEntry(altId, surahId, ayahNum);
          }
        }
        setAlternateAvailable(!!altEntry && !isQuarantinedEntry(altEntry));
      } catch {
        setAlternateAvailable(false);
      }
    };

    try {
      let entry = await tafsirRepo.getTafsirEntry(sourceId, surahId, ayahNum);
      if (entry && !isQuarantinedEntry(entry)) {
        setTafsirEntry(entry);
        setIsLoadingTafsir(false);
        return;
      }

      const surahCount = await tafsirRepo.getSurahRecordCount(sourceId, surahId);
      if (surahCount > 0) {
        setTafsirEntry(null);
        await checkAlternate();
        setIsLoadingTafsir(false);
        return;
      }

      const mgr = getManager(sourceId);
      try {
        await mgr.installSurahPackage(surahId);
        entry = await tafsirRepo.getTafsirEntry(sourceId, surahId, ayahNum);
        const resolved = entry && !isQuarantinedEntry(entry) ? entry : null;
        setTafsirEntry(resolved);
        if (!resolved) {
          await checkAlternate();
        }
      } catch (fetchErr) {
        console.warn(`On-demand load for Surah ${surahId} (${sourceId}) failed:`, fetchErr);
        const hasAny = await tafsirRepo.isSourceInstalled(sourceId);
        if (!hasAny) {
          setTafsirEntry('NOT_INSTALLED');
        } else {
          setTafsirEntry(null);
          await checkAlternate();
        }
      }
    } catch (err) {
      console.error('Error fetching Tafsir:', err);
      setTafsirEntry(null);
    } finally {
      setIsLoadingTafsir(false);
    }
  }, [tafsirRepo, getManager]);

  useEffect(() => {
    loadTafsir(selectedSurahId, selectedAyahNumber, activeSourceId);
  }, [selectedSurahId, selectedAyahNumber, activeSourceId, loadTafsir]);

  const isLongPassage =
    !!tafsirEntry && tafsirEntry !== 'NOT_INSTALLED' && tafsirEntry.textContent.length > 1500;

  // Lightweight reading progress tracker strictly for long commentary passages
  useEffect(() => {
    if (!isLongPassage) return;
    const handleScroll = () => {
      const el = proseContainerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const total = Math.max(1, el.offsetHeight - window.innerHeight * 0.55);
      const passed = Math.max(0, -rect.top + 140);
      const pct = Math.min(100, Math.max(0, Math.round((passed / total) * 100)));
      setReadingProgress(pct);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isLongPassage, tafsirEntry]);

  const handleSelectSource = (sId: 'al-muyassar' | 'ibn-kathir') => {
    setActiveSourceId(sId);
    tafsirRepo.setActiveSource(sId);
    if (typeof localStorage !== 'undefined') {
      try { localStorage.setItem('tadabbur_active_tafsir_source', sId); } catch {}
    }
  };

  const handleInstallFullPackage = async () => {
    const mgr = getManager(activeSourceId);
    setIsInstallingFull(true);
    try {
      await mgr.installAll((prog) => {
        setInstallProgress(prog);
      });
      setIsSourceFullyInstalled(true);
      await loadTafsir(selectedSurahId, selectedAyahNumber, activeSourceId);
    } catch (err) {
      console.error('Full package installation failed:', err);
    } finally {
      setIsInstallingFull(false);
      setInstallProgress(null);
    }
  };

  const handlePrevAyah = () => {
    if (selectedAyahNumber > 1) {
      setSelectedAyahNumber(selectedAyahNumber - 1);
    } else if (selectedSurahId > 1) {
      const prevSurah = SURAHS_METADATA.find((s) => s.id === selectedSurahId - 1)!;
      setSelectedSurahId(prevSurah.id);
      setSelectedAyahNumber(prevSurah.totalVerses);
    }
  };

  const handleNextAyah = () => {
    if (selectedAyahNumber < currentSurah.totalVerses) {
      setSelectedAyahNumber(selectedAyahNumber + 1);
    } else if (selectedSurahId < 114) {
      setSelectedSurahId(selectedSurahId + 1);
      setSelectedAyahNumber(1);
    }
  };

  const handleCopyStudy = () => {
    if (!currentAyahRecord) return;
    const cleanScripture =
      currentAyahRecord.surahId !== 1 && currentAyahRecord.hasBismillahPrefix && currentAyahRecord.verseTextWithoutBismillah
        ? currentAyahRecord.verseTextWithoutBismillah
        : currentAyahRecord.textUthmani;
    const tafsirText =
      tafsirEntry && tafsirEntry !== 'NOT_INSTALLED'
        ? `\n\nتفسير (${activeSourceId === 'al-muyassar' ? 'الميسّر' : 'ابن كثير'}):\n${tafsirEntry.textContent}`
        : '';
    const fullText = `﴿ ${cleanScripture} ﴾ [${currentSurah.nameAr}: ${currentAyahRecord.verseNumber}]${tafsirText}`;
    onCopyText(fullText);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isFavorited = currentAyahRecord ? !!isFavoritedMap[`${selectedSurahId}:${selectedAyahNumber}`] : false;
  const activeQuality =
    tafsirEntry && tafsirEntry !== 'NOT_INSTALLED' ? resolveTafsirQualityInfo(tafsirEntry) : null;

  const crossRefMatch =
    tafsirEntry &&
    tafsirEntry !== 'NOT_INSTALLED' &&
    tafsirEntry.entryType === 'cross_reference' &&
    tafsirEntry.referenceTargetId
      ? tafsirEntry.referenceTargetId.match(/^[^:]+:(\d+):(\d+)_/)
      : null;

  const displayScripture =
    currentAyahRecord && currentAyahRecord.surahId !== 1 && currentAyahRecord.hasBismillahPrefix && currentAyahRecord.verseTextWithoutBismillah
      ? currentAyahRecord.verseTextWithoutBismillah
      : currentAyahRecord?.textUthmani || '...';

  return (
    <div className="tafsir-study-view">
      {/* Surah & Ayah Controller Bar */}
      <div className="study-selector-bar">
        <div className="study-selector-row">
          <div className="selector-field surah-field">
            <label className="selector-label" htmlFor="study-surah-select">
              {isAr ? 'السورة الكريمة' : 'Surah'}
            </label>
            <select
              id="study-surah-select"
              className="selector-select surah-select"
              value={selectedSurahId}
              onChange={(e) => {
                const sId = Number(e.target.value);
                setSelectedSurahId(sId);
                setSelectedAyahNumber(1);
              }}
            >
              {SURAHS_METADATA.map((s) => (
                <option key={s.id} value={s.id}>
                  {isAr
                    ? `${s.id}. ${s.nameAr} — ${s.totalVerses} آية`
                    : `${s.id}. ${s.nameEn} — ${s.totalVerses} Verses`}
                </option>
              ))}
            </select>
          </div>

          <div className="selector-field ayah-field">
            <label className="selector-label" htmlFor="study-ayah-select">
              {isAr ? 'رقم الآية' : 'Ayah'}
            </label>
            <div className="ayah-stepper-wrap">
              <button
                type="button"
                className="btn-step-icon"
                onClick={handlePrevAyah}
                disabled={selectedSurahId === 1 && selectedAyahNumber === 1}
                title={isAr ? 'الآية السابقة' : 'Previous verse'}
                aria-label={isAr ? 'الآية السابقة' : 'Previous Ayah'}
              >
                {isAr ? <ChevronRightIcon size={18} /> : <ChevronLeftIcon size={18} />}
              </button>

              <select
                id="study-ayah-select"
                className="selector-select ayah-select"
                value={selectedAyahNumber}
                onChange={(e) => setSelectedAyahNumber(Number(e.target.value))}
              >
                {Array.from({ length: currentSurah.totalVerses }, (_, i) => i + 1).map((num) => (
                  <option key={num} value={num}>
                    {isAr ? `الآية ${num}` : `Ayah ${num}`}
                  </option>
                ))}
              </select>

              <button
                type="button"
                className="btn-step-icon"
                onClick={handleNextAyah}
                disabled={selectedSurahId === 114 && selectedAyahNumber === currentSurah.totalVerses}
                title={isAr ? 'الآية التالية' : 'Next verse'}
                aria-label={isAr ? 'الآية التالية' : 'Next Ayah'}
              >
                {isAr ? <ChevronLeftIcon size={18} /> : <ChevronRightIcon size={18} />}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Study Card */}
      <div className="study-content-card">
        {/* Sacred Verse Header */}
        <div className="study-verse-display">
          <div className="verse-metadata-row">
            <div className="verse-metadata-main">
              <span className="verse-surah-pill">
                {isAr ? `${currentSurah.nameAr} — الآية ${selectedAyahNumber}` : `${currentSurah.nameEn} — Ayah ${selectedAyahNumber}`}
              </span>
              <span className="verse-type-pill">
                {currentSurah.revelationType === 'Meccan' ? (isAr ? 'مكية' : 'Meccan') : (isAr ? 'مدنية' : 'Medinan')}
              </span>
            </div>
            {isSourceFullyInstalled && (
              <span className="source-installed-badge" title={isAr ? 'المصدر محمّل بالكامل للاستخدام دون إنترنت' : 'Offline Ready'}>
                ✓ {isAr ? 'متاح أوفلاين' : 'Offline Ready'}
              </span>
            )}
          </div>

          {currentAyahRecord?.surahId !== 1 && currentAyahRecord?.hasBismillahPrefix && (
            <div className="study-basmalah-line" dir="rtl" lang="ar">
              بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
            </div>
          )}

          <div className="study-scripture-box">
            <p className="study-uthmani-text" dir="rtl" lang="ar">
              {displayScripture}
              <span className="study-ayah-symbol"> ﴿{selectedAyahNumber}﴾ </span>
            </p>
          </div>

          <div className="study-verse-actions">
            <button
              type="button"
              className={`btn-verse-tool ${isFavorited ? 'active' : ''}`}
              onClick={() => currentAyahRecord && onToggleFavorite(currentAyahRecord, currentSurah)}
              title={isFavorited ? (isAr ? 'إزالة من المحفوظات' : 'Remove bookmark') : (isAr ? 'حفظ الآية' : 'Bookmark verse')}
            >
              {isFavorited ? <BookmarkSolidIcon size={16} /> : <BookmarkIcon size={16} />}
              <span>{isFavorited ? (isAr ? 'محفوظة' : 'Saved') : (isAr ? 'حفظ' : 'Bookmark')}</span>
            </button>

            <button
              type="button"
              className="btn-verse-tool"
              onClick={handleCopyStudy}
              title={isAr ? 'نسخ الآية وتفسيرها' : 'Copy verse and tafsir'}
            >
              {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
              <span>{copied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
            </button>

            <button
              type="button"
              className="btn-verse-tool"
              onClick={() => onOpenInChat(`تفسير ${currentSurah.nameAr} الآية ${selectedAyahNumber}`)}
              title={isAr ? 'اسأل المساعد عن هذه الآية' : 'Ask assistant about this verse'}
            >
              <MessageSquareIcon size={16} />
              <span>
                <span className="label-full">{isAr ? 'اسأل المساعد' : 'Ask Assistant'}</span>
                <span className="label-compact">{isAr ? 'المساعد' : 'Assistant'}</span>
              </span>
            </button>
          </div>
        </div>

        {/* Dual Source Segmented Control & Exegesis Content */}
        <div className="study-exegesis-section">
          <div className="study-sources-header">
            <div className="study-sources-title">
              <h3>{isAr ? 'تفسير الآية الكريمة' : 'Exegesis (Tafsir)'}</h3>
              <p className="study-sources-subtitle">
                {isAr ? 'التبديل الفوري بين كتابي التفسير' : 'Switch between bundled exegesis books'}
              </p>
            </div>

            <div className="source-segmented-control" role="tablist" aria-label="Tafsir Source Selector">
              <button
                type="button"
                role="tab"
                className={`source-segment-btn ${activeSourceId === 'al-muyassar' ? 'active' : ''}`}
                onClick={() => handleSelectSource('al-muyassar')}
                aria-selected={activeSourceId === 'al-muyassar'}
              >
                <span className="segment-label">{isAr ? 'التفسير الميسّر' : 'Al-Muyassar'}</span>
                <span className="segment-sublabel">{isAr ? 'مجمع الملك فهد' : 'King Fahd Complex'}</span>
              </button>

              <button
                type="button"
                role="tab"
                className={`source-segment-btn ${activeSourceId === 'ibn-kathir' ? 'active' : ''}`}
                onClick={() => handleSelectSource('ibn-kathir')}
                aria-selected={activeSourceId === 'ibn-kathir'}
              >
                <span className="segment-label">{isAr ? 'تفسير ابن كثير' : 'Ibn Kathir'}</span>
                <span className="segment-sublabel">{isAr ? 'دار ابن حزم' : 'Dar Ibn Hazm'}</span>
              </button>
            </div>
          </div>

          {isInstallingFull && installProgress && (
            <div className="study-inline-progress-box">
              <div className="progress-meta-row">
                <span>
                  {isAr
                    ? `جاري تثبيت ${activeSourceId === 'al-muyassar' ? 'التفسير الميسّر' : 'تفسير ابن كثير'} كاملاً: سورة ${installProgress.completedSurahsCount} من 114...`
                    : `Installing offline corpus: Surah ${installProgress.completedSurahsCount} of 114...`}
                </span>
                <strong>{installProgress.percent}%</strong>
              </div>
              <div className="tafsir-progress-track">
                <div className="tafsir-progress-fill" style={{ width: `${installProgress.percent}%` }} />
              </div>
            </div>
          )}

          {isLongPassage && (
            <div className="study-reading-progress" aria-label={isAr ? 'تقدم قراءة التفسير' : 'Reading progress'}>
              <span className="reading-progress-label">
                {isAr ? `نسبة القراءة في المقطع: ${readingProgress}%` : `Passage progress: ${readingProgress}%`}
              </span>
              <div className="reading-progress-track">
                <div className="reading-progress-bar" style={{ width: `${readingProgress}%` }} />
              </div>
            </div>
          )}

          <div className="study-tafsir-body">
            {isLoadingTafsir ? (
              <div className="tafsir-state-box loading-state">
                <div className="spinner-dot" />
                <p>{isAr ? 'جاري استرجاع نص التفسير من الذاكرة المحلية...' : 'Retrieving commentary from local storage...'}</p>
              </div>
            ) : tafsirEntry === 'NOT_INSTALLED' ? (
              <div className="tafsir-state-box uninstalled-state">
                <DatabaseIcon size={28} />
                <h4>
                  {isAr
                    ? `حزمة «${activeSourceId === 'al-muyassar' ? 'التفسير الميسّر' : 'تفسير ابن كثير'}» غير مثبتة محلياً`
                    : `Package not installed locally`}
                </h4>
                <p>
                  {isAr
                    ? (activeSourceId === 'al-muyassar'
                        ? 'يمكنك تثبيت حزمة التفسير الميسّر (2.96 ميجابايت) لتعمل بالكامل أوفلاين دون إنترنت.'
                        : 'يمكنك تثبيت حزمة تفسير ابن كثير (9.50 ميجابايت) لتعمل بالكامل أوفلاين دون إنترنت.')
                    : 'Install the complete offline exegesis corpus for 100% offline access.'}
                </p>
                <div className="uninstalled-actions-row">
                  <button
                    type="button"
                    className="btn-primary-action"
                    onClick={handleInstallFullPackage}
                    disabled={isInstallingFull}
                  >
                    <DatabaseIcon size={16} />
                    <span>
                      {isAr
                        ? `تثبيت كامل ${activeSourceId === 'al-muyassar' ? 'التفسير الميسّر (2.96 MB)' : 'تفسير ابن كثير (9.50 MB)'}`
                        : `Install Complete Corpus`}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn-outline-action"
                    onClick={onNavigateToSources}
                  >
                    <span>{isAr ? 'إدارة مصادر التفسير' : 'Manage Sources'}</span>
                  </button>
                </div>
              </div>
            ) : !tafsirEntry || isQuarantinedEntry(tafsirEntry) ? (
              <div className="tafsir-state-box unannotated-state" role="status">
                <div className="unannotated-icon" aria-hidden="true">
                  <InfoIcon size={28} />
                </div>
                <h4>
                  {isAr
                    ? 'لا يتوفر في قاعدة البيانات الحالية مقطع تفسيري مرتبط بهذه الآية ضمن المصدر المحدد.'
                    : 'The current database does not contain a commentary passage linked to this verse within the selected source.'}
                </h4>
                <p>
                  {alternateAvailable
                    ? (isAr
                        ? 'يمكنك الاطلاع على المصدر الآخر إذا كان يتضمن تفسيرًا لهذه الآية.'
                        : 'You may check the alternate source if it contains commentary for this verse.')
                    : (isAr
                        ? 'لا يتوفر في قاعدة البيانات الحالية مقطع تفسيري مرتبط بهذه الآية ضمن أيّ من المصدرين المعتمَدين (التفسير الميسّر وتفسير ابن كثير).'
                        : 'The current database does not contain a commentary passage linked to this verse within either of the approved editions (Al-Muyassar or Ibn Kathir).')}
                </p>
                {alternateAvailable && (
                  <button
                    type="button"
                    className="btn-switch-source-action"
                    onClick={() => handleSelectSource(activeSourceId === 'al-muyassar' ? 'ibn-kathir' : 'al-muyassar')}
                  >
                    <span>
                      {isAr
                        ? (activeSourceId === 'al-muyassar' ? 'عرض تفسير ابن كثير لهذه الآية' : 'عرض التفسير الميسّر لهذه الآية')
                        : `Switch to ${activeSourceId === 'al-muyassar' ? 'Ibn Kathir' : 'Al-Muyassar'}`}
                    </span>
                  </button>
                )}
              </div>
            ) : (
              <div className="tafsir-entry-content" key={`${tafsirEntry.id}-${activeSourceId}`}>
                {/* Passage Context & Quality Transparency Bar */}
                <div className="tafsir-context-strip">
                  {tafsirEntry.fromAyah !== tafsirEntry.toAyah && (
                    <span className="passage-badge">
                      {isAr
                        ? `مقطع مجمّع: الآيات (${tafsirEntry.fromAyah} – ${tafsirEntry.toAyah})`
                        : `Grouped Passage: Verses ${tafsirEntry.fromAyah}–${tafsirEntry.toAyah}`}
                    </span>
                  )}
                  <TafsirQualityBadge entry={tafsirEntry} language={language} />
                </div>

                {/* Cross-Reference Helper */}
                {crossRefMatch && (
                  <div className="cross-ref-helper-row">
                    <button
                      type="button"
                      className="btn-cross-ref-jump"
                      onClick={() => {
                        setSelectedSurahId(Number(crossRefMatch[1]));
                        setSelectedAyahNumber(Number(crossRefMatch[2]));
                      }}
                    >
                      {isAr
                        ? `الانتقال إلى الموضع المحال إليه (سورة ${SURAHS_METADATA.find((s) => s.id === Number(crossRefMatch[1]))?.nameAr || crossRefMatch[1]}: الآية ${crossRefMatch[2]})`
                        : `Go to referenced verse (${crossRefMatch[1]}:${crossRefMatch[2]})`}
                    </button>
                  </div>
                )}

                {/* Readable Exegesis Paragraphs */}
                <div ref={proseContainerRef} className="tafsir-prose-text tafsir-paragraphs" dir="rtl" lang="ar">
                  {splitReadableParagraphs(tafsirEntry.textContent).map((para, idx) => (
                    <p key={idx} className="tafsir-paragraph">
                      {para}
                    </p>
                  ))}
                </div>

                {/* Accurate Citation & Page Provenance Card */}
                <div className={`study-provenance-card ${activeQuality?.tier === 'STRUCTURALLY_CHECKED' ? 'is-structural' : 'is-verified'}`}>
                  <div className="provenance-header">
                    <span className="provenance-icon" aria-hidden="true">
                      {activeQuality?.tier === 'STRUCTURALLY_CHECKED' ? <InfoIcon size={15} /> : <CheckIcon size={15} />}
                    </span>
                    <span className="provenance-title">
                      {activeQuality ? (isAr ? activeQuality.statementAr : activeQuality.statementEn) : ''}
                    </span>
                  </div>
                  <p className="provenance-citation">
                    {activeSourceId === 'al-muyassar'
                      ? (isAr
                          ? 'المصدر: «التفسير الميسّر» — مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة (الطبعة الثانية المنقحة، 1430هـ / 2009م).'
                          : 'Source: Al-Tafsir Al-Muyassar — King Fahd Complex for the Printing of the Holy Quran (2nd revised edition, 1430 AH / 2009).')
                      : (isAr
                          ? 'المصدر: «تفسير القرآن العظيم» للإمام ابن كثير (ت 774هـ) — طبعة دار ابن حزم للطباعة والنشر والتوزيع (بيروت، الطبعة الأولى 1419هـ / 1998م).'
                          : 'Source: Tafsir Ibn Kathir — Dar Ibn Hazm Edition (Beirut, 1st edition 1419 AH / 1998).')}
                  </p>
                  {tafsirEntry.pageStart && (
                    <span className="provenance-page">
                      {tafsirEntry.pageEnd && tafsirEntry.pageEnd !== tafsirEntry.pageStart
                        ? (isAr
                            ? `صفحات المطبوع: ص ${tafsirEntry.pageStart}–${tafsirEntry.pageEnd}`
                            : `Original Pages: pp. ${tafsirEntry.pageStart}–${tafsirEntry.pageEnd}`)
                        : (isAr
                            ? `صفحة المطبوع: ص ${tafsirEntry.pageStart}`
                            : `Original Page: p. ${tafsirEntry.pageStart}`)}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
