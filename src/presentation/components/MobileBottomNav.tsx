import React from 'react';
import {
  BookOpenIcon,
  LayersIcon,
  MessageSquareIcon,
  BookmarkIcon
} from './Icons';
import { PrimaryView } from './AppHeader';

export interface MobileBottomNavProps {
  currentView: PrimaryView;
  onSelectView: (view: PrimaryView) => void;
  language?: 'ar' | 'en';
}

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  currentView,
  onSelectView,
  language = 'ar'
}) => {
  const isAr = language === 'ar';

  const navItems: { id: PrimaryView; labelAr: string; labelEn: string; icon: React.FC<{ size?: number }> }[] = [
    {
      id: 'quran',
      labelAr: 'المصحف',
      labelEn: 'Quran',
      icon: BookOpenIcon
    },
    {
      id: 'tafsir',
      labelAr: 'التفسير',
      labelEn: 'Tafsir',
      icon: LayersIcon
    },
    {
      id: 'chat',
      labelAr: 'المساعد',
      labelEn: 'Assistant',
      icon: MessageSquareIcon
    },
    {
      id: 'favorites',
      labelAr: 'المحفوظات',
      labelEn: 'Bookmarks',
      icon: BookmarkIcon
    }
  ];

  return (
    <nav className="mobile-bottom-nav" aria-label={isAr ? 'التنقل الرئيسي للجوال' : 'Mobile Navigation'}>
      <div className="mobile-bottom-nav-inner">
        {navItems.map((item) => {
          const isActive = currentView === item.id;
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`mobile-nav-btn ${isActive ? 'active' : ''}`}
              onClick={() => onSelectView(item.id)}
              aria-pressed={isActive}
              aria-current={isActive ? 'page' : undefined}
              aria-label={isAr ? item.labelAr : item.labelEn}
            >
              <span className="mobile-nav-icon-pill">
                <Icon size={20} />
              </span>
              <span className="mobile-nav-label">
                {isAr ? item.labelAr : item.labelEn}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
