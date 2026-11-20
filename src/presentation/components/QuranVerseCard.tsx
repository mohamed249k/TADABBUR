import React from 'react';
import { SurahMetadata, AyahRecord } from '../../domain/models';
import { BookmarkIcon, BookmarkSolidIcon, CopyIcon, ShieldAlertIcon } from './Icons';

export interface QuranVerseCardProps {
  surah: SurahMetadata;
  verses: AyahRecord[];
  isFavoritedMap: Record<string, boolean>;
  onToggleFavorite: (verse: AyahRecord, surah: SurahMetadata) => void;
  onCopyVerse: (verse: AyahRecord, surah: SurahMetadata) => void;
  language?: 'ar' | 'en';
}

export const QuranVerseCard: React.FC<QuranVerseCardProps> = ({
  surah,
  verses,
  isFavoritedMap,
  onToggleFavorite,
  onCopyVerse,
  language = 'ar'
}) => {
  const isMeccan = surah.revelationType === 'Meccan';
  const revelationLabel = language === 'ar'
    ? (isMeccan ? 'مكية' : 'مدنية')
    : (isMeccan ? 'Meccan' : 'Medinan');

  return (
    <div className="quran-verse-card">
      <div className="verse-card-header">
        <div className="surah-badge-group">
          <span className="surah-pill">
            {language === 'ar' ? `سورة ${surah.nameAr}` : `Surah ${surah.nameEn}`}
          </span>
          <span className="surah-revelation-tag">
            {language === 'ar' ? `رقم ${surah.id}` : `No. ${surah.id}`} • {revelationLabel}
          </span>
        </div>
        <small style={{ color: 'var(--color-text-muted)', fontSize: '0.75rem' }}>
          {language === 'ar' ? `${surah.totalVerses} آية` : `${surah.totalVerses} verses`}
        </small>
      </div>

      <div className="verse-scripture-container">
        {verses.map((verse) => {
          const verseKey = `${verse.surahId}:${verse.verseNumber}`;
          const isFav = !!isFavoritedMap[verseKey];

          // For decorative display: if verse 1 has prepended Basmala (Surahs 2-114 except 9),
          // we can show Bismillah separately or use textUthmani directly.
          // Tanzil canonical text is verbatim in verse.textUthmani.
          return (
            <div key={verse.id} className="verse-item-display">
              <div className="verse-uthmani-text">
                {verse.textUthmani}
                <span className="ayah-medallion" aria-label={`الآية ${verse.verseNumber}`}>
                  {verse.verseNumber}
                </span>
              </div>

              <div className="verse-actions-bar">
                <button
                  type="button"
                  className={`btn-action-pill ${isFav ? 'favorited' : ''}`}
                  onClick={() => onToggleFavorite(verse, surah)}
                  title={isFav ? (language === 'ar' ? 'إزالة من المفضلة' : 'Remove favorite') : (language === 'ar' ? 'حفظ في المفضلة' : 'Add to favorites')}
                >
                  {isFav ? <BookmarkSolidIcon size={16} /> : <BookmarkIcon size={16} />}
                  <span>{isFav ? (language === 'ar' ? 'محفوظة' : 'Saved') : (language === 'ar' ? 'حفظ' : 'Save')}</span>
                </button>

                <button
                  type="button"
                  className="btn-action-pill"
                  onClick={() => onCopyVerse(verse, surah)}
                  title={language === 'ar' ? 'نسخ الآية' : 'Copy verse'}
                >
                  <CopyIcon size={16} />
                  <span>{language === 'ar' ? 'نسخ' : 'Copy'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Tafsir Licensing Gate & Scholarly Transparency Notice */}
      <div className="tafsir-quarantine-banner">
        <ShieldAlertIcon size={20} />
        <div>
          <strong>
            {language === 'ar'
              ? 'بيان الأمانة العلمية وبوابة تراخيص التفسير (Tafsir Licensing Gate):'
              : 'Scholarly Integrity & Tafsir Licensing Gate Notice:'}
          </strong>
          <span>
            {language === 'ar'
              ? 'المصادر التفسيرية (ابن كثير، القرطبي، الطبري) قيد تدقيق حقوق النسخ الرقمية والتثبت من تراخيص التوزيع (BLOCKED / Quarantined). يلتزم التطبيق بعرض النص القرآني الموثق حرفياً فقط دون أي استنباط أو توليد اصطناعي.'
              : 'Scholarly Tafsir sources (Ibn Kathir, Al-Qurtubi, Al-Tabari) are legally quarantined pending verified digital redistribution licenses. Tadabbur displays verified scripture only and strictly avoids artificial text generation.'}
          </span>
        </div>
      </div>
    </div>
  );
};
