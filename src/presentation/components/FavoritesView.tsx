import React, { useState } from 'react';
import { FavoriteVerse } from '../../domain/settings';
import { BookmarkIcon, CopyIcon, TrashIcon, MessageSquareIcon, BookOpenIcon, LayersIcon, CheckIcon } from './Icons';

export interface FavoritesViewProps {
  favorites: FavoriteVerse[];
  onRemoveFavorite: (id: string) => void;
  onOpenVerseInChat: (verse: FavoriteVerse) => void;
  onNavigateToQuran?: (surahId: number, verseNumber: number) => void;
  onNavigateToTafsir?: (surahId: number, verseNumber: number) => void;
  onCopyText: (text: string) => void;
  language?: 'ar' | 'en';
}

const BASMALAH_PREFIX = 'بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ ';

function formatSavedVerseText(fav: FavoriteVerse): string {
  if (fav.surahId !== 1 && fav.surahId !== 9 && fav.verseNumber === 1 && fav.textUthmani.startsWith(BASMALAH_PREFIX)) {
    const stripped = fav.textUthmani.slice(BASMALAH_PREFIX.length).trim();
    if (stripped.length > 0) return stripped;
  }
  return fav.textUthmani;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favorites,
  onRemoveFavorite,
  onOpenVerseInChat,
  onNavigateToQuran,
  onNavigateToTafsir,
  onCopyText,
  language = 'ar'
}) => {
  const isAr = language === 'ar';
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleCopy = (fav: FavoriteVerse) => {
    const text = `﴿ ${formatSavedVerseText(fav)} ﴾ [سورة ${fav.surahNameAr}: ${fav.verseNumber}]`;
    onCopyText(text);
    setCopiedId(fav.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="favorites-container">
      {/* Header Banner */}
      <div className="favorites-header-card">
        <div className="favorites-header-icon">
          <BookmarkIcon size={26} />
        </div>
        <div>
          <h2 className="favorites-title">
            {isAr ? 'المحفوظات والآيات المفضلة' : 'Bookmarked Verses'}
          </h2>
          <p className="favorites-subtitle">
            {isAr
              ? `لديك ${favorites.length} آية محفوظة في التخزين المحلي الآمن على جهازك للرجوع إليها في أي وقت.`
              : `You have ${favorites.length} bookmarked verses in offline local storage.`}
          </p>
        </div>
      </div>

      {favorites.length === 0 ? (
        <div className="favorites-empty-card">
          <div className="empty-icon-box">
            <BookmarkIcon size={44} />
          </div>
          <h3 className="empty-title">
            {isAr ? 'قائمة المحفوظات فارغة حالياً' : 'No Bookmarked Verses Yet'}
          </h3>
          <p className="empty-desc">
            {isAr
              ? 'أثناء تلاوتك للقرآن الكريم أو استعراضك للتفاسير، يمكنك الضغط على أيقونة الحفظ (Bookmark) لحفظ أي آية والرجوع إليها مباشرة.'
              : 'When reciting the Quran or studying Tafsir, tap the bookmark icon to save any verse for quick offline review.'}
          </p>
        </div>
      ) : (
        <div className="favorites-grid">
          {favorites.map((fav) => {
            const dateStr = new Date(fav.createdAt).toLocaleDateString(
              isAr ? 'ar-EG' : 'en-US',
              {
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              }
            );
            const isCopied = copiedId === fav.id;

            return (
              <div key={fav.id} className="favorite-verse-item">
                <div className="fav-item-header">
                  <div className="fav-metadata">
                    <span className="fav-surah-pill">
                      {isAr ? `سورة ${fav.surahNameAr}` : `Surah ${fav.surahNameEn}`}
                    </span>
                    <span className="fav-ayah-badge">
                      {isAr ? `الآية ${fav.verseNumber}` : `Ayah ${fav.verseNumber}`}
                    </span>
                  </div>
                  <span className="fav-date">{dateStr}</span>
                </div>

                <div className="fav-scripture" dir="rtl" lang="ar">
                  <p className="fav-uthmani-text">
                    {formatSavedVerseText(fav)}
                    <span className="fav-ayah-marker"> ﴿{fav.verseNumber}﴾ </span>
                  </p>
                </div>

                <div className="fav-actions-bar">
                  <div className="fav-study-links">
                    {onNavigateToTafsir && (
                      <button
                        type="button"
                        className="btn-fav-action primary"
                        onClick={() => onNavigateToTafsir(fav.surahId, fav.verseNumber)}
                        title={isAr ? 'دراسة تفسير الآية' : 'Study Tafsir'}
                      >
                        <LayersIcon size={14} />
                        <span>{isAr ? 'التفسير' : 'Tafsir'}</span>
                      </button>
                    )}

                    {onNavigateToQuran && (
                      <button
                        type="button"
                        className="btn-fav-action"
                        onClick={() => onNavigateToQuran(fav.surahId, fav.verseNumber)}
                        title={isAr ? 'قراءة الآية في المصحف' : 'Read in Quran'}
                      >
                        <BookOpenIcon size={14} />
                        <span>{isAr ? 'المصحف' : 'Quran'}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      className="btn-fav-action"
                      onClick={() => onOpenVerseInChat(fav)}
                      title={isAr ? 'سؤال المساعد' : 'Ask in chat'}
                    >
                      <MessageSquareIcon size={14} />
                      <span>{isAr ? 'المساعد' : 'Chat'}</span>
                    </button>
                  </div>

                  <div className="fav-manage-tools">
                    <button
                      type="button"
                      className="btn-fav-tool"
                      onClick={() => handleCopy(fav)}
                      title={isAr ? 'نسخ الآية' : 'Copy'}
                      aria-label="Copy verse"
                    >
                      {isCopied ? <CheckIcon size={15} /> : <CopyIcon size={15} />}
                    </button>

                    <button
                      type="button"
                      className="btn-fav-tool delete"
                      onClick={() => onRemoveFavorite(fav.id)}
                      title={isAr ? 'إزالة من المفضلة' : 'Remove bookmark'}
                      aria-label="Remove bookmark"
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
