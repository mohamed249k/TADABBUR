import React, { useState } from 'react';
import { AppSettings } from '../../domain/settings';
import { SettingsIcon, MoonIcon, SunIcon, TrashIcon, XIcon, CheckIcon, DatabaseIcon } from './Icons';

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
  onClose?: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  onClearHistory,
  onResetDatabase,
  storageStats,
  language = 'ar',
  onClose
}) => {
  const isAr = language === 'ar';
  const [confirmClear, setConfirmClear] = useState<boolean>(false);

  return (
    <div className="view-container settings-view-container">
      {/* Header */}
      <div className="view-card modal-head-card">
        <div className="modal-head-row">
          <div className="modal-head-title-wrap">
            <span className="modal-head-icon" aria-hidden="true">
              <SettingsIcon size={22} />
            </span>
            <div>
              <h2 id="settings-modal-title" className="view-card-title">
                {isAr ? 'الإعدادات والتفضيلات' : 'Settings & Preferences'}
              </h2>
              <p className="view-card-subtitle">
                {isAr
                  ? 'تخصيص القراءة والخطوط والمظهر وإدارة التخزين المحلي'
                  : 'Customize reading experience, appearance, typography, and storage'}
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

      {/* Primary Preferences Card */}
      <div className="view-card settings-card">
        <div className="settings-list">
          {/* 1. Theme Setting */}
          <div className="settings-row">
            <div className="settings-info">
              <div className="settings-label">{isAr ? 'المظهر (السمة)' : 'Theme Mode'}</div>
              <div className="settings-subtext">
                {isAr ? 'التبديل بين وضع النهار الوضاح ووضع الليل المريح' : 'Switch between light paper and dark basalt modes'}
              </div>
            </div>
            <div className="settings-control-wrap">
              <div className="segmented-control" role="group" aria-label="Theme mode selector">
                <button
                  type="button"
                  className={`segmented-btn ${settings.theme === 'light' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, theme: 'light' })}
                  aria-pressed={settings.theme === 'light'}
                >
                  <SunIcon size={15} />
                  <span>{isAr ? 'فاتح' : 'Light'}</span>
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${settings.theme === 'dark' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, theme: 'dark' })}
                  aria-pressed={settings.theme === 'dark'}
                >
                  <MoonIcon size={15} />
                  <span>{isAr ? 'داكن' : 'Dark'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 2. Language Setting */}
          <div className="settings-row">
            <div className="settings-info">
              <div className="settings-label">{isAr ? 'لغة الواجهة والاتجاه' : 'Interface Language'}</div>
              <div className="settings-subtext">
                {isAr ? 'اللغة العربية (RTL) أو اللغة الإنجليزية (LTR)' : 'Arabic (RTL native) or English (LTR)'}
              </div>
            </div>
            <div className="settings-control-wrap">
              <div className="segmented-control" role="group" aria-label="Language selector">
                <button
                  type="button"
                  className={`segmented-btn ${settings.language === 'ar' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, language: 'ar' })}
                  aria-pressed={settings.language === 'ar'}
                >
                  <span>العربية</span>
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${settings.language === 'en' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, language: 'en' })}
                  aria-pressed={settings.language === 'en'}
                >
                  <span>English</span>
                </button>
              </div>
            </div>
          </div>

          {/* 3. Quran Font Size Setting */}
          <div className="settings-row">
            <div className="settings-info">
              <div className="settings-label">{isAr ? 'حجم خط المصحف الشريف' : 'Quran Scripture Font Size'}</div>
              <div className="settings-subtext">
                {isAr ? 'ضبط حجم الآيات بالرسم العثماني للقراءة المريحة' : 'Adjust Uthmani scripture reading size'}
              </div>
            </div>
            <div className="settings-control-wrap">
              <div className="segmented-control font-size-control" role="group" aria-label="Quran font size selector">
                <button
                  type="button"
                  className={`segmented-btn ${settings.quranFontSize === 'normal' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, quranFontSize: 'normal' })}
                  aria-pressed={settings.quranFontSize === 'normal'}
                >
                  <span>{isAr ? 'عادي' : 'Normal'}</span>
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${settings.quranFontSize === 'large' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, quranFontSize: 'large' })}
                  aria-pressed={settings.quranFontSize === 'large'}
                >
                  <span>{isAr ? 'كبير' : 'Large'}</span>
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${settings.quranFontSize === 'xlarge' ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, quranFontSize: 'xlarge' })}
                  aria-pressed={settings.quranFontSize === 'xlarge'}
                >
                  <span>{isAr ? 'كبير جداً' : 'X-Large'}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4. Reduced Motion Setting */}
          <div className="settings-row">
            <div className="settings-info">
              <div className="settings-label">{isAr ? 'الحركة والانتقالات' : 'Motion & Transitions'}</div>
              <div className="settings-subtext">
                {isAr ? 'تخفيف المؤثرات والانتقالات البصرية عند الرغبة' : 'Enable subtle transitions or reduce motion'}
              </div>
            </div>
            <div className="settings-control-wrap">
              <div className="segmented-control" role="group" aria-label="Reduced motion selector">
                <button
                  type="button"
                  className={`segmented-btn ${!settings.reducedMotion ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, reducedMotion: false })}
                  aria-pressed={!settings.reducedMotion}
                >
                  <span>{isAr ? 'قياسية' : 'Standard'}</span>
                </button>
                <button
                  type="button"
                  className={`segmented-btn ${settings.reducedMotion ? 'active' : ''}`}
                  onClick={() => onUpdateSettings({ ...settings, reducedMotion: true })}
                  aria-pressed={settings.reducedMotion}
                >
                  <span>{isAr ? 'تقليل الحركة' : 'Reduced'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Storage & Data Management Card */}
      <div className="view-card settings-card">
        <div className="settings-storage-head">
          <span className="modal-head-icon" aria-hidden="true">
            <DatabaseIcon size={20} />
          </span>
          <h3 className="view-card-title">
            {isAr ? 'البيانات المحلية (IndexedDB)' : 'Local Storage & Data Management'}
          </h3>
        </div>
        <p className="view-card-subtitle" style={{ marginBottom: '1rem' }}>
          {isAr
            ? 'جميع البيانات محفوظة محلياً على جهازك وتعمل بالكامل دون إنترنت'
            : 'All data is stored locally in your browser and works 100% offline'}
        </p>

        <div className="settings-stats-grid">
          <div className="stat-box">
            <div className="stat-number">{storageStats.surahsCount}</div>
            <div className="stat-caption">{isAr ? 'سور القرآن' : 'Surahs'}</div>
          </div>
          <div className="stat-box">
            <div className="stat-number">{storageStats.ayahsCount.toLocaleString()}</div>
            <div className="stat-caption">{isAr ? 'الآيات الكريمة' : 'Ayahs'}</div>
          </div>
          <div className="stat-box">
            <div className="stat-number">{storageStats.conversationsCount}</div>
            <div className="stat-caption">{isAr ? 'المحادثات' : 'Chats'}</div>
          </div>
          <div className="stat-box">
            <div className="stat-number">{storageStats.favoritesCount}</div>
            <div className="stat-caption">{isAr ? 'المحفوظات' : 'Saved'}</div>
          </div>
        </div>

        <div className="settings-actions-row">
          {confirmClear ? (
            <div className="settings-confirm-clear">
              <span className="confirm-clear-text">
                {isAr ? 'هل أنت متأكد من مسح جميع محادثات المساعد؟' : 'Confirm clearing all chat conversations?'}
              </span>
              <button
                type="button"
                className="btn-danger settings-action-btn"
                onClick={() => {
                  onClearHistory();
                  setConfirmClear(false);
                }}
              >
                {isAr ? 'نعم، امسح المحادثات' : 'Yes, Delete All'}
              </button>
              <button
                type="button"
                className="btn-secondary settings-action-btn"
                onClick={() => setConfirmClear(false)}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn-danger-outline settings-action-btn"
              onClick={() => setConfirmClear(true)}
            >
              <TrashIcon size={16} />
              <span>{isAr ? 'مسح سجل المحادثات' : 'Clear Chat History'}</span>
            </button>
          )}

          <button
            type="button"
            className="btn-secondary settings-action-btn"
            onClick={onResetDatabase}
          >
            <CheckIcon size={16} />
            <span>{isAr ? 'إعادة فحص وتهيئة التخزين المحلي' : 'Re-verify Database'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
