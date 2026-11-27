import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../../domain/conversation';
import { SurahMetadata, AyahRecord } from '../../domain/models';
import { ITafsirRepository } from '../../domain/repositories';
import { QuranVerseCard } from './QuranVerseCard';
import { RubElHizbIcon, SendIcon } from './Icons';

export interface ChatViewProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isProcessing: boolean;
  isFavoritedMap: Record<string, boolean>;
  onToggleFavorite: (verse: AyahRecord, surah: SurahMetadata) => void;
  onCopyVerse: (verse: AyahRecord, surah: SurahMetadata) => void;
  language?: 'ar' | 'en';
  tafsirRepo?: ITafsirRepository;
  onNavigateToSources?: () => void;
  onNavigateToTafsir?: (surahId: number, ayahNumber: number) => void;
}

const WELCOME_PROMPTS_AR = [
  { title: 'تفسير آية الكرسي', query: 'تفسير آية الكرسي (البقرة 255)' },
  { title: 'تفسير ابن كثير لآية الكرسي', query: 'تفسير ابن كثير آية الكرسي' },
  { title: 'سورة الإخلاص بالكامل', query: 'سورة الإخلاص' },
  { title: 'أوائل سورة الكهف', query: 'الكهف 1-10' },
  { title: 'خواتيم سورة البقرة', query: 'البقرة 285-286' },
  { title: 'آية النور', query: 'النور 35' }
];

const WELCOME_PROMPTS_EN = [
  { title: 'Ayat Al-Kursi Tafsir', query: 'Ayat Al-Kursi (Al-Baqarah 255)' },
  { title: 'Ibn Kathir for Ayat Al-Kursi', query: 'Ibn Kathir Ayat Al-Kursi' },
  { title: 'Surah Al-Ikhlas', query: 'Surah Al-Ikhlas' },
  { title: 'First 10 of Al-Kahf', query: 'Al-Kahf 1-10' },
  { title: 'End of Al-Baqarah', query: 'Al-Baqarah 285-286' },
  { title: 'The Verse of Light', query: 'An-Nur 35' }
];

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  onSendMessage,
  isProcessing,
  isFavoritedMap,
  onToggleFavorite,
  onCopyVerse,
  language = 'ar',
  tafsirRepo,
  onNavigateToSources,
  onNavigateToTafsir
}) => {
  const isAr = language === 'ar';
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const lastMessageRef = useRef<HTMLDivElement | null>(null);
  const prevMessageCountRef = useRef<number>(messages.length);

  useEffect(() => {
    const prevCount = prevMessageCountRef.current;
    prevMessageCountRef.current = messages.length;

    if (messages.length > prevCount) {
      lastMessageRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (isProcessing) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }, [messages.length, isProcessing]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputValue.trim() || isProcessing) return;
    onSendMessage(inputValue);
    setInputValue('');
  };

  const handleChipClick = (queryText: string) => {
    if (isProcessing) return;
    onSendMessage(queryText);
  };

  const welcomePrompts = isAr ? WELCOME_PROMPTS_AR : WELCOME_PROMPTS_EN;

  return (
    <div className="chat-container">
      <div className="chat-messages-scroll">
        {messages.length === 0 ? (
          <div className="welcome-hero-card">
            <div className="welcome-hero-icon">
              <RubElHizbIcon size={56} color="var(--color-primary)" />
            </div>
            <h2 className="welcome-hero-title">
              {isAr ? 'مساعد تَدَبُّر القرآني' : 'Tadabbur Quran Assistant'}
            </h2>
            <p className="welcome-hero-desc">
              {isAr
                ? 'استكشف معاني الآيات وتفاسيرها المعتمدة فوراً، عبر نظام استرجاع محلي دقيق وموثق يعمل بالكامل على جهازك دون إنترنت وبدون أخطاء الذكاء الاصطناعي التوليدي.'
                : 'Explore verses and verified exegesis instantly via a 100% deterministic local retrieval system operating offline.'}
            </p>

            <div className="local-retrieval-pill">
              <span className="pill-dot-green" />
              <span>
                {isAr
                  ? 'استرجاع حتمي محلي 100% • يعتمد على نصوص تنزيل والميسّر وابن كثير الأصلية'
                  : '100% Deterministic Local Search • Tanzil & Verified Tafsir'}
              </span>
            </div>

            <div className="welcome-prompts-section">
              <span className="prompts-heading">{isAr ? 'نماذج استفسارات مقترحة:' : 'Sample Queries:'}</span>
              <div className="prompt-suggestions-grid">
                {welcomePrompts.map((item, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className="prompt-chip-card"
                    onClick={() => handleChipClick(item.query)}
                    disabled={isProcessing}
                  >
                    <span className="chip-title">{item.title}</span>
                    <span className="chip-query">{item.query}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isUser = msg.sender === 'user';
            const isLastMessage = idx === messages.length - 1;
            const formattedTime = new Date(msg.timestamp).toLocaleTimeString(
              isAr ? 'ar-EG' : 'en-US',
              {
                hour: '2-digit',
                minute: '2-digit'
              }
            );

            return (
              <div
                key={msg.id}
                ref={isLastMessage ? lastMessageRef : undefined}
                className={`chat-message-row ${isUser ? 'user-msg' : 'assistant-msg'}`}
              >
                <div className="message-avatar-wrap">
                  {isUser ? (
                    <span className="user-avatar-tag">{isAr ? 'أنت' : 'You'}</span>
                  ) : (
                    <RubElHizbIcon size={20} color="var(--color-primary)" />
                  )}
                </div>

                <div className="message-content-wrapper">
                  <div className="message-speech-bubble">
                    <p className="message-text">{msg.text}</p>

                    {msg.retrievalResult && msg.retrievalResult.status === 'SUCCESS' && (
                      <div className="message-verse-result">
                        <QuranVerseCard
                          surah={msg.retrievalResult.surah}
                          verses={msg.retrievalResult.verses}
                          isFavoritedMap={isFavoritedMap}
                          onToggleFavorite={onToggleFavorite}
                          onCopyVerse={onCopyVerse}
                          language={language}
                          tafsirRepo={tafsirRepo}
                          initialTafsirEntries={msg.retrievalResult.tafsirEntries}
                          autoExpandTafsir={msg.retrievalResult.isTafsirRequest}
                          onNavigateToSources={onNavigateToSources}
                          onNavigateToTafsir={onNavigateToTafsir}
                        />
                      </div>
                    )}
                  </div>

                  {msg.suggestedPrompts && msg.suggestedPrompts.length > 0 && !isUser && (
                    <div className="assistant-suggestions-row">
                      {msg.suggestedPrompts.map((promptText, pIdx) => (
                        <button
                          key={pIdx}
                          type="button"
                          className="btn-suggestion-chip"
                          onClick={() => handleChipClick(promptText)}
                          disabled={isProcessing}
                        >
                          {promptText}
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="message-meta-timestamp">{formattedTime}</div>
                </div>
              </div>
            );
          })
        )}

        {isProcessing && (
          <div className="chat-message-row assistant-msg">
            <div className="message-avatar-wrap">
              <RubElHizbIcon size={20} color="var(--color-primary)" />
            </div>
            <div className="message-content-wrapper">
              <div className="message-speech-bubble processing-bubble">
                <span className="spinner-dot-sm" />
                <span>{isAr ? 'جاري استرجاع الآيات والتفسير من الذاكرة المحلية...' : 'Searching local database...'}</span>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} className="chat-scroll-anchor" aria-hidden="true" />
      </div>

      {/* Sticky Bottom Composer */}
      <div className="chat-composer-sticky">
        <div className="composer-container">
          <form onSubmit={handleSubmit} className="composer-form-row">
            <input
              type="text"
              className="composer-input-field"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                isAr
                  ? 'اكتب اسم السورة ورقم الآية (مثال: البقرة 255 أو تفسير آل عمران 13)...'
                  : 'Enter Surah and verse (e.g. Al-Baqarah 255 or Tafsir Aal-Imran 13)...'
              }
              disabled={isProcessing}
            />
            <button
              type="submit"
              className="btn-composer-send"
              disabled={!inputValue.trim() || isProcessing}
              title={isAr ? 'إرسال' : 'Send'}
              aria-label={isAr ? 'إرسال الاستعلام' : 'Send query'}
            >
              <SendIcon size={18} />
            </button>
          </form>

          <div className="composer-safe-note">
            <span>
              {isAr
                ? 'استرجاع محلي حتمي 100% • نص المصحف من تنزيل (v1.1) • التفسير الميسّر (مجمع الملك فهد) • ابن كثير (دار ابن حزم)'
                : '100% Local Search • Tanzil v1.1 • Al-Muyassar (King Fahd Complex) • Ibn Kathir (Dar Ibn Hazm)'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
