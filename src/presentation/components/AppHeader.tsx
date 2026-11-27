import React from 'react';
import {
  RubElHizbIcon,
  BookOpenIcon,
  LayersIcon,
  MessageSquareIcon,
  BookmarkIcon,
  SunIcon,
  MoonIcon,
  InfoIcon,
  SettingsIcon,
  DatabaseIcon,
  MenuIcon
} from './Icons';

export type PrimaryView = 'quran' | 'tafsir' | 'chat' | 'favorites';

export interface AppHeaderProps {
  currentView: PrimaryView;
  onSelectView: (view: PrimaryView) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenAbout: () => void;
  onOpenSettings: () => void;
  onOpenSources: () => void;
  onOpenMobileMenu: () => void;
  language?: 'ar' | 'en';
}

export const AppHeader: React.FC<AppHeaderProps> = ({
  currentView,
  onSelectView,
  theme,
  onToggleTheme,
  onOpenAbout,
  onOpenSettings,
  onOpenSources,
  onOpenMobileMenu,
  language = 'ar'
}) => {
  const isAr = language === 'ar';

  const navItems: { id: PrimaryView; labelAr: string; labelEn: string; icon: React.FC<{ size?: number }> }[] = [
    { id: 'quran', labelAr: 'المصحف', labelEn: 'Quran', icon: BookOpenIcon },
    { id: 'tafsir', labelAr: 'التفسير', labelEn: 'Tafsir', icon: LayersIcon },
    { id: 'chat', labelAr: 'المساعد', labelEn: 'Assistant', icon: MessageSquareIcon },
    { id: 'favorites', labelAr: 'المحفوظات', labelEn: 'Bookmarks', icon: BookmarkIcon }
  ];

  return (
    <header className="app-header" role="banner">
      <div className="app-header-inner">
        {/* Brand Group (Semantic 44px+ button target) */}
        <button
          type="button"
          className="header-brand-group"
          onClick={() => onSelectView('quran')}
          aria-label="Tadabbur Home"
        >
          <span className="header-brand-emblem">
            <RubElHizbIcon size={26} color="var(--color-primary)" />
          </span>
          <span className="header-brand-text">
            <span className="brand-name-ar">تَدَبُّر</span>
            <span className="brand-name-en">TADABBUR</span>
          </span>
        </button>

        {/* Primary Desktop Navigation Bar */}
        <nav className="desktop-primary-nav" aria-label="Main Navigation">
          <div className="nav-pill-container">
            {navItems.map((item) => {
              const isActive = currentView === item.id;
              const Icon = item.icon;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-destination-btn ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectView(item.id)}
                  aria-pressed={isActive}
                >
                  <Icon size={17} />
                  <span>{isAr ? item.labelAr : item.labelEn}</span>
                  {isActive && <div className="active-glow-indicator" />}
                </button>
              );
            })}
          </div>
        </nav>

        {/* Secondary Header Utilities */}
        <div className="header-utilities-group">
          {/* Sources Quick Access Pill (Desktop) */}
          <button
            type="button"
            className="header-util-pill sources-pill"
            onClick={onOpenSources}
            title={isAr ? 'إدارة مصادر التفسير وحزم الأوفلاين' : 'Tafsir Offline Packages'}
            aria-label={isAr ? 'مصادر التفسير' : 'Tafsir Sources'}
          >
            <DatabaseIcon size={15} />
            <span className="pill-text">{isAr ? 'مصادر التفسير' : 'Sources'}</span>
            <span className="pill-badge-dot" aria-hidden="true" />
          </button>

          {/* Compact Sources Trigger (Mobile <= 860px) */}
          <button
            type="button"
            className="btn-util-icon mobile-sources-btn"
            onClick={onOpenSources}
            title={isAr ? 'مصادر التفسير والتوثيق' : 'Tafsir Sources'}
            aria-label={isAr ? 'مصادر التفسير' : 'Tafsir Sources'}
          >
            <DatabaseIcon size={18} />
            <span className="mobile-source-dot" aria-hidden="true" />
          </button>

          {/* Theme Toggle */}
          <button
            type="button"
            className="btn-util-icon"
            onClick={onToggleTheme}
            title={theme === 'light' ? (isAr ? 'التبديل للمظهر الداكن' : 'Switch to Dark Mode') : (isAr ? 'التبديل للمظهر الفاتح' : 'Switch to Light Mode')}
            aria-label="Toggle Theme"
          >
            {theme === 'light' ? <MoonIcon size={18} /> : <SunIcon size={18} />}
          </button>

          {/* Desktop Settings & About (moved into More Drawer on <= 860px to keep mobile header uncluttered) */}
          <button
            type="button"
            className="btn-util-icon desktop-only-util"
            onClick={onOpenSettings}
            title={isAr ? 'الإعدادات والخطوط' : 'Settings'}
            aria-label="Open Settings"
          >
            <SettingsIcon size={18} />
          </button>

          <button
            type="button"
            className="btn-util-icon desktop-only-util"
            onClick={onOpenAbout}
            title={isAr ? 'عن تَدَبُّر والمنهجية' : 'About Tadabbur'}
            aria-label="About Application"
          >
            <InfoIcon size={18} />
          </button>

          {/* Mobile Secondary Menu Hamburger */}
          <button
            type="button"
            className="btn-util-icon mobile-menu-trigger"
            onClick={onOpenMobileMenu}
            title={isAr ? 'المزيد والإعدادات' : 'More & Settings'}
            aria-label={isAr ? 'فتح القائمة الإضافية' : 'Open menu'}
          >
            <MenuIcon size={20} />
          </button>
        </div>
      </div>
    </header>
  );
};
