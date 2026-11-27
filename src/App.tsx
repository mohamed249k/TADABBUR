import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { IndexedDBQuranRepository } from './infrastructure/repositories/IndexedDBQuranRepository';
import { IndexedDBConversationRepository } from './infrastructure/repositories/IndexedDBConversationRepository';
import { IndexedDBFavoritesRepository } from './infrastructure/repositories/IndexedDBFavoritesRepository';
import { IndexedDBSettingsRepository } from './infrastructure/repositories/IndexedDBSettingsRepository';
import { IndexedDBTafsirRepository } from './infrastructure/repositories/TafsirRepository';
import { TafsirPackageManager, resolveTafsirBaseUrl } from './infrastructure/packages/TafsirPackageManager';
import { QuranRetrievalEngine } from './core/retrieval/QuranRetrievalEngine';
import { ConversationalEngine } from './core/assistant/ConversationalEngine';
import { SURAHS_METADATA } from './core/quran/surahs';
import { AyahRecord, SurahMetadata } from './domain/models';
import { Conversation, ChatMessage } from './domain/conversation';
import { AppSettings, DEFAULT_SETTINGS, FavoriteVerse } from './domain/settings';
import { registerServiceWorker } from './pwa/registerServiceWorker';

import { AppHeader, PrimaryView } from './presentation/components/AppHeader';
import { QuranBrowserView } from './presentation/components/QuranBrowserView';
import { TafsirStudyView } from './presentation/components/TafsirStudyView';
import { ChatView } from './presentation/components/ChatView';
import { FavoritesView } from './presentation/components/FavoritesView';
import { TafsirSourcesView } from './presentation/components/TafsirSourcesView';
import { SettingsView } from './presentation/components/SettingsView';
import { AboutModal } from './presentation/components/AboutModal';
import { SecondaryMenuDrawer } from './presentation/components/SecondaryMenuDrawer';
import { MobileBottomNav } from './presentation/components/MobileBottomNav';
import { Footer } from './presentation/components/Footer';
import { Toast } from './presentation/components/Toast';

import './index.css';

export const App: React.FC = () => {
  // Repositories
  const quranRepo = useMemo(() => new IndexedDBQuranRepository(), []);
  const convRepo = useMemo(() => new IndexedDBConversationRepository(), []);
  const favRepo = useMemo(() => new IndexedDBFavoritesRepository(), []);
  const settingsRepo = useMemo(() => new IndexedDBSettingsRepository(), []);
  const tafsirRepo = useMemo(() => new IndexedDBTafsirRepository(), []);

  // Package Managers for Dual Sources (subpath-safe base URLs)
  const packageManager = useMemo(() => new TafsirPackageManager(tafsirRepo, resolveTafsirBaseUrl('ibn-kathir')), [tafsirRepo]);
  const alMuyassarPackageManager = useMemo(() => new TafsirPackageManager(tafsirRepo, resolveTafsirBaseUrl('al-muyassar')), [tafsirRepo]);

  // Engines
  const retrievalEngine = useMemo(() => new QuranRetrievalEngine(quranRepo, tafsirRepo), [quranRepo, tafsirRepo]);
  const convEngine = useMemo(() => new ConversationalEngine(retrievalEngine), [retrievalEngine]);

  // Navigation & Modal States
  const [currentView, setCurrentView] = useState<PrimaryView>('quran');
  const [activeQuranTarget, setActiveQuranTarget] = useState<{ surahId: number; verseNumber: number; nonce: number }>({ surahId: 1, verseNumber: 1, nonce: 0 });
  const [activeTafsirTarget, setActiveTafsirTarget] = useState<{ surahId: number; ayahNumber: number }>({ surahId: 1, ayahNumber: 1 });
  const [activeSecondaryModal, setActiveSecondaryModal] = useState<'sources' | 'settings' | null>(null);
  const [isAboutOpen, setIsAboutOpen] = useState<boolean>(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState<boolean>(false);
  const previousFocusRef = useRef<HTMLElement | null>(null);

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

  const isAnyOverlayOpen = activeSecondaryModal !== null || isAboutOpen || isMobileDrawerOpen;

  // Accessible Modal/Drawer Focus, Body Scroll Lock & Escape Key Handling
  useEffect(() => {
    if (isAnyOverlayOpen) {
      if (!previousFocusRef.current && document.activeElement instanceof HTMLElement) {
        previousFocusRef.current = document.activeElement;
      }
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';

      const handleKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          setActiveSecondaryModal(null);
          setIsAboutOpen(false);
          setIsMobileDrawerOpen(false);
        }
      };
      window.addEventListener('keydown', handleKeyDown);
      return () => {
        document.body.style.overflow = prevOverflow;
        window.removeEventListener('keydown', handleKeyDown);
      };
    } else if (previousFocusRef.current) {
      const target = previousFocusRef.current;
      previousFocusRef.current = null;
      if (target.isConnected) {
        target.focus();
      }
    }
  }, [isAnyOverlayOpen]);

  // Initial App Startup & Local Seeding
  useEffect(() => {
    let isMounted = true;

    async function initApp() {
      try {
        // 1. Register Service Worker for offline PWA capabilities
        registerServiceWorker({
          onSuccess: () => {
            console.log('[Tadabbur] Offline PWA service worker registered successfully.');
          },
          onUpdate: () => {
            if (isMounted) {
              const langEn = document.documentElement.getAttribute('lang') === 'en';
              showToast(
                langEn
                  ? 'An updated version is ready. Reload to apply updates.'
                  : 'يتوفر إصدار محدث للتطبيق؛ أعد التحميل لتطبيق التحسينات.',
                'info'
              );
            }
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

        // 5. Load User Favorites
        const loadedFavs = await favRepo.getAllFavorites();
        if (isMounted) setFavorites(loadedFavs);

        if (isMounted) setIsInitializing(false);
      } catch (err) {
        console.error('[Tadabbur Init Error]', err);
        if (isMounted) {
          setInitError((err as Error).message);
          setIsInitializing(false);
        }
      }
    }

    initApp();

    return () => {
      isMounted = false;
    };
  }, [quranRepo, settingsRepo, convRepo, favRepo]);

  // Active messages derived from current conversation
  const activeConversation = useMemo(() => {
    return conversations.find((c) => c.id === activeConversationId) || conversations[0] || null;
  }, [conversations, activeConversationId]);

  const activeMessages = useMemo(() => {
    return activeConversation ? activeConversation.messages : [];
  }, [activeConversation]);

  // Handle Send Message
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isProcessingMessage) return;

    let targetConv = activeConversation;
    if (!targetConv) {
      targetConv = {
        id: `conv_${Date.now()}`,
        title: text.slice(0, 30),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: []
      };
      await convRepo.saveConversation(targetConv);
      setConversations((prev) => [targetConv!, ...prev]);
      setActiveConversationId(targetConv.id);
    }

    const userMessage: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      sender: 'user',
      text,
      timestamp: Date.now()
    };

    const updatedMessagesWithUser = [...targetConv.messages, userMessage];
    const isFirstUserMsg = targetConv.messages.length === 0;
    const updatedTitle = isFirstUserMsg ? text.slice(0, 32) : targetConv.title;

    const convWithUser: Conversation = {
      ...targetConv,
      title: updatedTitle,
      updatedAt: Date.now(),
      messages: updatedMessagesWithUser
    };

    await convRepo.saveConversation(convWithUser);
    setConversations((prev) => prev.map((c) => (c.id === convWithUser.id ? convWithUser : c)));
    setIsProcessingMessage(true);

    try {
      const assistantResponse = await convEngine.processMessage(text, settings.language);
      const assistantMessage = assistantResponse.message;

      const finalMessages = [...updatedMessagesWithUser, assistantMessage];
      const finalConv: Conversation = {
        ...convWithUser,
        updatedAt: Date.now(),
        messages: finalMessages
      };

      await convRepo.saveConversation(finalConv);
      setConversations((prev) => prev.map((c) => (c.id === finalConv.id ? finalConv : c)));
    } catch (err) {
      console.error('[Conversational Engine Error]', err);
      const errorMessage: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        sender: 'assistant',
        text:
          settings.language === 'ar'
            ? 'عذراً، حدث خطأ أثناء استرجاع النص من قاعدة البيانات المحلية. يرجى إعادة المحاولة.'
            : 'Sorry, an error occurred while searching the local database. Please try again.',
        timestamp: Date.now()
      };
      const errorMessages = [...updatedMessagesWithUser, errorMessage];
      const errorConv: Conversation = {
        ...convWithUser,
        updatedAt: Date.now(),
        messages: errorMessages
      };
      await convRepo.saveConversation(errorConv);
      setConversations((prev) => prev.map((c) => (c.id === errorConv.id ? errorConv : c)));
    } finally {
      setIsProcessingMessage(false);
    }
  };

  // Handle New Conversation
  const handleNewChat = async () => {
    const newConv: Conversation = {
      id: `conv_${Date.now()}`,
      title: settings.language === 'ar' ? 'محادثة جديدة' : 'New Chat',
      createdAt: Date.now(),
      updatedAt: Date.now(),
      messages: []
    };
    await convRepo.saveConversation(newConv);
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConv.id);
    setCurrentView('chat');
  };

  // Handle Delete Conversation
  const handleDeleteConversation = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await convRepo.deleteConversation(id);
    const remaining = conversations.filter((c) => c.id !== id);
    setConversations(remaining);
    if (activeConversationId === id) {
      if (remaining.length > 0) {
        setActiveConversationId(remaining[0].id);
      } else {
        handleNewChat();
      }
    }
    showToast(settings.language === 'ar' ? 'تم حذف المحادثة' : 'Conversation deleted', 'info');
  };

  // Handle Toggle Favorite
  const handleToggleFavorite = async (verse: AyahRecord, surah: SurahMetadata) => {
    const verseKey = `${verse.surahId}:${verse.verseNumber}`;
    const exists = isFavoritedMap[verseKey];

    if (exists) {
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
    const cleanScripture =
      verse.surahId !== 1 && verse.hasBismillahPrefix && verse.verseTextWithoutBismillah
        ? verse.verseTextWithoutBismillah
        : verse.textUthmani;
    const formatted = `﴿ ${cleanScripture} ﴾ [سورة ${surah.nameAr}: ${verse.verseNumber}]`;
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
    setIsMobileDrawerOpen(false);
    handleSendMessage(queryText);
  };

  // Handle Navigate to Tafsir Study from Quran or Favorites
  const handleNavigateToTafsir = (surahId: number, ayahNumber: number) => {
    setActiveTafsirTarget({ surahId, ayahNumber });
    setCurrentView('tafsir');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
    <div className="app-canvas">
      {/* Sleek Universal Top Application Header */}
      <AppHeader
        currentView={currentView}
        onSelectView={(v) => {
          setCurrentView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        theme={settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({
            ...settings,
            theme: settings.theme === 'light' ? 'dark' : 'light'
          })
        }
        onOpenAbout={() => setIsAboutOpen(true)}
        onOpenSettings={() => setActiveSecondaryModal('settings')}
        onOpenSources={() => setActiveSecondaryModal('sources')}
        onOpenMobileMenu={() => setIsMobileDrawerOpen(true)}
        language={settings.language}
      />

      {/* Main Single-Scroll Content Column */}
      <main className="app-main-content" role="main">
        {isInitializing ? (
          <div className="app-init-splash">
            <div className="init-spinner" />
            <h2 className="init-title">
              {settings.language === 'ar' ? 'تهيئة محرّك تَدَبُّر المحلي...' : 'Initializing Tadabbur Engine...'}
            </h2>
            <p className="init-desc">{initProgress}</p>
          </div>
        ) : initError ? (
          <div className="app-error-splash">
            <h3>حدث خطأ في التخزين المحلي:</h3>
            <p>{initError}</p>
          </div>
        ) : (
          <div className="app-view-wrapper">
            {/* 1. المصحف (Quran Reading Sanctuary) */}
            {currentView === 'quran' && (
              <QuranBrowserView
                repository={quranRepo}
                onOpenInChat={handleOpenInChat}
                onNavigateToTafsir={handleNavigateToTafsir}
                isFavoritedMap={isFavoritedMap}
                onToggleFavorite={handleToggleFavorite}
                onCopyVerse={handleCopyVerse}
                language={settings.language}
                tafsirRepo={tafsirRepo}
                onNavigateToSources={() => setActiveSecondaryModal('sources')}
                initialSurahId={activeQuranTarget.surahId}
                initialVerseNumber={activeQuranTarget.verseNumber}
                navigationNonce={activeQuranTarget.nonce}
              />
            )}

            {/* 2. التفسير (Dedicated Tafsir Exegesis Studio) */}
            {currentView === 'tafsir' && (
              <TafsirStudyView
                repository={quranRepo}
                tafsirRepo={tafsirRepo}
                packageManager={packageManager}
                alMuyassarPackageManager={alMuyassarPackageManager}
                initialSurahId={activeTafsirTarget.surahId}
                initialAyahNumber={activeTafsirTarget.ayahNumber}
                isFavoritedMap={isFavoritedMap}
                onToggleFavorite={handleToggleFavorite}
                onCopyText={handleCopyText}
                onOpenInChat={handleOpenInChat}
                onNavigateToSources={() => setActiveSecondaryModal('sources')}
                language={settings.language}
              />
            )}

            {/* 3. المساعد (Conversational Assistant) */}
            {currentView === 'chat' && (
              <ChatView
                messages={activeMessages}
                onSendMessage={handleSendMessage}
                isProcessing={isProcessingMessage}
                isFavoritedMap={isFavoritedMap}
                onToggleFavorite={handleToggleFavorite}
                onCopyVerse={handleCopyVerse}
                language={settings.language}
                tafsirRepo={tafsirRepo}
                onNavigateToSources={() => setActiveSecondaryModal('sources')}
                onNavigateToTafsir={handleNavigateToTafsir}
              />
            )}

            {/* 4. المحفوظات (Bookmarks) */}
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
                onNavigateToQuran={(surahId, verseNumber) => {
                  setActiveQuranTarget((prev) => ({
                    surahId,
                    verseNumber,
                    nonce: prev.nonce + 1
                  }));
                  setCurrentView('quran');
                }}
                onNavigateToTafsir={handleNavigateToTafsir}
                onCopyText={handleCopyText}
                language={settings.language}
              />
            )}

            {/* Grounded Natural Page Flow Footer */}
            <Footer language={settings.language} />
          </div>
        )}
      </main>

      {/* 4-Destination Mobile Bottom Navigation Bar */}
      <MobileBottomNav
        currentView={currentView}
        onSelectView={(v) => {
          setCurrentView(v);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        language={settings.language}
      />

      {/* Secondary Mobile Menu Drawer */}
      <SecondaryMenuDrawer
        isOpen={isMobileDrawerOpen}
        onClose={() => setIsMobileDrawerOpen(false)}
        onOpenSources={() => setActiveSecondaryModal('sources')}
        onOpenSettings={() => setActiveSecondaryModal('settings')}
        onOpenAbout={() => setIsAboutOpen(true)}
        theme={settings.theme}
        onToggleTheme={() =>
          handleUpdateSettings({
            ...settings,
            theme: settings.theme === 'light' ? 'dark' : 'light'
          })
        }
        language={settings.language}
        conversations={conversations}
        activeConversationId={activeConversationId}
        onSelectConversation={(id) => {
          setActiveConversationId(id);
          setCurrentView('chat');
        }}
        onNewChat={handleNewChat}
        onDeleteConversation={handleDeleteConversation}
      />

      {/* Secondary Modal: Tafsir Sources Management */}
      {activeSecondaryModal === 'sources' && (
        <div className="modal-overlay" onClick={() => setActiveSecondaryModal(null)} role="dialog" aria-modal="true" aria-labelledby="sources-modal-title">
          <div className="utility-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <TafsirSourcesView
              language={settings.language}
              packageManager={packageManager}
              alMuyassarPackageManager={alMuyassarPackageManager}
              tafsirRepo={tafsirRepo}
              onShowToast={showToast}
              onClose={() => setActiveSecondaryModal(null)}
            />
          </div>
        </div>
      )}

      {/* Secondary Modal: Settings */}
      {activeSecondaryModal === 'settings' && (
        <div className="modal-overlay" onClick={() => setActiveSecondaryModal(null)} role="dialog" aria-modal="true" aria-labelledby="settings-modal-title">
          <div className="utility-modal-dialog" onClick={(e) => e.stopPropagation()}>
            <SettingsView
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onClearHistory={handleClearHistory}
              onResetDatabase={handleResetDatabase}
              storageStats={storageStats}
              language={settings.language}
              onClose={() => setActiveSecondaryModal(null)}
            />
          </div>
        </div>
      )}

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
