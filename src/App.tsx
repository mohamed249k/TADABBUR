import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { IndexedDBQuranRepository } from './infrastructure/repositories/IndexedDBQuranRepository';
import { IndexedDBConversationRepository } from './infrastructure/repositories/IndexedDBConversationRepository';
import { IndexedDBFavoritesRepository } from './infrastructure/repositories/IndexedDBFavoritesRepository';
import { IndexedDBSettingsRepository } from './infrastructure/repositories/IndexedDBSettingsRepository';
import { QuranRetrievalEngine } from './core/retrieval/QuranRetrievalEngine';
import { ConversationalEngine } from './core/assistant/ConversationalEngine';
import { SURAHS_METADATA } from './core/quran/surahs';
import { AyahRecord, SurahMetadata } from './domain/models';
import { Conversation, ChatMessage } from './domain/conversation';
import { AppSettings, DEFAULT_SETTINGS, FavoriteVerse } from './domain/settings';
import { registerServiceWorker } from './pwa/registerServiceWorker';

import { Sidebar } from './presentation/components/Sidebar';
import { ChatView } from './presentation/components/ChatView';
import { QuranBrowserView } from './presentation/components/QuranBrowserView';
import { FavoritesView } from './presentation/components/FavoritesView';
import { TafsirSourcesView } from './presentation/components/TafsirSourcesView';
import { SettingsView } from './presentation/components/SettingsView';
import { AboutModal } from './presentation/components/AboutModal';
import { Toast } from './presentation/components/Toast';
import { MenuIcon, MoonIcon, SunIcon, InfoIcon } from './presentation/components/Icons';

import './index.css';

export const App: React.FC = () => {
  // Repositories
  const quranRepo = useMemo(() => new IndexedDBQuranRepository(), []);
  const convRepo = useMemo(() => new IndexedDBConversationRepository(), []);
  const favRepo = useMemo(() => new IndexedDBFavoritesRepository(), []);
  const settingsRepo = useMemo(() => new IndexedDBSettingsRepository(), []);

  // Engines
  const retrievalEngine = useMemo(() => new QuranRetrievalEngine(quranRepo), [quranRepo]);
  const convEngine = useMemo(() => new ConversationalEngine(retrievalEngine), [retrievalEngine]);

  // UI Navigation & Dialog States
  const [currentView, setCurrentView] = useState<'chat' | 'browse' | 'favorites' | 'tafsir-sources' | 'settings'>('chat');
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState<boolean>(false);
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false);

  // App Initialization States
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [initProgress, setInitProgress] = useState<string>('جاري فحص وتجهيز التخزين المحلي...');
  const [initError, setInitError] = useState<string | null>(null);

  // User Settings State
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);

  // Chat & Conversation States
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [isProcessingMessage, setIsProcessingMessage] = useState<boolean>(false);

  // Favorites States
  const [favorites, setFavorites] = useState<FavoriteVerse[]>([]);
  const isFavoritedMap = useMemo(() => {
    const map: Record<string, boolean> = {};
    for (const fav of favorites) {
      map[fav.id] = true;
    }
    return map;
  }, [favorites]);

  // Toast Feedback State
  const [toast, setToast] = useState<{ message: string; type?: 'success' | 'info' } | null>(null);

  const showToast = useCallback((message: string, type: 'success' | 'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  // Sync Settings to DOM
  useEffect(() => {
    document.documentElement.setAttribute('dir', settings.language === 'ar' ? 'rtl' : 'ltr');
    document.documentElement.setAttribute('lang', settings.language);
    document.documentElement.setAttribute('data-theme', settings.theme);
    document.documentElement.setAttribute('data-reduced-motion', settings.reducedMotion ? 'true' : 'false');

    // Font sizing class on body
    document.body.classList.remove('quran-font-normal', 'quran-font-large', 'quran-font-xlarge');
    document.body.classList.add(`quran-font-${settings.quranFontSize}`);
  }, [settings]);

  // Initial App Startup & Local Seeding
  useEffect(() => {
    let isMounted = true;

    async function initApp() {
      try {
        // 1. Register Service Worker for offline PWA capabilities
        registerServiceWorker({
          onSuccess: () => {
            console.log('[Tadabbur] Offline PWA service worker registered successfully.');
          }
        });

        // 2. Load User Settings
        const savedSettings = await settingsRepo.getSettings();
        if (isMounted) setSettings(savedSettings);

        // 3. Verify & Seed Quran Database
        const isSeeded = await quranRepo.isInitialized();
        if (!isSeeded) {
          if (isMounted) setInitProgress('تحميل حزمة المصحف الشريف الشاملة (6,236 آية)...');
          const [uthmaniModule, manifestModule] = await Promise.all([
            import('./data/canonical/quran-uthmani.json'),
            import('./data/manifests/tanzil-manifest.json')
          ]);

          if (isMounted) setInitProgress('تهيئة التخزين المحلي الآمن (IndexedDB)...');
          await quranRepo.seedDatabase(
            SURAHS_METADATA,
            uthmaniModule.default as AyahRecord[],
            manifestModule.default.files.canonicalUthmani.sha256,
            (current, total, msg) => {
              if (isMounted) {
                setInitProgress(`${msg} (${Math.round((current / total) * 100)}%)`);
              }
            }
          );
        }

        // 4. Load Conversations
        const loadedConvs = await convRepo.getAllConversations();
        if (isMounted) {
          setConversations(loadedConvs);
          if (loadedConvs.length > 0) {
            setActiveConversationId(loadedConvs[0].id);
          } else {
            // Create initial welcoming conversation
            const initialConv: Conversation = {
              id: `conv_${Date.now()}`,
              title: savedSettings.language === 'ar' ? 'محادثة تَدَبُّر الأولى' : 'Welcome to Tadabbur',
              createdAt: Date.now(),
              updatedAt: Date.now(),
              messages: []
            };
            await convRepo.saveConversation(initialConv);
            setConversations([initialConv]);
            setActiveConversationId(initialConv.id);
          }
        }

        // 5. Load Bookmarked Favorites
        const loadedFavs = await favRepo.getAllFavorites();
        if (isMounted) setFavorites(loadedFavs);

        if (isMounted) setIsInitializing(false);
      } catch (err) {
        if (isMounted) {
          setIsInitializing(false);
          setInitError(`فشل تهيئة التخزين المحلي: ${(err as Error).message}`);
        }
      }
    }

    initApp();

    return () => {
      isMounted = false;
      quranRepo.close();
      convRepo.close();
      favRepo.close();
      settingsRepo.close();
    };
  }, []);

  // Active Conversation Messages
  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.id === activeConversationId) || null;
  }, [conversations, activeConversationId]);

  const activeMessages = useMemo(() => {
    return activeConversation ? activeConversation.messages : [];
  }, [activeConversation]);

  // Handle Send Message
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isProcessingMessage) return;

    let conv = activeConversation;
    if (!conv) {
      conv = {
        id: `conv_${Date.now()}`,
        title: text.slice(0, 30),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: []
      };
    }

    const userMessage: ChatMessage = {
      id: `usr_${Date.now()}`,
      sender: 'user',
      text: text.trim(),
      timestamp: Date.now()
    };

    // Auto-update conversation title if it was default
    const isFirstUserMessage = conv.messages.filter((m) => m.sender === 'user').length === 0;
    const updatedTitle = isFirstUserMessage ? text.trim().slice(0, 32) : conv.title;

    const messagesWithUser = [...conv.messages, userMessage];

    // Optimistically update conversation state
    const optimisticConv: Conversation = {
      ...conv,
      title: updatedTitle,
      updatedAt: Date.now(),
      messages: messagesWithUser
    };

    setConversations((prev) =>
      prev.map((c) => (c.id === optimisticConv.id ? optimisticConv : c))
    );
    setIsProcessingMessage(true);

    try {
      const response = await convEngine.processMessage(text, settings.language);

      const finalMessages = [...messagesWithUser, response.message];
      const finalConv: Conversation = {
        ...optimisticConv,
        updatedAt: Date.now(),
        messages: finalMessages
      };

      await convRepo.saveConversation(finalConv);

      setConversations((prev) => {
        const others = prev.filter((c) => c.id !== finalConv.id);
        return [finalConv, ...others];
      });
      setActiveConversationId(finalConv.id);
    } catch (err) {
      console.error('Failed to process message:', err);
    } finally {
      setIsProcessingMessage(false);
    }
  };

  // Handle New Chat
  const handleNewChat = async () => {
    const newConv: Conversation = {
      id: `conv_${Date.now()}`,
      title: settings.language === 'ar' ? 'محادثة جديدة' : 'New Conversation',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: []
    };

    await convRepo.saveConversation(newConv);
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
    setCurrentView('chat');
    setIsMobileSidebarOpen(false);
    showToast(settings.language === 'ar' ? 'تم بدء محادثة جديدة' : 'New conversation started', 'info');
  };

  // Handle Delete Conversation
  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await convRepo.deleteConversation(id);
    setConversations((prev) => prev.filter((c) => c.id !== id));

    if (activeConversationId === id) {
      const remaining = conversations.filter((c) => c.id !== id);
      if (remaining.length > 0) {
        setActiveConversationId(remaining[0].id);
      } else {
        await handleNewChat();
      }
    }
    showToast(settings.language === 'ar' ? 'تم حذف المحادثة' : 'Conversation deleted', 'info');
  };

  // Handle Toggle Favorite
  const handleToggleFavorite = async (verse: AyahRecord, surah: SurahMetadata) => {
    const verseKey = `${verse.surahId}:${verse.verseNumber}`;
    const isCurrentlyFav = !!isFavoritedMap[verseKey];

    if (isCurrentlyFav) {
      await favRepo.removeFavorite(verseKey);
      setFavorites((prev) => prev.filter((f) => f.id !== verseKey));
      showToast(settings.language === 'ar' ? 'تمت إزالة الآية من المفضلة' : 'Removed from bookmarks', 'info');
    } else {
      const newFav: FavoriteVerse = {
        id: verseKey,
        surahId: verse.surahId,
        verseNumber: verse.verseNumber,
        surahNameAr: surah.nameAr,
        surahNameEn: surah.nameEn,
        textUthmani: verse.textUthmani,
        createdAt: Date.now()
      };
      await favRepo.addFavorite(newFav);
      setFavorites((prev) => [newFav, ...prev]);
      showToast(settings.language === 'ar' ? 'تمت إضافة الآية إلى المفضلة' : 'Added to bookmarks', 'success');
    }
  };

  // Handle Copy Verse
  const handleCopyVerse = (verse: AyahRecord, surah: SurahMetadata) => {
    const formatted = `﴿ ${verse.textUthmani} ﴾ [سورة ${surah.nameAr}: ${verse.verseNumber}]`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(formatted);
      showToast(settings.language === 'ar' ? 'تم نسخ الآية الكريمة بالحافظة' : 'Verse copied to clipboard', 'success');
    }
  };

  // Handle Copy Raw Text
  const handleCopyText = (text: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(text);
      showToast(settings.language === 'ar' ? 'تم النسخ إلى الحافظة' : 'Copied to clipboard', 'success');
    }
  };

  // Handle Open in Chat from Browser or Favorites
  const handleOpenInChat = (queryText: string) => {
    setCurrentView('chat');
    setIsMobileSidebarOpen(false);
    handleSendMessage(queryText);
  };

  // Handle Update Settings
  const handleUpdateSettings = async (newSettings: AppSettings) => {
    setSettings(newSettings);
    await settingsRepo.saveSettings(newSettings);
    showToast(newSettings.language === 'ar' ? 'تم حفظ التفضيلات' : 'Settings saved', 'success');
  };

  // Handle Clear Chat History
  const handleClearHistory = async () => {
    await convRepo.clearAllConversations();
    setConversations([]);
    await handleNewChat();
    showToast(settings.language === 'ar' ? 'تم مسح سجل المحادثات بالكامل' : 'Chat history cleared', 'info');
  };

  // Handle Reset / Re-verify Database
  const handleResetDatabase = async () => {
    setIsInitializing(true);
    setInitProgress('جاري فحص وتحديث التخزين المحلي...');
    try {
      const isSeeded = await quranRepo.isInitialized();
      if (!isSeeded) {
        const [uthmaniModule, manifestModule] = await Promise.all([
          import('./data/canonical/quran-uthmani.json'),
          import('./data/manifests/tanzil-manifest.json')
        ]);
        await quranRepo.seedDatabase(
          SURAHS_METADATA,
          uthmaniModule.default as AyahRecord[],
          manifestModule.default.files.canonicalUthmani.sha256
        );
      }
      setIsInitializing(false);
      showToast(settings.language === 'ar' ? 'قاعدة البيانات المحلية سليمة ومحدثة' : 'Database verified', 'success');
    } catch (err) {
      setIsInitializing(false);
      showToast(`خطأ: ${(err as Error).message}`, 'info');
    }
  };

  // Storage stats calculation
  const storageStats = useMemo(() => {
    return {
      surahsCount: 114,
      ayahsCount: 6236,
      conversationsCount: conversations.length,
      favoritesCount: favorites.length
    };
  }, [conversations, favorites]);

  return (
    <div className="app-layout">
      {/* Responsive Collapsible Sidebar */}
      <Sidebar
        currentView={currentView}
        onSelectView={(v) => {
          setCurrentView(v);
          setIsMobileSidebarOpen(false);
        }}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={(id) => {
          setActiveConversationId(id);
          setCurrentView('chat');
          setIsMobileSidebarOpen(false);
        }}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
        onOpenAbout={() => {
          setIsAboutOpen(true);
          setIsMobileSidebarOpen(false);
        }}
        isOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        language={settings.language}
      />

      {/* Main Content Viewport */}
      <div className="main-wrapper">
        {/* Top Navbar */}
        <header className="top-navbar">
          <div className="navbar-left">
            <button
              type="button"
              className="btn-icon"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <MenuIcon size={20} />
            </button>
            <span className="view-title">
              {currentView === 'chat' && (settings.language === 'ar' ? 'المساعد القرآني' : 'Quran Assistant')}
              {currentView === 'browse' && (settings.language === 'ar' ? 'تصفح المصحف' : 'Browse Quran')}
              {currentView === 'favorites' && (settings.language === 'ar' ? 'الآيات المفضلة' : 'Bookmarks')}
              {currentView === 'tafsir-sources' && (settings.language === 'ar' ? 'مصادر التفسير' : 'Tafsir Sources')}
              {currentView === 'settings' && (settings.language === 'ar' ? 'الإعدادات' : 'Settings')}
            </span>
          </div>

          <div className="navbar-right">
            <button
              type="button"
              className="btn-icon"
              onClick={() =>
                handleUpdateSettings({
                  ...settings,
                  theme: settings.theme === 'light' ? 'dark' : 'light'
                })
              }
              title={settings.theme === 'light' ? 'التبديل للمظهر الداكن' : 'Switch to light mode'}
              aria-label="Toggle theme"
            >
              {settings.theme === 'light' ? <MoonIcon size={18} /> : <SunIcon size={18} />}
            </button>

            <button
              type="button"
              className="btn-icon"
              onClick={() => setIsAboutOpen(true)}
              title={settings.language === 'ar' ? 'عن التطبيق' : 'About Tadabbur'}
              aria-label="About application"
            >
              <InfoIcon size={18} />
            </button>
          </div>
        </header>

        {/* Viewport Content */}
        <main className="viewport-content">
          {isInitializing ? (
            <div style={{ textAlign: 'center', padding: '4rem 1.5rem', margin: 'auto' }}>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--color-primary)', marginBottom: '0.75rem' }}>
                {settings.language === 'ar' ? 'تهيئة محرّك تَدَبُّر المحلي...' : 'Initializing Tadabbur Local Engine...'}
              </div>
              <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.95rem' }}>{initProgress}</p>
            </div>
          ) : initError ? (
            <div style={{ padding: '2rem', maxWidth: '600px', margin: 'auto', textAlign: 'center' }}>
              <h3 style={{ color: 'var(--color-error)' }}>حدث خطأ في التخزين المحلي:</h3>
              <p style={{ marginTop: '0.5rem' }}>{initError}</p>
            </div>
          ) : (
            <>
              {currentView === 'chat' && (
                <ChatView
                  messages={activeMessages}
                  onSendMessage={handleSendMessage}
                  isProcessing={isProcessingMessage}
                  isFavoritedMap={isFavoritedMap}
                  onToggleFavorite={handleToggleFavorite}
                  onCopyVerse={handleCopyVerse}
                  language={settings.language}
                />
              )}

              {currentView === 'browse' && (
                <QuranBrowserView
                  repository={quranRepo}
                  onOpenInChat={handleOpenInChat}
                  isFavoritedMap={isFavoritedMap}
                  onToggleFavorite={handleToggleFavorite}
                  onCopyVerse={handleCopyVerse}
                  language={settings.language}
                />
              )}

              {currentView === 'favorites' && (
                <FavoritesView
                  favorites={favorites}
                  onRemoveFavorite={async (id) => {
                    await favRepo.removeFavorite(id);
                    setFavorites((prev) => prev.filter((f) => f.id !== id));
                    showToast(settings.language === 'ar' ? 'تمت إزالة الآية من المفضلة' : 'Removed from bookmarks', 'info');
                  }}
                  onOpenVerseInChat={(fav) => {
                    handleOpenInChat(`${fav.surahNameAr} ${fav.verseNumber}`);
                  }}
                  onCopyText={handleCopyText}
                  language={settings.language}
                />
              )}

              {currentView === 'tafsir-sources' && (
                <TafsirSourcesView language={settings.language} />
              )}

              {currentView === 'settings' && (
                <SettingsView
                  settings={settings}
                  onUpdateSettings={handleUpdateSettings}
                  onClearHistory={handleClearHistory}
                  onResetDatabase={handleResetDatabase}
                  storageStats={storageStats}
                  language={settings.language}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* About Application Modal Dialog */}
      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        language={settings.language}
      />

      {/* Global Toast Feedback */}
      {toast && <Toast message={toast.message} type={toast.type} />}
    </div>
  );
};
