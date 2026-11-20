import React from 'react';
import { AppSettings } from '../../domain/settings';
import { SettingsIcon, MoonIcon, SunIcon, TrashIcon } from './Icons';

export interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (newSettings: AppSettings) => void;
  onClearHistory: () => void;
  onResetDatabase: () => void;
  storageStats: {
    surahsCount: number;
    ayahsCount: number;
    conversationsCount: number;
    favoritesCount: number;
  };
  language?: 'ar' | 'en';
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onClearHistory,
  onResetDatabase,
  storageStats,
  language = 'ar'
}) => {
  return (
    <div className="view-container">
      <div className="view-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
          <SettingsIcon size={26} />
          <div>
            <h2 className="view-card-title" style={{ margin: 0 }}>
              {language === 'ar' ? 'الإعدادات والتفضيلات' : 'Settings & Preferences'}
            </h2>
            <p className="view-card-subtitle" style={{ margin: 0 }}>
              {language === 'ar'
                ? 'تخصيص المظهر وخط المصحف وإدارة التخزين المحلي'
                : 'Customize appearance, scripture typography, and local storage'}
            </p>
          </div>
        </div>
      </div>

      <div className="view-card">
        <div className="settings-list">
          {/* Theme Setting */}
          <div className="settings-row">
            <div className="settings-info">
              <h4>{language === 'ar' ? 'المظهر (السمة)' : 'Theme Mode'}</h4>
              <p>{language === 'ar' ? 'التبديل بين المظهر الفاتح والداكن المريح للعين' : 'Switch between light and dark modes'}</p>
            </div>
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${settings.theme === 'light' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
              >
                <SunIcon size={14} />
                <span>{language === 'ar' ? 'فاتح' : 'Light'}</span>
              </button>
              <button
                type="button"
                className={`segmented-btn ${settings.theme === 'dark' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
              >
                <MoonIcon size={14} />
                <span>{language === 'ar' ? 'داكن' : 'Dark'}</span>
              </button>
            </div>
          </div>

          {/* Language Setting */}
          <div className="settings-row">
            <div className="settings-info">
              <h4>{language === 'ar' ? 'لغة الواجهة والتوجيه' : 'Interface Language'}</h4>
              <p>{language === 'ar' ? 'العربية (RTL من اليمين لليسار) أو English (LTR)' : 'Arabic (RTL) or English (LTR)'}</p>
            </div>
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${settings.language === 'ar' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, language: 'ar' })}
              >
                العربية
              </button>
              <button
                type="button"
                className={`segmented-btn ${settings.language === 'en' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, language: 'en' })}
              >
                English
              </button>
            </div>
          </div>

          {/* Quran Font Size Setting */}
          <div className="settings-row">
            <div className="settings-info">
              <h4>{language === 'ar' ? 'حجم خط المصحف الشريف' : 'Quran Scripture Font Size'}</h4>
              <p>{language === 'ar' ? 'التحكم في حجم الآيات الكريمة بالرسم العثماني' : 'Adjust Uthmani scripture reading size'}</p>
            </div>
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${settings.quranFontSize === 'normal' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, quranFontSize: 'normal' })}
              >
                {language === 'ar' ? 'عادي' : 'Normal'}
              </button>
              <button
                type="button"
                className={`segmented-btn ${settings.quranFontSize === 'large' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, quranFontSize: 'large' })}
              >
                {language === 'ar' ? 'كبير' : 'Large'}
              </button>
              <button
                type="button"
                className={`segmented-btn ${settings.quranFontSize === 'xlarge' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, quranFontSize: 'xlarge' })}
              >
                {language === 'ar' ? 'كبير جداً' : 'X-Large'}
              </button>
            </div>
          </div>

          {/* Reduced Motion */}
          <div className="settings-row">
            <div className="settings-info">
              <h4>{language === 'ar' ? 'تقليل الحركة والانتقالات (Reduced Motion)' : 'Reduced Motion'}</h4>
              <p>{language === 'ar' ? 'تعطيل الحركات البصرية والانتقالات لتسهيل التصفح' : 'Disable animations and transitions'}</p>
            </div>
            <div className="segmented-control">
              <button
                type="button"
                className={`segmented-btn ${!settings.reducedMotion ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, reducedMotion: false })}
              >
                {language === 'ar' ? 'مفعّل' : 'Enabled'}
              </button>
              <button
                type="button"
                className={`segmented-btn ${settings.reducedMotion ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ ...settings, reducedMotion: true })}
              >
                {language === 'ar' ? 'معطّل' : 'Disabled'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Storage & Data Management Card */}
      <div className="view-card">
        <h3 className="view-card-title">
          {language === 'ar' ? 'إحصائيات وإدارة البيانات المحلية (IndexedDB)' : 'Local Storage Management'}
        </h3>
        <p className="view-card-subtitle">
          {language === 'ar'
            ? 'جميع البيانات محفوظة في متصفحك بشكل محلي وتعمل 100% بدون إنترنت'
            : 'All data is stored locally in your browser and functions 100% offline'}
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
          gap: '0.75rem',
          marginBottom: '1.25rem'
        }}>
          <div style={{ backgroundColor: 'var(--color-bg-secondary)', padding: '0.75rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary)' }}>{storageStats.surahsCount}</div>
            <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>{language === 'ar' ? 'سور القرآن' : 'Surahs'}</small>
          </div>
          <div style={{ backgroundColor: 'var(--color-bg-secondary)', padding: '0.75rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary)' }}>{storageStats.ayahsCount.toLocaleString()}</div>
            <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>{language === 'ar' ? 'الآيات الكريمة' : 'Ayahs'}</small>
          </div>
          <div style={{ backgroundColor: 'var(--color-bg-secondary)', padding: '0.75rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary)' }}>{storageStats.conversationsCount}</div>
            <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>{language === 'ar' ? 'المحادثات' : 'Chats'}</small>
          </div>
          <div style={{ backgroundColor: 'var(--color-bg-secondary)', padding: '0.75rem', borderRadius: 'var(--radius-md)', textAlign: 'center' }}>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary)' }}>{storageStats.favoritesCount}</div>
            <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.75rem' }}>{language === 'ar' ? 'المفضلة' : 'Favorites'}</small>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn-danger"
            onClick={onClearHistory}
            style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
          >
            <TrashIcon size={16} />
            <span>{language === 'ar' ? 'مسح سجل المحادثات' : 'Clear Chat History'}</span>
          </button>

          <button
            type="button"
            className="btn-secondary"
            onClick={onResetDatabase}
          >
            {language === 'ar' ? 'إعادة فحص وتهيئة التخزين المحلي' : 'Re-verify Database'}
          </button>
        </div>
      </div>
    </div>
  );
};
