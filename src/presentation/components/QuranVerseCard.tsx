import React, { useState, useCallback, useEffect, useRef } from 'react';
import { SurahMetadata, AyahRecord, TafsirEntry } from '../../domain/models';
import { isQuarantinedEntry } from '../../domain/tafsirQuality';
import { ITafsirRepository } from '../../domain/repositories';
import { TafsirPackageManager, resolveTafsirBaseUrl } from '../../infrastructure/packages/TafsirPackageManager';
import { TafsirQualityBadge } from './TafsirQualityBadge';
import {
  BookmarkIcon,
  BookmarkSolidIcon,
  CopyIcon,
  BookOpenIcon,
  LayersIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  MessageSquareIcon
} from './Icons';

export interface QuranVerseCardProps {
  surah: SurahMetadata;
  verses: AyahRecord[];
  isFavoritedMap: Record<string, boolean>;
  onToggleFavorite: (verse: AyahRecord, surah: SurahMetadata) => void;
  onCopyVerse: (verse: AyahRecord, surah: SurahMetadata) => void;
  language?: 'ar' | 'en';
  tafsirRepo?: ITafsirRepository;
  initialTafsirEntries?: TafsirEntry[];
  initialSourceId?: string;
  autoExpandTafsir?: boolean;
  onNavigateToSources?: () => void;
  onNavigateToTafsir?: (surahId: number, ayahNumber: number) => void;
  onOpenInChat?: (query: string) => void;
  onSourceChange?: (sourceId: string) => void;
  hideBismillahPrefix?: boolean;
}

export const QuranVerseCard: React.FC<QuranVerseCardProps> = ({
  surah,
  verses,
  isFavoritedMap,
  onToggleFavorite,
  onCopyVerse,
  language = 'ar',
  tafsirRepo,
  initialTafsirEntries,
  initialSourceId,
  autoExpandTafsir = false,
  onNavigateToSources,
  onNavigateToTafsir,
  onOpenInChat,
  onSourceChange,
  hideBismillahPrefix = false
}) => {
  const isAr = language === 'ar';
  const isMeccan = surah.revelationType === 'Meccan';
  const revelationLabel = isAr ? (isMeccan ? 'مكية' : 'مدنية') : (isMeccan ? 'Meccan' : 'Medinan');

  const [selectedSourceId, setSelectedSourceId] = useState<string>(() => {
    if (initialSourceId) return initialSourceId;
    if (initialTafsirEntries && initialTafsirEntries.length > 0) {
      return initialTafsirEntries[0].sourceId;
    }
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('tadabbur_active_tafsir_source');
      if (saved === 'al-muyassar' || saved === 'ibn-kathir') return saved;
    }
    return 'al-muyassar';
  });

  const [expandedVerses, setExpandedVerses] = useState<Record<number, boolean>>(() => {
    if (autoExpandTafsir && verses.length > 0) {
      return { [verses[0].verseNumber]: true };
    }
    return {};
  });

  const [tafsirDataMap, setTafsirDataMap] = useState<Record<number, TafsirEntry | null | 'NOT_INSTALLED'>>(() => {
    const initial: Record<number, TafsirEntry | null | 'NOT_INSTALLED'> = {};
    if (autoExpandTafsir && initialTafsirEntries && initialTafsirEntries.length > 0) {
      for (const verse of verses) {
        const match = initialTafsirEntries.find(
          (e) => !isQuarantinedEntry(e) && e.fromAyah <= verse.verseNumber && e.toAyah >= verse.verseNumber
        );
        if (match) {
          initial[verse.verseNumber] = match;
        }
      }
    }
    return initial;
  });

  const [alternateAvailabilityMap, setAlternateAvailabilityMap] = useState<Record<number, boolean>>({});
  const [loadingTafsir, setLoadingTafsir] = useState<Record<number, boolean>>({});
  const [copiedMap, setCopiedMap] = useState<Record<number, boolean>>({});

  const checkAlternateAvailability = useCallback(
    async (verseNumber: number, currentSourceId: string) => {
      if (!tafsirRepo) {
        setAlternateAvailabilityMap((prev) => ({ ...prev, [verseNumber]: false }));
        return;
      }
      const altSourceId = currentSourceId === 'al-muyassar' ? 'ibn-kathir' : 'al-muyassar';
      try {
        let altEntry = await tafsirRepo.getTafsirEntry(altSourceId, surah.id, verseNumber);
        if (!altEntry) {
          const altSurahCount = await tafsirRepo.getSurahRecordCount(altSourceId, surah.id);
          if (altSurahCount === 0) {
            const altMgr = new TafsirPackageManager(tafsirRepo, resolveTafsirBaseUrl(altSourceId));
            await altMgr.installSurahPackage(surah.id);
            altEntry = await tafsirRepo.getTafsirEntry(altSourceId, surah.id, verseNumber);
          }
        }
        const isAltAvailable = !!altEntry && !isQuarantinedEntry(altEntry);
        setAlternateAvailabilityMap((prev) => ({ ...prev, [verseNumber]: isAltAvailable }));
      } catch {
        setAlternateAvailabilityMap((prev) => ({ ...prev, [verseNumber]: false }));
      }
    },
    [surah.id, tafsirRepo]
  );

  const loadVerseTafsir = useCallback(async (verseNumber: number, sourceId: string) => {
    if (initialTafsirEntries && initialTafsirEntries.length > 0 && initialTafsirEntries[0].sourceId === sourceId) {
      const match = initialTafsirEntries.find(
        (e) => !isQuarantinedEntry(e) && e.fromAyah <= verseNumber && e.toAyah >= verseNumber
      );
      if (match) {
        setTafsirDataMap((prev) => ({ ...prev, [verseNumber]: match }));
        setLoadingTafsir((prev) => ({ ...prev, [verseNumber]: false }));
        return;
      }
    }

    if (!tafsirRepo) return;

    setLoadingTafsir((prev) => ({ ...prev, [verseNumber]: true }));
    setAlternateAvailabilityMap((prev) => ({ ...prev, [verseNumber]: false }));

    try {
      let entry = await tafsirRepo.getTafsirEntry(sourceId, surah.id, verseNumber);
      if (entry && !isQuarantinedEntry(entry)) {
        setTafsirDataMap((prev) => ({ ...prev, [verseNumber]: entry }));
        setLoadingTafsir((prev) => ({ ...prev, [verseNumber]: false }));
        return;
      }

      // Check if Surah package is in IndexedDB; if not, attempt subpath-safe on-demand install
      const surahCount = await tafsirRepo.getSurahRecordCount(sourceId, surah.id);
      let fetchFailed = false;
      if (surahCount === 0) {
        try {
          const mgr = new TafsirPackageManager(tafsirRepo, resolveTafsirBaseUrl(sourceId));
          await mgr.installSurahPackage(surah.id);
          entry = await tafsirRepo.getTafsirEntry(sourceId, surah.id, verseNumber);
        } catch (fetchErr) {
          console.warn(`On-demand load for Surah ${surah.id} (${sourceId}) failed:`, fetchErr);
          fetchFailed = true;
        }
      }

      if (fetchFailed) {
        const hasAny = await tafsirRepo.isSourceInstalled(sourceId);
        if (!hasAny) {
          setTafsirDataMap((prev) => ({ ...prev, [verseNumber]: 'NOT_INSTALLED' }));
          setLoadingTafsir((prev) => ({ ...prev, [verseNumber]: false }));
          return;
        }
      }

      const resolvedEntry = isQuarantinedEntry(entry) ? null : entry;
      setTafsirDataMap((prev) => ({ ...prev, [verseNumber]: resolvedEntry }));

      if (!resolvedEntry) {
        await checkAlternateAvailability(verseNumber, sourceId);
      }
    } catch (err) {
      console.error(`Error loading Tafsir for ${surah.id}:${verseNumber}`, err);
      setTafsirDataMap((prev) => ({ ...prev, [verseNumber]: null }));
      await checkAlternateAvailability(verseNumber, sourceId);
    } finally {
      setLoadingTafsir((prev) => ({ ...prev, [verseNumber]: false }));
    }
  }, [surah.id, tafsirRepo, initialTafsirEntries, checkAlternateAvailability]);

  const prevSurahIdRef = useRef<number>(surah.id);

  // Reset state cleanly only when Surah changes (zero stale content across Surahs without wiping initial Chat mount)
  useEffect(() => {
    if (prevSurahIdRef.current === surah.id) return;
    prevSurahIdRef.current = surah.id;

    const nextExpanded = autoExpandTafsir && verses.length > 0 ? { [verses[0].verseNumber]: true } : {};
    setExpandedVerses(nextExpanded);
    setTafsirDataMap({});
    setAlternateAvailabilityMap({});
    setLoadingTafsir({});
    setCopiedMap({});

    if (autoExpandTafsir && verses.length > 0) {
      loadVerseTafsir(verses[0].verseNumber, selectedSourceId);
    }
  }, [surah.id, autoExpandTafsir, verses, selectedSourceId, loadVerseTafsir]);

  // Trigger initial load for pre-expanded verses (e.g. Chat autoExpandTafsir) if not yet resolved
  useEffect(() => {
    if (autoExpandTafsir && verses.length > 0) {
      const firstVerseNum = verses[0].verseNumber;
      if (tafsirDataMap[firstVerseNum] === undefined && !loadingTafsir[firstVerseNum]) {
        loadVerseTafsir(firstVerseNum, selectedSourceId);
      }
    }
  }, [autoExpandTafsir, verses, selectedSourceId, tafsirDataMap, loadingTafsir, loadVerseTafsir]);

  // Sync external initialSourceId changes (e.g. QuranBrowser top source pill)
  useEffect(() => {
    if (initialSourceId && initialSourceId !== selectedSourceId) {
      setSelectedSourceId(initialSourceId);
      Object.keys(expandedVerses).forEach((vNumStr) => {
        const vNum = Number(vNumStr);
        if (expandedVerses[vNum]) {
          loadVerseTafsir(vNum, initialSourceId);
        }
      });
    }
  }, [initialSourceId]);

  const toggleTafsir = (verseNumber: number) => {
    setExpandedVerses((prev) => {
      const nextState = !prev[verseNumber];
      if (nextState) {
        loadVerseTafsir(verseNumber, selectedSourceId);
      }
      return { ...prev, [verseNumber]: nextState };
    });
  };

  const handleSwitchSource = (sourceId: string) => {
    setSelectedSourceId(sourceId);
    if (onSourceChange) onSourceChange(sourceId);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('tadabbur_active_tafsir_source', sourceId);
      } catch {}
    }
    Object.keys(expandedVerses).forEach((vNumStr) => {
      const vNum = Number(vNumStr);
      if (expandedVerses[vNum]) {
        loadVerseTafsir(vNum, sourceId);
      }
    });
  };

  const handleCopy = (verse: AyahRecord) => {
    onCopyVerse(verse, surah);
    setCopiedMap((prev) => ({ ...prev, [verse.verseNumber]: true }));
    setTimeout(() => {
      setCopiedMap((prev) => ({ ...prev, [verse.verseNumber]: false }));
    }, 2000);
  };

  return (
    <div className="quran-reading-deck">
      {verses.map((verse) => {
        const verseKey = `${surah.id}:${verse.verseNumber}`;
        const isFavorited = !!isFavoritedMap[verseKey];
        const isTafsirOpen = !!expandedVerses[verse.verseNumber];
        const rawTafsirEntry = tafsirDataMap[verse.verseNumber];
        const tafsirEntry =
          rawTafsirEntry && rawTafsirEntry !== 'NOT_INSTALLED' && isQuarantinedEntry(rawTafsirEntry)
            ? null
            : rawTafsirEntry;
        const isLoading = !!loadingTafsir[verse.verseNumber];
        const isCopied = !!copiedMap[verse.verseNumber];
        const isAlMuyassar = selectedSourceId === 'al-muyassar';

        const displayScripture =
          hideBismillahPrefix && verse.hasBismillahPrefix && verse.verseTextWithoutBismillah
            ? verse.verseTextWithoutBismillah
            : verse.textUthmani;

        return (
          <article
            key={verse.id || verseKey}
            id={`ayah-${verse.verseNumber}`}
            data-ayah={verse.verseNumber}
            className={`quran-verse-card ${isFavorited ? 'is-favorited' : ''}`}
            aria-label={`Ayah ${verse.verseNumber}`}
          >
            {/* Clean Minimal Top Metadata Strip (Quran-First Hierarchy) */}
            <div className="verse-card-header">
              <div className="verse-identity">
                <span className="verse-number-badge">{verse.verseNumber}</span>
                <span className="verse-surah-tag">{isAr ? surah.nameAr : surah.nameEn}</span>
                <span className="verse-revelation-tag">{revelationLabel}</span>
              </div>

              {isFavorited && (
                <div className="verse-header-meta">
                  <span className="verse-saved-chip">
                    <BookmarkSolidIcon size={12} />
                    <span>{isAr ? 'محفوظة' : 'Saved'}</span>
                  </span>
                </div>
              )}
            </div>

            {/* Sacred Quran Scripture — Unobstructed Visual Priority */}
            <div className="verse-scripture-container">
              <p className="quran-scripture-text" dir="rtl" lang="ar">
                {displayScripture}
                <span className="quran-ayah-marker" aria-hidden="true">
                  {' '}﴿{verse.verseNumber}﴾{' '}
                </span>
              </p>
            </div>

            {/* Structured Verse Actions Footer */}
            <div className="verse-actions-footer">
              <div className="verse-toolbar">
                <div className="verse-toolbar-primary-group">
                  {onNavigateToTafsir && (
                    <button
                      type="button"
                      className="btn-toolbar-primary"
                      onClick={() => onNavigateToTafsir(surah.id, verse.verseNumber)}
                      title={isAr ? 'الانتقال إلى دراسة التفسير المفصل' : 'Study Tafsir'}
                      aria-label={isAr ? 'دراسة التفسير' : 'Study Tafsir'}
                    >
                      <LayersIcon size={16} />
                      <span>{isAr ? 'دراسة التفسير' : 'Study Tafsir'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    className={`btn-toolbar-pill ${isTafsirOpen ? 'active' : ''}`}
                    onClick={() => toggleTafsir(verse.verseNumber)}
                    title={isTafsirOpen ? (isAr ? 'إخفاء التفسير السريع' : 'Hide quick tafsir') : (isAr ? 'عرض التفسير السريع' : 'Show quick tafsir')}
                    aria-expanded={isTafsirOpen}
                  >
                    <BookOpenIcon size={15} />
                    <span>{isTafsirOpen ? (isAr ? 'إخفاء التفسير' : 'Hide') : (isAr ? 'عرض التفسير' : 'Tafsir')}</span>
                    {isTafsirOpen ? <ChevronUpIcon size={14} /> : <ChevronDownIcon size={14} />}
                  </button>
                </div>

                <div className="verse-toolbar-secondary-group">
                  {onOpenInChat && (
                    <button
                      type="button"
                      className="btn-toolbar-tool"
                      onClick={() => onOpenInChat(`تفسير ${surah.nameAr} الآية ${verse.verseNumber}`)}
                      title={isAr ? 'اسأل المساعد عن الآية' : 'Ask Assistant'}
                      aria-label={isAr ? 'اسأل المساعد' : 'Ask Assistant'}
                    >
                      <MessageSquareIcon size={15} />
                      <span className="btn-label-text">
                        <span className="label-full">{isAr ? 'اسأل المساعد' : 'Assistant'}</span>
                        <span className="label-compact">{isAr ? 'المساعد' : 'Ask'}</span>
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    className={`btn-toolbar-tool ${isCopied ? 'copied' : ''}`}
                    onClick={() => handleCopy(verse)}
                    title={isAr ? 'نسخ الآية الكريمة' : 'Copy verse'}
                    aria-label={isAr ? 'نسخ' : 'Copy'}
                  >
                    {isCopied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    <span className="btn-label-text">{isCopied ? (isAr ? 'تم النسخ' : 'Copied') : (isAr ? 'نسخ' : 'Copy')}</span>
                  </button>

                  <button
                    type="button"
                    className={`btn-toolbar-tool ${isFavorited ? 'active' : ''}`}
                    onClick={() => onToggleFavorite(verse, surah)}
                    title={isFavorited ? (isAr ? 'إزالة من المحفوظات' : 'Remove bookmark') : (isAr ? 'حفظ الآية' : 'Save verse')}
                    aria-label={isAr ? 'حفظ' : 'Save'}
                  >
                    {isFavorited ? <BookmarkSolidIcon size={15} /> : <BookmarkIcon size={15} />}
                    <span className="btn-label-text">{isFavorited ? (isAr ? 'محفوظة' : 'Saved') : (isAr ? 'حفظ' : 'Save')}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Streamlined Inline Tafsir Preview */}
            {isTafsirOpen && (
              <div className="inline-tafsir-drawer">
                <div className="inline-tafsir-header">
                  <div className="source-toggle-chips" role="tablist" aria-label={isAr ? 'اختيار مصدر التفسير' : 'Select Tafsir source'}>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedSourceId === 'al-muyassar'}
                      className={`source-chip-btn ${selectedSourceId === 'al-muyassar' ? 'active' : ''}`}
                      onClick={() => handleSwitchSource('al-muyassar')}
                    >
                      {selectedSourceId === 'al-muyassar' && <span className="active-chip-indicator" aria-hidden="true" />}
                      <span>{isAr ? 'التفسير الميسّر' : 'Al-Muyassar'}</span>
                    </button>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={selectedSourceId === 'ibn-kathir'}
                      className={`source-chip-btn ${selectedSourceId === 'ibn-kathir' ? 'active' : ''}`}
                      onClick={() => handleSwitchSource('ibn-kathir')}
                    >
                      {selectedSourceId === 'ibn-kathir' && <span className="active-chip-indicator" aria-hidden="true" />}
                      <span>{isAr ? 'تفسير ابن كثير' : 'Ibn Kathir'}</span>
                    </button>
                  </div>

                  {onNavigateToTafsir && (
                    <button
                      type="button"
                      className="btn-full-study-link"
                      onClick={() => onNavigateToTafsir(surah.id, verse.verseNumber)}
                    >
                      <span>{isAr ? 'فتح في استوديو التفسير' : 'Open Tafsir Studio'}</span>
                      {isAr ? <ArrowLeftIcon size={14} /> : <ArrowRightIcon size={14} />}
                    </button>
                  )}
                </div>

                <div className="inline-tafsir-body">
                  {isLoading ? (
                    <div className="inline-loading-state">
                      <span className="spinner-dot-sm" />
                      <span>{isAr ? 'جاري استرجاع التفسير...' : 'Loading exegesis...'}</span>
                    </div>
                  ) : tafsirEntry === 'NOT_INSTALLED' ? (
                    <div className="inline-uninstalled-note">
                      <span>{isAr ? `حزمة «${isAlMuyassar ? 'التفسير الميسّر' : 'تفسير ابن كثير'}» غير مثبتة محلياً للعمل دون إنترنت.` : 'Package not installed locally for offline use.'}</span>
                      {onNavigateToSources && (
                        <button type="button" className="btn-text-action" onClick={onNavigateToSources}>
                          {isAr ? 'إدارة وتثبيت الحزمة' : 'Install offline'}
                        </button>
                      )}
                    </div>
                  ) : !tafsirEntry ? (
                    <div className="inline-tafsir-empty-state" role="status">
                      <div className="empty-state-badge">
                        <LayersIcon size={15} />
                        <span>{isAr ? 'تنبيه توثيقي' : 'Scholarly Note'}</span>
                      </div>

                      <div className="empty-state-message">
                        <p className="empty-state-title">
                          {isAr
                            ? 'لا يتوفر في قاعدة البيانات الحالية مقطع تفسيري مرتبط بهذه الآية ضمن المصدر المحدد.'
                            : 'The current database does not contain a commentary passage linked to this verse within the selected source.'}
                        </p>
                        {alternateAvailabilityMap[verse.verseNumber] ? (
                          <p className="empty-state-subtext">
                            {isAr
                              ? 'يمكنك الاطلاع على المصدر الآخر إذا كان يتضمن تفسيرًا لهذه الآية.'
                              : 'You may check the alternate source if it contains commentary for this verse.'}
                          </p>
                        ) : null}
                      </div>

                      {alternateAvailabilityMap[verse.verseNumber] ? (
                        <div className="empty-state-suggestion">
                          <button
                            type="button"
                            className="btn-switch-alternate-source"
                            onClick={() => handleSwitchSource(isAlMuyassar ? 'ibn-kathir' : 'al-muyassar')}
                          >
                            <BookOpenIcon size={16} />
                            <span>
                              {isAr
                                ? (isAlMuyassar ? 'عرض تفسير ابن كثير لهذه الآية' : 'عرض التفسير الميسّر لهذه الآية')
                                : (isAlMuyassar ? 'View Ibn Kathir commentary for this verse' : 'View Al-Muyassar commentary for this verse')}
                            </span>
                            {isAr ? <ArrowLeftIcon size={15} /> : <ArrowRightIcon size={15} />}
                          </button>
                        </div>
                      ) : (
                        <div className="empty-state-neither-box">
                          <p>
                            {isAr
                              ? 'لا يتوفر في قاعدة البيانات الحالية مقطع تفسيري مرتبط بهذه الآية ضمن أيّ من المصدرين المعتمَدين (التفسير الميسّر وتفسير ابن كثير).'
                              : 'The current database does not contain a commentary passage linked to this verse within either of the approved editions (Al-Muyassar or Ibn Kathir).'}
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="inline-tafsir-text" dir="rtl" lang="ar">
                      <div className="inline-tafsir-meta-bar">
                        {tafsirEntry.fromAyah !== tafsirEntry.toAyah && (
                          <div className="inline-passage-tag">
                            {isAr ? `مقطع مجمّع: الآيات ${tafsirEntry.fromAyah}–${tafsirEntry.toAyah}` : `Verses ${tafsirEntry.fromAyah}–${tafsirEntry.toAyah}`}
                          </div>
                        )}
                        <TafsirQualityBadge entry={tafsirEntry} language={language} compact />
                      </div>
                      <p className="inline-prose-para">{tafsirEntry.textContent}</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </article>
        );
      })}
    </div>
  );
};
