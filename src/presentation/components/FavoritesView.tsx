import React from 'react';
import { FavoriteVerse } from '../../domain/settings';
import { BookmarkIcon, CopyIcon, TrashIcon, MessageSquareIcon } from './Icons';

export interface FavoritesViewProps {
  favorites: FavoriteVerse[];
  onRemoveFavorite: (id: string) => void;
  onOpenVerseInChat: (verse: FavoriteVerse) => void;
  onCopyText: (text: string) => void;
  language?: 'ar' | 'en';
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favorites,
  onRemoveFavorite,
  onOpenVerseInChat,
  onCopyText,
  language = 'ar'
}) => {
  return (
    <div className="view-container">
      <div className="view-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <BookmarkIcon size={26} />
          <div>
            <h2 className="view-card-title" style={{ margin: 0 }}>
              {language === 'ar' ? 'الآيات المحفوظة في المفضلة' : 'Bookmarked Verses'}
            </h2>
            <p className="view-card-subtitle" style={{ margin: 0 }}>
              {language === 'ar'
                ? `لديك ${favorites.length} آية محفوظة في التخزين المحلي الآمن`
                : `You have ${favorites.length} bookmarked verses in local storage`}
            </p>
          </div>
        </div>
      </div>

      {favorites.length === 0 ? (
        <div className="view-card" style={{ textAlign: 'center', padding: '3rem 1.5rem' }}>
          <div style={{ color: 'var(--color-accent)', marginBottom: '1rem' }}>
            <BookmarkIcon size={48} />
          </div>
          <h3 style={{ fontSize: '1.25rem', marginBottom: '0.5rem', color: 'var(--color-primary)' }}>
            {language === 'ar' ? 'قائمة المفضلة فارغة حالياً' : 'No Bookmarked Verses Yet'}
          </h3>
          <p style={{ color: 'var(--color-text-secondary)', maxWidth: '450px', margin: '0 auto', fontSize: '0.95rem' }}>
            {language === 'ar'
              ? 'أثناء تصفحك للقرآن الكريم أو استرجاع الآيات في المحادثة، اضغط على زر الحفظ (Bookmark) للرجوع إليها في أي وقت دون اتصال بالإنترنت.'
              : 'When browsing verses or querying the assistant, click the bookmark button to save verses for quick offline review.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {favorites.map((fav) => {
            const dateStr = new Date(fav.createdAt).toLocaleDateString([], {
              year: 'numeric',
              month: 'short',
              day: 'numeric'
            });

            return (
              <div key={fav.id} className="view-card" style={{ margin: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="surah-pill">
                      {language === 'ar' ? `سورة ${fav.surahNameAr}` : `Surah ${fav.surahNameEn}`}
                    </span>
                    <span className="surah-revelation-tag">
                      {language === 'ar' ? `الآية ${fav.verseNumber}` : `Verse ${fav.verseNumber}`}
                    </span>
                  </div>
                  <small style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
                    {dateStr}
                  </small>
                </div>

                <div
                  className="verse-uthmani-text"
                  style={{
                    fontSize: '1.6rem',
                    lineHeight: '2.5',
                    marginBottom: '1rem',
                    padding: '0.5rem 0'
                  }}
                >
                  {fav.textUthmani}
                  <span className="ayah-medallion">{fav.verseNumber}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', borderTop: '1px solid var(--color-border-subtle)', paddingTop: '0.75rem' }}>
                  <button
                    type="button"
                    className="btn-action-pill"
                    onClick={() => onOpenVerseInChat(fav)}
                  >
                    <MessageSquareIcon size={14} />
                    <span>{language === 'ar' ? 'عرض بالمحادثة' : 'View in Chat'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-action-pill"
                    onClick={() => onCopyText(fav.textUthmani)}
                  >
                    <CopyIcon size={14} />
                    <span>{language === 'ar' ? 'نسخ النص' : 'Copy'}</span>
                  </button>

                  <button
                    type="button"
                    className="btn-action-pill"
                    onClick={() => onRemoveFavorite(fav.id)}
                    style={{ color: 'var(--color-error)' }}
                  >
                    <TrashIcon size={14} />
                    <span>{language === 'ar' ? 'إزالة' : 'Remove'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
