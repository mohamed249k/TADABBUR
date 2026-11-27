import React from 'react';
import {
  RubElHizbIcon,
  XIcon,
  DatabaseIcon,
  SettingsIcon,
  InfoIcon,
  SunIcon,
  MoonIcon,
  MessageSquareIcon,
  TrashIcon,
  PlusIcon
} from './Icons';
import { Conversation } from '../../domain/conversation';

export interface SecondaryMenuDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSources: () => void;
  onOpenSettings: () => void;
  onOpenAbout: () => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  language?: 'ar' | 'en';
  // Conversation drawer integration
  conversations?: Conversation[];
  activeConversationId?: string | null;
  onSelectConversation?: (id: string) => void;
  onNewChat?: () => void;
  onDeleteConversation?: (id: string, e: React.MouseEvent) => void;
}

export const SecondaryMenuDrawer: React.FC<SecondaryMenuDrawerProps> = ({
  isOpen,
  onClose,
  onOpenSources,
  onOpenSettings,
  onOpenAbout,
  theme,
  onToggleTheme,
  language = 'ar',
  conversations = [],
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation
}) => {
  const isAr = language === 'ar';

  if (!isOpen) return null;

  return (
    <>
      <div className="drawer-backdrop" onClick={onClose} aria-hidden="true" />
      <aside className="secondary-drawer-panel" role="dialog" aria-modal="true" aria-labelledby="secondary-drawer-title">
        {/* Drawer Header */}
        <div className="drawer-header">
          <div className="drawer-brand">
            <RubElHizbIcon size={24} color="var(--color-primary)" />
            <div className="drawer-title-group">
              <span id="secondary-drawer-title" className="drawer-title-ar">تَدَبُّر</span>
              <span className="drawer-subline">TADABBUR</span>
            </div>
          </div>
          <button
            type="button"
            className="btn-util-icon"
            onClick={onClose}
            aria-label="Close menu"
          >
            <XIcon size={18} />
          </button>
        </div>

        {/* Navigation Sections */}
        <div className="drawer-body-scroll">
          <div className="drawer-section">
            <span className="drawer-section-heading">
              {isAr ? 'الأدوات والإعدادات' : 'Utilities & Settings'}
            </span>

            <button
              type="button"
              className="drawer-nav-item"
              onClick={() => {
                onClose();
                onOpenSources();
              }}
            >
              <div className="drawer-item-icon">
                <DatabaseIcon size={18} />
              </div>
              <div className="drawer-item-content">
                <span className="drawer-item-title">{isAr ? 'مصادر التفسير وحزم الأوفلاين' : 'Tafsir Packages'}</span>
                <span className="drawer-item-desc">{isAr ? 'إدارة الميسّر وابن كثير والتخزين المحلي' : 'Manage local packages & storage'}</span>
              </div>
            </button>

            <button
              type="button"
              className="drawer-nav-item"
              onClick={() => {
                onClose();
                onOpenSettings();
              }}
            >
              <div className="drawer-item-icon">
                <SettingsIcon size={18} />
              </div>
              <div className="drawer-item-content">
                <span className="drawer-item-title">{isAr ? 'الإعدادات والخطوط' : 'Settings'}</span>
                <span className="drawer-item-desc">{isAr ? 'حجم الخط، المظهر، وحركة الواجهة' : 'Font size, theme & motion'}</span>
              </div>
            </button>

            <button
              type="button"
              className="drawer-nav-item"
              onClick={() => {
                onClose();
                onOpenAbout();
              }}
            >
              <div className="drawer-item-icon">
                <InfoIcon size={18} />
              </div>
              <div className="drawer-item-content">
                <span className="drawer-item-title">{isAr ? 'عن التطبيق والمنهجية' : 'About Tadabbur'}</span>
                <span className="drawer-item-desc">{isAr ? 'الأهداف، الأمانة العلمية، والتوثيق' : 'Project charter & verification'}</span>
              </div>
            </button>

            <button
              type="button"
              className="drawer-nav-item"
              onClick={onToggleTheme}
            >
              <div className="drawer-item-icon">
                {theme === 'light' ? <MoonIcon size={18} /> : <SunIcon size={18} />}
              </div>
              <div className="drawer-item-content">
                <span className="drawer-item-title">
                  {theme === 'light' ? (isAr ? 'تفعيل المظهر الداكن (الليل)' : 'Dark Mode') : (isAr ? 'تفعيل المظهر الفاتح (الفجر)' : 'Light Mode')}
                </span>
                <span className="drawer-item-desc">{isAr ? 'راحة العين أثناء القراءة ليلاً' : 'Optimum contrast for night reading'}</span>
              </div>
            </button>
          </div>

          {/* Conversations Section (when conversations exist) */}
          {conversations.length > 0 && onSelectConversation && (
            <div className="drawer-section">
              <div className="drawer-section-header-flex">
                <span className="drawer-section-heading">
                  {isAr ? 'سِجل المحادثات' : 'Conversations'}
                </span>
                {onNewChat && (
                  <button
                    type="button"
                    className="btn-new-chat-tiny"
                    onClick={() => {
                      onClose();
                      onNewChat();
                    }}
                  >
                    <PlusIcon size={14} />
                    <span>{isAr ? 'جديدة' : 'New'}</span>
                  </button>
                )}
              </div>

              <div className="drawer-conv-list">
                {conversations.map((c) => {
                  const isActive = activeConversationId === c.id;
                  return (
                    <div
                      key={c.id}
                      className={`drawer-conv-row ${isActive ? 'active' : ''}`}
                    >
                      <button
                        type="button"
                        className="drawer-conv-select-btn"
                        onClick={() => {
                          onClose();
                          onSelectConversation(c.id);
                        }}
                      >
                        <MessageSquareIcon size={15} />
                        <span className="drawer-conv-title">{c.title}</span>
                      </button>
                      {onDeleteConversation && (
                        <button
                          type="button"
                          className="btn-del-conv-tiny"
                          onClick={(e) => onDeleteConversation(c.id, e)}
                          title={isAr ? 'حذف المحادثة' : 'Delete conversation'}
                          aria-label={isAr ? `حذف ${c.title}` : `Delete ${c.title}`}
                        >
                          <TrashIcon size={14} />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Charitable Purpose Banner */}
          <div className="drawer-charity-card">
            <span className="charity-badge">{isAr ? 'مشروع صدقة جارية' : 'Sadaqah Jariyah'}</span>
            <p className="charity-text">
              {isAr
                ? '«تَدَبُّر» مبادرة تقنية غير ربحية لتقريب معاني القرآن الكريم للمسلمين.'
                : 'Tadabbur is an ongoing charitable initiative dedicated to Quranic understanding.'}
            </p>
            <span className="charity-dev">{isAr ? 'إعداد وتطوير: محمد كرم إبراهيم' : 'By Mohamed Karam Ibrahim'}</span>
          </div>
        </div>
      </aside>
    </>
  );
};
