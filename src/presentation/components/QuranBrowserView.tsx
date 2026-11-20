import React, { useState, useEffect } from 'react';
import { SURAHS_METADATA } from '../../core/quran/surahs';
import { SurahMetadata, AyahRecord } from '../../domain/models';
import { IQuranRepository } from '../../domain/repositories';
import { QuranVerseCard } from './QuranVerseCard';
import { BookOpenIcon, MessageSquareIcon } from './Icons';

export interface QuranBrowserViewProps {
  repository: IQuranRepository;
  onOpenInChat: (query: string) => void;
  isFavoritedMap: Record<string, boolean>;
  onToggleFavorite: (verse: AyahRecord, surah: SurahMetadata) => void;
  onCopyVerse: (verse: AyahRecord, surah: SurahMetadata) => void;
  language?: 'ar' | 'en';
}

export const QuranBrowserView: React.FC<QuranBrowserViewProps> = ({
  repository,
  onOpenInChat,
  isFavoritedMap,
  onToggleFavorite,
  onCopyVerse,
  language = 'ar'
}) => {
  const [selectedSurahId, setSelectedSurahId] = useState<number>(1);
  const [fromVerse, setFromVerse] = useState<number>(1);
  const [toVerse, setToVerse] = useState<number>(7);
  const [displayedVerses, setDisplayedVerses] = useState<AyahRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);

  const currentSurah = SURAHS_METADATA.find(s => s.id === selectedSurahId) || SURAHS_METADATA[0];

  useEffect(() => {
    // When Surah changes, reset default range
    setFromVerse(1);
    setToVerse(Math.min(currentSurah.totalVerses, 10));
    fetchVerses(currentSurah.id, 1, Math.min(currentSurah.totalVerses, 10));
  }, [selectedSurahId]);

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

  const handleApplyRange = (e: React.FormEvent) => {
    e.preventDefault();
    const clampedFrom = Math.max(1, Math.min(fromVerse, currentSurah.totalVerses));
    const clampedTo = Math.max(clampedFrom, Math.min(toVerse, currentSurah.totalVerses));
    setFromVerse(clampedFrom);
    setToVerse(clampedTo);
    fetchVerses(currentSurah.id, clampedFrom, clampedTo);
  };

  const handleOpenInChat = () => {
    const query = `${currentSurah.nameAr} ${fromVerse}-${toVerse}`;
    onOpenInChat(query);
  };

  return (
    <div className="view-container">
      <div className="view-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1rem' }}>
          <BookOpenIcon size={28} />
          <div>
            <h2 className="view-card-title">
              {language === 'ar' ? 'تصفح المصحف الشريف' : 'Browse the Holy Quran'}
            </h2>
            <p className="view-card-subtitle" style={{ marginBottom: 0 }}>
              {language === 'ar'
                ? 'استعراض مباشر لكافة سور وآيات القرآن الكريم الـ (6,236 آية) بالرسم العثماني الموثق'
                : 'Directly browse all 114 Surahs and 6,236 verses in authentic Uthmani script'}
            </p>
          </div>
        </div>

        <form onSubmit={handleApplyRange} className="form-grid">
          <div className="form-group">
            <label className="form-label">
              {language === 'ar' ? 'السورة الكريمة' : 'Surah'}
            </label>
            <select
              className="form-select"
              value={selectedSurahId}
              onChange={(e) => setSelectedSurahId(Number(e.target.value))}
            >
              {SURAHS_METADATA.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.id}. {s.nameAr} ({s.nameEn}) — {s.totalVerses} آية
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">
              {language === 'ar' ? 'من الآية' : 'From Verse'}
            </label>
            <input
              type="number"
              min={1}
              max={currentSurah.totalVerses}
              className="form-input"
              value={fromVerse}
              onChange={(e) => setFromVerse(Number(e.target.value))}
            />
          </div>

          <div className="form-group">
            <label className="form-label">
              {language === 'ar' ? 'إلى الآية' : 'To Verse'}
            </label>
            <input
              type="number"
              min={1}
              max={currentSurah.totalVerses}
              className="form-input"
              value={toVerse}
              onChange={(e) => setToVerse(Number(e.target.value))}
            />
          </div>

          <div className="form-group" style={{ justifyContent: 'flex-end' }}>
            <button type="submit" className="btn-primary" style={{ height: '42px' }}>
              {language === 'ar' ? 'تحديث الاستعراض' : 'Apply Range'}
            </button>
          </div>
        </form>

        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
          <button
            type="button"
            className="btn-secondary"
            onClick={handleOpenInChat}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}
          >
            <MessageSquareIcon size={16} />
            <span>
              {language === 'ar'
                ? `فتح ${currentSurah.nameAr} (${fromVerse}-${toVerse}) في المحادثة`
                : `Open ${currentSurah.nameEn} (${fromVerse}-${toVerse}) in Chat`}
            </span>
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--color-text-secondary)' }}>
          {language === 'ar' ? 'جاري تحميل الآيات من قاعدة البيانات المحلية...' : 'Loading verses...'}
        </div>
      ) : (
        displayedVerses.length > 0 && (
          <QuranVerseCard
            surah={currentSurah}
            verses={displayedVerses}
            isFavoritedMap={isFavoritedMap}
            onToggleFavorite={onToggleFavorite}
            onCopyVerse={onCopyVerse}
            language={language}
          />
        )
      )}
    </div>
  );
};
