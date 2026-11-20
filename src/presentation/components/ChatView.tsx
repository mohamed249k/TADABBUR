import React, { useState, useRef, useEffect } from 'react';
import { ChatMessage } from '../../domain/conversation';
import { SurahMetadata, AyahRecord } from '../../domain/models';
import { QuranVerseCard } from './QuranVerseCard';
import { RubElHizbIcon, SendIcon, SparklesIcon } from './Icons';

export interface ChatViewProps {
  messages: ChatMessage[];
  onSendMessage: (text: string) => void;
  isProcessing: boolean;
  isFavoritedMap: Record<string, boolean>;
  onToggleFavorite: (verse: AyahRecord, surah: SurahMetadata) => void;
  onCopyVerse: (verse: AyahRecord, surah: SurahMetadata) => void;
  language?: 'ar' | 'en';
}

const WELCOME_PROMPTS_AR = [
  { title: 'تفسير آية الكرسي', query: 'تفسير آية الكرسي (البقرة 255)' },
  { title: 'سورة الإخلاص', query: 'سورة الإخلاص' },
  { title: 'أوائل سورة الكهف', query: 'الكهف 1-10' },
  { title: 'خواتيم سورة البقرة', query: 'البقرة 285-286' },
  { title: 'آيات متفرقة من النساء', query: 'النساء 5 و7 و9' },
  { title: 'آية النور', query: 'النور 35' }
];

const WELCOME_PROMPTS_EN = [
  { title: 'Ayat Al-Kursi', query: 'Ayat Al-Kursi (Al-Baqarah 255)' },
  { title: 'Surah Al-Ikhlas', query: 'Surah Al-Ikhlas' },
  { title: 'First 10 of Al-Kahf', query: 'Al-Kahf 1-10' },
  { title: 'End of Al-Baqarah', query: 'Al-Baqarah 285-286' },
  { title: 'Discrete verses of An-Nisa', query: 'An-Nisa 5, 7, and 9' },
  { title: 'The Verse of Light', query: 'An-Nur 35' }
];

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  onSendMessage,
  isProcessing,
  isFavoritedMap,
  onToggleFavorite,
  onCopyVerse,
  language = 'ar'
}) => {
  const [inputValue, setInputValue] = useState('');
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isProcessing]);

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

  const welcomePrompts = language === 'ar' ? WELCOME_PROMPTS_AR : WELCOME_PROMPTS_EN;

  return (
    <div className="chat-container">
      <div className="chat-messages-scroll">
        {messages.length === 0 ? (
          <div className="welcome-hero">
            <div className="welcome-symbol">
              <RubElHizbIcon size={72} color="var(--color-accent)" />
            </div>
            <h2>تَدَبُّر | TADABBUR</h2>
            <p>
              {language === 'ar'
                ? 'مساعد التفسير القرآني الموثق — رفيقك لاستعراض وتأمل آيات الذكر الحكيم بالرسم العثماني المعتمد.'
                : 'Verified Quranic Tafsir Assistant — Explore authentic Uthmani scripture and verified scholarly references.'}
            </p>

            <div className="no-ai-banner">
              <SparklesIcon size={16} />
              <span>
                {language === 'ar'
                  ? 'استرجاع محلي حتمي موثق 100% • بدون أي ذكاء اصطناعي توليدي'
                  : '100% Deterministic Local Retrieval • Zero Generative AI'}
              </span>
            </div>

            <div className="prompt-suggestions-grid">
              {welcomePrompts.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="prompt-chip-card"
                  onClick={() => handleChipClick(item.query)}
                  disabled={isProcessing}
                >
                  <span>{item.title}</span>
                  <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.8rem' }}>
                    {item.query}
                  </small>
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.sender === 'user';
            const formattedTime = new Date(msg.timestamp).toLocaleTimeString([], {
              hour: '2-digit',
              minute: '2-digit'
            });

            return (
              <div key={msg.id} className={`message-row ${isUser ? 'user' : 'assistant'}`}>
                <div className="message-avatar">
                  {isUser ? (
                    <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      {language === 'ar' ? 'أنت' : 'You'}
                    </span>
                  ) : (
                    <RubElHizbIcon size={22} color="var(--color-accent)" />
                  )}
                </div>

                <div className="message-body">
                  <div className="message-bubble">
                    <p style={{ whiteSpace: 'pre-wrap' }}>{msg.text}</p>

                    {msg.retrievalResult && msg.retrievalResult.status === 'SUCCESS' && (
                      <QuranVerseCard
                        surah={msg.retrievalResult.surah}
                        verses={msg.retrievalResult.verses}
                        isFavoritedMap={isFavoritedMap}
                        onToggleFavorite={onToggleFavorite}
                        onCopyVerse={onCopyVerse}
                        language={language}
                      />
                    )}
                  </div>

                  {msg.suggestedPrompts && msg.suggestedPrompts.length > 0 && !isUser && (
                    <div className="assistant-chips-row">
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

                  <div className="message-meta">{formattedTime}</div>
                </div>
              </div>
            );
          })
        )}

        {isProcessing && (
          <div className="message-row assistant">
            <div className="message-avatar">
              <RubElHizbIcon size={22} color="var(--color-accent)" />
            </div>
            <div className="message-body">
              <div className="message-bubble" style={{ color: 'var(--color-text-secondary)' }}>
                {language === 'ar' ? 'جاري استرجاع الآيات من التخزين المحلي الموثق...' : 'Retrieving verses from local database...'}
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Sticky Bottom Composer */}
      <div className="chat-composer-sticky">
        <div className="composer-inner">
          <form onSubmit={handleSubmit} className="composer-input-row">
            <input
              type="text"
              className="composer-input"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder={
                language === 'ar'
                  ? 'اكتب اسم السورة ورقم الآية (مثال: البقرة 255 أو آل عمران 13-15)...'
                  : 'Enter Surah name and verse (e.g. Al-Baqarah 255 or Aal-Imran 13-15)...'
              }
              disabled={isProcessing}
            />
            <button
              type="submit"
              className="btn-send"
              disabled={!inputValue.trim() || isProcessing}
              title={language === 'ar' ? 'إرسال' : 'Send'}
              aria-label={language === 'ar' ? 'إرسال الاستعلام' : 'Send query'}
            >
              <SendIcon size={18} />
            </button>
          </form>

          <div className="composer-footer-note">
            {language === 'ar'
              ? 'تَدَبُّر: استرجاع محلي حتمي 100% — نص المصحف الشريف من مشروع تنزيل (Tanzil Project v1.1)'
              : 'Tadabbur: 100% Deterministic Local Retrieval — Authentic Quran Text from Tanzil Project v1.1'}
          </div>
        </div>
      </div>
    </div>
  );
};
