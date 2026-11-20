import React, { useState, useEffect, useMemo } from 'react';
import { IndexedDBQuranRepository } from './infrastructure/repositories/IndexedDBQuranRepository';
import { QuranRetrievalEngine, QuranRetrievalResult } from './core/retrieval/QuranRetrievalEngine';
import { SURAHS_METADATA } from './core/quran/surahs';
import { AyahRecord } from './domain/models';
import './index.css';

export const App: React.FC = () => {
  const [query, setQuery] = useState('تفسير الآية 255 من سورة البقرة');
  const [retrievalResult, setRetrievalResult] = useState<QuranRetrievalResult | null>(null);
  const [isInitializing, setIsInitializing] = useState<boolean>(true);
  const [initProgress, setInitProgress] = useState<string>('جاري فحص قاعدة البيانات المحلية...');
  const [initError, setInitError] = useState<string | null>(null);
  const [sourceAttribution, setSourceAttribution] = useState<{
    sourceName: string;
    license: string;
    url: string;
    sha256Prefix: string;
  }>({
    sourceName: 'Tanzil Project',
    license: 'Creative Commons Attribution 3.0 (Verbatim)',
    url: 'https://tanzil.net',
    sha256Prefix: '6933e133dd56db77...'
  });

  const repository = useMemo(() => new IndexedDBQuranRepository(), []);
  const retrievalEngine = useMemo(() => new QuranRetrievalEngine(repository), [repository]);

  // Initialize and seed IndexedDB locally on initial mount
  useEffect(() => {
    let isMounted = true;

    async function initStorage() {
      try {
        const isSeeded = await repository.isInitialized();
        if (!isSeeded) {
          setInitProgress('تحميل حزمة المصحف الشريف الشاملة (6,236 آية)...');
          const [uthmaniModule, manifestModule] = await Promise.all([
            import('./data/canonical/quran-uthmani.json'),
            import('./data/manifests/tanzil-manifest.json')
          ]);

          if (isMounted) {
            setSourceAttribution({
              sourceName: manifestModule.default.sourceName,
              license: manifestModule.default.license,
              url: manifestModule.default.sourceUrl,
              sha256Prefix: manifestModule.default.files.canonicalUthmani.sha256.substring(0, 16) + '...'
            });
          }

          setInitProgress('تهيئة التخزين المحلي الآمن (IndexedDB)...');
          await repository.seedDatabase(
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

        if (isMounted) {
          setIsInitializing(false);
          // Execute default search on mount
          const initial = await retrievalEngine.resolveAndRetrieve('تفسير الآية 255 من سورة البقرة');
          setRetrievalResult(initial);
        }
      } catch (err) {
        if (isMounted) {
          setIsInitializing(false);
          setInitError(`فشل تهيئة التخزين المحلي: ${(err as Error).message}`);
        }
      }
    }

    initStorage();

    return () => {
      isMounted = false;
      repository.close();
    };
  }, [repository, retrievalEngine]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isInitializing) return;
    const res = await retrievalEngine.resolveAndRetrieve(query);
    setRetrievalResult(res);
  };

  return (
    <div className="app-container">
      <header>
        <h1>تَدَبُّر | TADABBUR</h1>
        <p>مساعد التفسير القرآني الموثق — استرجاع محلي حتمي بدون ذكاء توليدي وبأعلى درجات الدقة</p>
      </header>

      {isInitializing && (
        <div className="phase1-banner">
          <strong>جاري تهيئة المحرك المحلي...</strong>
          <p>{initProgress}</p>
        </div>
      )}

      {initError && (
        <div className="query-result-card error-card">
          <h3>خطأ في التخزين:</h3>
          <p>{initError}</p>
        </div>
      )}

      <div className="search-box">
        <form onSubmit={handleSearch} className="search-input-group">
          <input
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            disabled={isInitializing}
            placeholder="اكتب اسم السورة ورقم الآية (مثال: البقرة 255 أو آل عمران 13-15)"
          />
          <button type="submit" className="search-btn" disabled={isInitializing}>
            استرجاع الآيات
          </button>
        </form>

        {retrievalResult && retrievalResult.status === 'SUCCESS' ? (
          <div className="query-result-card">
            <div style={{ marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem' }}>
              <h3>سورة {retrievalResult.surah.nameAr} ({retrievalResult.surah.nameEn})</h3>
              <small style={{ color: 'var(--text-secondary)' }}>
                السورة رقم {retrievalResult.surah.id} • إجمالي الآيات: {retrievalResult.surah.totalVerses} • {retrievalResult.surah.revelationType === 'Meccan' ? 'مكية' : 'مدنية'}
              </small>
            </div>

            <div className="verses-container" style={{ margin: '1.5rem 0' }}>
              {retrievalResult.verses.map((verse) => (
                <div key={verse.id} style={{ marginBottom: '1.25rem', lineHeight: '2.4' }}>
                  <span style={{ fontFamily: 'var(--font-arabic)', fontSize: '1.6rem', color: 'var(--primary-color)' }}>
                    {verse.textUthmani}
                  </span>
                  <span style={{
                    display: 'inline-block',
                    marginRight: '0.5rem',
                    padding: '0.1rem 0.6rem',
                    backgroundColor: '#e2e8f0',
                    borderRadius: '50%',
                    fontSize: '0.85rem',
                    fontWeight: 600
                  }}>
                    {verse.verseNumber}
                  </span>
                </div>
              ))}
            </div>

            <div style={{
              backgroundColor: '#fef3c7',
              border: '1px solid #fde68a',
              borderRadius: '8px',
              padding: '0.85rem 1.25rem',
              fontSize: '0.9rem',
              color: '#92400e'
            }}>
              <strong>حالة التفاسير (Tafsir Licensing Gate):</strong>
              <p style={{ marginTop: '0.25rem' }}>
                المصادر التفسيرية (ابن كثير، القرطبي، الطبري) قيد تدقيق حقوق النسخ الرقمية (Quarantined / BLOCKED).
                يتم عرض النص القرآني الموثق فقط التزاماً بالأمانة العلمية والقانونية.
              </p>
            </div>
          </div>
        ) : retrievalResult && retrievalResult.status === 'ERROR' ? (
          <div className="query-result-card error-card">
            <h3>خطأ في الاستعلام:</h3>
            <p>{retrievalResult.messageAr}</p>
            <small>{retrievalResult.messageEn} [Code: {retrievalResult.errorCode}]</small>
          </div>
        ) : null}
      </div>

      <div className="attribution-card">
        <h4>بيان المصدر القرآني والتوثيق الأكاديمي:</h4>
        <p>
          <strong>المصدر:</strong> مشروع تنزيل (Tanzil Project) — نص المصحف الشريف بالرسم العثماني برواية حفص عن عاصم (الإصدار 1.1).
        </p>
        <p>
          <strong>الترخيص:</strong> Creative Commons Attribution 3.0 مع شرط النقل المطابق حرفياً (Verbatim Copying).
        </p>
        <p>
          <strong>الرابط الرسمي:</strong> <a href="https://tanzil.net" target="_blank" rel="noreferrer">https://tanzil.net</a>
        </p>
        <p>
          <strong>بصمة التحقق (SHA-256):</strong> <code>{sourceAttribution.sha256Prefix}</code>
        </p>
      </div>
    </div>
  );
};
