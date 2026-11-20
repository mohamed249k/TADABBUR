import React from 'react';
import { Conversation } from '../../domain/conversation';
import {
  RubElHizbIcon,
  PlusIcon,
  MessageSquareIcon,
  BookOpenIcon,
  BookmarkIcon,
  ShieldAlertIcon,
  SettingsIcon,
  InfoIcon,
  TrashIcon,
  XIcon
} from './Icons';

export interface SidebarProps {
  currentView: 'chat' | 'browse' | 'favorites' | 'tafsir-sources' | 'settings';
  onSelectView: (view: 'chat' | 'browse' | 'favorites' | 'tafsir-sources' | 'settings') => void;
  conversations: Conversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onDeleteConversation: (id: string, e: React.MouseEvent) => void;
  onOpenAbout: () => void;
  isOpen: boolean;
  onCloseMobile: () => void;
  language?: 'ar' | 'en';
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentView,
  onSelectView,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onDeleteConversation,
  onOpenAbout,
  isOpen,
  onCloseMobile,
  language = 'ar'
}) => {
  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && <div className="sidebar-overlay" onClick={onCloseMobile} />}

      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-wrapper" onClick={() => onSelectView('chat')}>
            <div className="brand-icon">
              <RubElHizbIcon size={30} color="var(--color-accent)" />
            </div>
            <div className="brand-title-group">
              <h1>تَدَبُّر</h1>
              <small>TADABBUR</small>
            </div>
          </div>

          <button
            type="button"
            className="btn-icon"
            onClick={onCloseMobile}
            style={{ display: 'none' }} /* will be shown on mobile via CSS media query */
            aria-label="Close sidebar"
          >
            <XIcon size={18} />
          </button>
        </div>

        <button type="button" className="btn-new-chat" onClick={onNewChat}>
          <PlusIcon size={18} />
          <span>{language === 'ar' ? 'محادثة جديدة' : 'New Chat'}</span>
        </button>

        {/* Navigation items */}
        <nav className="sidebar-nav">
          <button
            type="button"
            className={`nav-link ${currentView === 'chat' ? 'active' : ''}`}
            onClick={() => onSelectView('chat')}
          >
            <div className="nav-link-icon">
              <MessageSquareIcon size={18} />
            </div>
            <span>{language === 'ar' ? 'المحادثة' : 'Chat Assistant'}</span>
          </button>

          <button
            type="button"
            className={`nav-link ${currentView === 'browse' ? 'active' : ''}`}
            onClick={() => onSelectView('browse')}
          >
            <div className="nav-link-icon">
              <BookOpenIcon size={18} />
            </div>
            <span>{language === 'ar' ? 'تصفح المصحف' : 'Browse Quran'}</span>
          </button>

          <button
            type="button"
            className={`nav-link ${currentView === 'favorites' ? 'active' : ''}`}
            onClick={() => onSelectView('favorites')}
          >
            <div className="nav-link-icon">
              <BookmarkIcon size={18} />
            </div>
            <span>{language === 'ar' ? 'المفضلة' : 'Bookmarks'}</span>
          </button>

          <button
            type="button"
            className={`nav-link ${currentView === 'tafsir-sources' ? 'active' : ''}`}
            onClick={() => onSelectView('tafsir-sources')}
          >
            <div className="nav-link-icon">
              <ShieldAlertIcon size={18} />
            </div>
            <span>{language === 'ar' ? 'مصادر التفسير' : 'Tafsir Sources'}</span>
          </button>

          <button
            type="button"
            className={`nav-link ${currentView === 'settings' ? 'active' : ''}`}
            onClick={() => onSelectView('settings')}
          >
            <div className="nav-link-icon">
              <SettingsIcon size={18} />
            </div>
            <span>{language === 'ar' ? 'الإعدادات' : 'Settings'}</span>
          </button>

          <button
            type="button"
            className="nav-link"
            onClick={onOpenAbout}
          >
            <div className="nav-link-icon">
              <InfoIcon size={18} />
            </div>
            <span>{language === 'ar' ? 'عن التطبيق' : 'About'}</span>
          </button>
        </nav>

        {/* Conversation History */}
        <div className="conversation-section">
          <div className="section-label">
            {language === 'ar' ? 'سجل المحادثات' : 'Recent Conversations'}
          </div>

          {conversations.length === 0 ? (
            <div style={{ padding: '0.5rem', color: 'var(--color-text-muted)', fontSize: '0.8rem' }}>
              {language === 'ar' ? 'لا توجد محادثات سابقة' : 'No previous chats'}
            </div>
          ) : (
            conversations.map((conv) => {
              const isActive = conv.id === activeConversationId;
              return (
                <div
                  key={conv.id}
                  className={`conv-item ${isActive ? 'active' : ''}`}
                  onClick={() => onSelectConversation(conv.id)}
                >
                  <span className="conv-title" title={conv.title}>
                    {conv.title}
                  </span>
                  <button
                    type="button"
                    className="btn-del-conv"
                    title={language === 'ar' ? 'حذف المحادثة' : 'Delete conversation'}
                    onClick={(e) => onDeleteConversation(conv.id, e)}
                  >
                    <TrashIcon size={14} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div className="sidebar-footer">
          <div className="tanzil-status-badge">
            <span className="status-dot" />
            <span>
              {language === 'ar'
                ? 'المصحف الشريف: 6,236 آية (نشط محلياً)'
                : 'Quran: 6,236 Verses (Local Offline)'}
            </span>
          </div>
          <div>تَدَبُّر v1.0.0 • Tanzil Uthmani v1.1</div>
        </div>
      </aside>
    </>
  );
};
