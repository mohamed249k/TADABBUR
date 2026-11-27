import React, { useState, useEffect, useRef } from 'react';
import { SURAHS_METADATA } from '../../core/quran/surahs';
import { SurahMetadata, AyahRecord } from '../../domain/models';
import { IQuranRepository, ITafsirRepository } from '../../domain/repositories';
import { QuranVerseCard } from './QuranVerseCard';
import { LayersIcon, ArrowLeftIcon, ArrowRightIcon, RubElHizbIcon } from './Icons';

export interface QuranBrowserViewProps {
  repository: IQuranRepository;
  onOpenInChat: (query: string) => void;
  onNavigateToTafsir?: (surahId: number, ayahNumber: number) => void;
  isFavoritedMap: Record<string, boolean>;
  onToggleFavorite: (verse: AyahRecord, surah: SurahMetadata) => void;
  onCopyVerse: (verse: AyahRecord, surah: SurahMetadata) => void;
  language?: 'ar' | 'en';
  tafsirRepo?: ITafsirRepository;
  onNavigateToSources?: () => void;
  initialSurahId?: number;
  initialVerseNumber?: number;
  navigationNonce?: number;
}

export const QuranBrowserView: React.FC<QuranBrowserViewProps> = ({
  repository,
  onOpenInChat,
  onNavigateToTafsir,
  isFavoritedMap,
  onToggleFavorite,
  onCopyVerse,
  language = 'ar',
  tafsirRepo,
  onNavigateToSources,
  initialSurahId = 1,
  initialVerseNumber = 1,
  navigationNonce = 0
}) => {
  const isAr = language === 'ar';
  const getInitialWindow = (surahId: number, verseNum?: number, nonce = 0) => {
    const meta = SURAHS_METADATA.find((s) => s.id === surahId) || SURAHS_METADATA[0];
    if (nonce > 0 && verseNum && verseNum > 0) {
      const clamped = Math.max(1, Math.min(verseNum, meta.totalVerses));
      const start = Math.max(1, clamped - 2);
      const end = Math.min(meta.totalVerses, start + 9);
      return { start, end, scrollTarget: clamped as number | null };
    }
    return {
      start: 1,
      end: Math.min(10, meta.totalVerses || 7),
      scrollTarget: null as number | null
    };
  };

  const initialWindow = getInitialWindow(initialSurahId, initialVerseNumber, navigationNonce);
  const [selectedSurahId, setSelectedSurahId] = useState<number>(initialSurahId);
  const [fromVerse, setFromVerse] = useState<number>(initialWindow.start);
  const [toVerse, setToVerse] = useState<number>(initialWindow.end);
  const [fromInput, setFromInput] = useState<string>(String(initialWindow.start));
  const [toInput, setToInput] = useState<string>(String(initialWindow.end));
  const [displayedVerses, setDisplayedVerses] = useState<AyahRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [pendingScrollVerse, setPendingScrollVerse] = useState<number | null>(initialWindow.scrollTarget);
  const skipNextResetRef = useRef<boolean>(false);
  const prevSurahIdRef = useRef<number | null>(null);
  const lastHandledNonceRef = useRef<number>(navigationNonce);

  const [activeTafsirSource, setActiveTafsirSource] = useState<'al-muyassar' | 'ibn-kathir'>(() => {
    if (typeof localStorage !== 'undefined') {
      const saved = localStorage.getItem('tadabbur_active_tafsir_source');
      if (saved === 'al-muyassar' || saved === 'ibn-kathir') return saved;
    }
    return 'al-muyassar';
  });

  const currentSurah = SURAHS_METADATA.find((s) => s.id === selectedSurahId) || SURAHS_METADATA[0];

  const fetchVerses = async (surahId: number, from: number, to: number) => {
    setLoading(true);
    try {
      const verses = await repository.getAyahsRange(surahId, from, to);
      setDisplayedVerses(verses);
    } catch (err) {
      console.error('Failed to load verses in browser:', err);
    } finally {
      setLoading(false);
    }
  };

  // Sync external Favorites / Jump navigation target when already mounted
  useEffect(() => {
    if (navigationNonce <= 0 || navigationNonce === lastHandledNonceRef.current) return;
    lastHandledNonceRef.current = navigationNonce;
    const win = getInitialWindow(initialSurahId, initialVerseNumber, navigationNonce);

    if (initialSurahId !== selectedSurahId) {
      skipNextResetRef.current = true;
      setSelectedSurahId(initialSurahId);
    }
    setFromVerse(win.start);
    setToVerse(win.end);
    setFromInput(String(win.start));
    setToInput(String(win.end));
    setPendingScrollVerse(win.scrollTarget);
    fetchVerses(initialSurahId, win.start, win.end);
  }, [navigationNonce, initialSurahId, initialVerseNumber]);

  // Load verses on initial mount (honoring navigation window) or when user switches Surah
  useEffect(() => {
    if (prevSurahIdRef.current === null) {
      prevSurahIdRef.current = selectedSurahId;
      fetchVerses(selectedSurahId, fromVerse, toVerse);
      return;
    }
    if (prevSurahIdRef.current === selectedSurahId) return;
    prevSurahIdRef.current = selectedSurahId;

    if (skipNextResetRef.current) {
      skipNextResetRef.current = false;
      return;
    }
    const initialTo = Math.min(currentSurah.totalVerses, 10);
    setFromVerse(1);
    setToVerse(initialTo);
    setFromInput('1');
    setToInput(String(initialTo));
    fetchVerses(currentSurah.id, 1, initialTo);
  }, [selectedSurahId]);

  // Smoothly scroll targeted bookmarked Ayah into view once loaded
  useEffect(() => {
    if (!loading && pendingScrollVerse !== null && displayedVerses.length > 0) {
      const timer = setTimeout(() => {
        const el = document.querySelector(`[data-ayah="${pendingScrollVerse}"]`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        setPendingScrollVerse(null);
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [loading, pendingScrollVerse, displayedVerses]);

  const handleApplyRange = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const parsedFrom = parseInt(fromInput, 10);
    const parsedTo = parseInt(toInput, 10);
    const safeFrom = isNaN(parsedFrom) ? fromVerse : parsedFrom;
    const safeTo = isNaN(parsedTo) ? toVerse : parsedTo;
    const clampedFrom = Math.max(1, Math.min(safeFrom, currentSurah.totalVerses));
    const clampedTo = Math.max(clampedFrom, Math.min(safeTo, currentSurah.totalVerses));
    setFromVerse(clampedFrom);
    setToVerse(clampedTo);
    setFromInput(String(clampedFrom));
    setToInput(String(clampedTo));
    fetchVerses(currentSurah.id, clampedFrom, clampedTo);
  };

  const handlePresetRange = (from: number, to: number) => {
    setFromVerse(from);
    setToVerse(to);
    setFromInput(String(from));
    setToInput(String(to));
    fetchVerses(currentSurah.id, from, to);
  };

  const handleNextPage = () => {
    const nextFrom = toVerse + 1;
    if (nextFrom <= currentSurah.totalVerses) {
      const nextTo = Math.min(nextFrom + 9, currentSurah.totalVerses);
      handlePresetRange(nextFrom, nextTo);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevPage = () => {
    const prevTo = fromVerse - 1;
    if (prevTo >= 1) {
      const prevFrom = Math.max(1, prevTo - 9);
      handlePresetRange(prevFrom, prevTo);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleSwitchActiveSource = (sourceId: string) => {
    if (sourceId !== 'al-muyassar' && sourceId !== 'ibn-kathir') return;
    setActiveTafsirSource(sourceId);
    tafsirRepo?.setActiveSource(sourceId);
    if (typeof localStorage !== 'undefined') {
      try {
        localStorage.setItem('tadabbur_active_tafsir_source', sourceId);
      } catch {}
    }
  };

  return (
    <div className="quran-browser-view">
      {/* Compact Surah & Reading Control Bar */}
      <div className="quran-control-bar">
        <div className="control-bar-primary">
          <div className="surah-select-wrap">
            <label className="control-label" htmlFor="quran-surah-select">
              {isAr ? 'السورة الكريمة' : 'Surah'}
            </label>
            <select
              id="quran-surah-select"
              className="surah-select-input"
              value={selectedSurahId}
              onChange={(e) => setSelectedSurahId(Number(e.target.value))}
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

          {onNavigateToTafsir && (
            <button
              type="button"
              className="btn-jump-tafsir"
              onClick={() => onNavigateToTafsir(currentSurah.id, fromVerse)}
              title={isAr ? 'الانتقال إلى استوديو التفسير لدراسة معاني السورة' : 'Open Tafsir Studio'}
            >
              <LayersIcon size={16} />
              <span>{isAr ? 'استوديو التفسير' : 'Tafsir Studio'}</span>
            </button>
          )}
        </div>

        {/* Range Controls & Active Tafsir Source Indicator */}
        <form onSubmit={handleApplyRange} className="control-bar-secondary">
          <div className="range-stepper-group">
            <span className="range-label">{isAr ? 'الآيات:' : 'Verses:'}</span>
            <div className="range-inputs-row">
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={currentSurah.totalVerses}
                className="range-input"
                value={fromInput}
                onChange={(e) => setFromInput(e.target.value)}
                onBlur={handleApplyRange}
                aria-label={isAr ? 'من الآية' : 'From verse'}
              />
              <span className="range-dash" aria-hidden="true">—</span>
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={currentSurah.totalVerses}
                className="range-input"
                value={toInput}
                onChange={(e) => setToInput(e.target.value)}
                onBlur={handleApplyRange}
                aria-label={isAr ? 'إلى الآية' : 'To verse'}
              />
              <button type="submit" className="btn-apply-range">
                {isAr ? 'تحديث' : 'Go'}
              </button>
            </div>
          </div>

          <div className="range-shortcuts-group">
            <button
              type="button"
              className="btn-shortcut"
              onClick={handlePrevPage}
              disabled={fromVerse <= 1}
              title={isAr ? 'الآيات السابقة' : 'Previous verses'}
            >
              {isAr ? <ArrowRightIcon size={14} /> : <ArrowLeftIcon size={14} />}
              <span>{isAr ? 'السابقة' : 'Prev'}</span>
            </button>

            <button
              type="button"
              className="btn-shortcut"
              onClick={() => handlePresetRange(1, currentSurah.totalVerses)}
              title={isAr ? 'عرض جميع آيات السورة' : 'Show all verses'}
            >
              <span>{isAr ? 'كامل السورة' : 'All'}</span>
            </button>

            <button
              type="button"
              className="btn-shortcut"
              onClick={handleNextPage}
              disabled={toVerse >= currentSurah.totalVerses}
              title={isAr ? 'الآيات التالية' : 'Next verses'}
            >
              <span>{isAr ? 'التالية' : 'Next'}</span>
              {isAr ? <ArrowLeftIcon size={14} /> : <ArrowRightIcon size={14} />}
            </button>
          </div>
        </form>

        {/* Active Tafsir Indicator & Quick Switcher */}
        <div className="browser-tafsir-strip" aria-label={isAr ? 'مصدر التفسير السريع' : 'Active Tafsir Source'}>
          <span className="browser-tafsir-caption">
            {isAr ? 'مصدر التفسير:' : 'Tafsir Source:'}
          </span>
          <div className="browser-tafsir-pills" role="group" aria-label="Tafsir Source Switcher">
            <button
              type="button"
              className={`browser-source-pill ${activeTafsirSource === 'al-muyassar' ? 'active' : ''}`}
              onClick={() => handleSwitchActiveSource('al-muyassar')}
              aria-pressed={activeTafsirSource === 'al-muyassar'}
            >
              {isAr ? 'الميسّر' : 'Al-Muyassar'}
            </button>
            <button
              type="button"
              className={`browser-source-pill ${activeTafsirSource === 'ibn-kathir' ? 'active' : ''}`}
              onClick={() => handleSwitchActiveSource('ibn-kathir')}
              aria-pressed={activeTafsirSource === 'ibn-kathir'}
            >
              {isAr ? 'ابن كثير' : 'Ibn Kathir'}
            </button>
          </div>
        </div>
      </div>

      {/* Surah Header Banner */}
      <div className="surah-ornamental-banner">
        <div className="banner-inner">
          <div className="banner-heading-row">
            <h2 className="banner-surah-title">
              {isAr ? `سُورَةُ ${currentSurah.nameAr}` : `Surah ${currentSurah.nameEn} (${currentSurah.nameAr})`}
            </h2>
            <div className="banner-badges">
              <span className="banner-badge">
                {currentSurah.revelationType === 'Meccan' ? (isAr ? 'مكية' : 'Meccan') : (isAr ? 'مدنية' : 'Medinan')}
              </span>
              <span className="banner-badge">
                {currentSurah.totalVerses} {isAr ? 'آية' : 'Verses'}
              </span>
              <span className="banner-badge">
                {isAr ? `الترتيب: ${currentSurah.id}` : `#${currentSurah.id}`}
              </span>
            </div>
          </div>
          {currentSurah.id !== 1 && currentSurah.id !== 9 && (
            <div className="banner-basmalah-wrap">
              <span className="basmalah-ornament" aria-hidden="true">
                <RubElHizbIcon size={14} color="var(--color-accent)" />
              </span>
              <div className="banner-basmalah" dir="rtl" lang="ar">
                بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ
              </div>
              <span className="basmalah-ornament" aria-hidden="true">
                <RubElHizbIcon size={14} color="var(--color-accent)" />
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Verses Container */}
      <div className="quran-verses-container">
        {loading ? (
          <div className="quran-loading-deck">
            <div className="spinner-dot" />
            <p>{isAr ? 'جاري تحميل الآيات الكريمة بالرسم العثماني...' : 'Loading verses in Uthmani script...'}</p>
          </div>
        ) : displayedVerses.length === 0 ? (
          <div className="quran-empty-deck">
            <p>{isAr ? 'لم يتم العثور على آيات في هذا النطاق.' : 'No verses found in this range.'}</p>
          </div>
        ) : (
          <QuranVerseCard
            key={currentSurah.id}
            surah={currentSurah}
            verses={displayedVerses}
            isFavoritedMap={isFavoritedMap}
            onToggleFavorite={onToggleFavorite}
            onCopyVerse={onCopyVerse}
            language={language}
            tafsirRepo={tafsirRepo}
            initialSourceId={activeTafsirSource}
            onSourceChange={handleSwitchActiveSource}
            onNavigateToSources={onNavigateToSources}
            onNavigateToTafsir={onNavigateToTafsir}
            onOpenInChat={onOpenInChat}
            hideBismillahPrefix={currentSurah.bismillahPrefixed && currentSurah.id !== 1}
          />
        )}
      </div>
    </div>
  );
};
