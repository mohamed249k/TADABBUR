import React, { useState } from 'react';
import { parseQuranQuery, ParseQueryResult } from './core/search/parser';
import './index.css';

export const App: React.FC = () => {
  const [query, setQuery] = useState('تفسير الآية 255 من سورة البقرة');
  const [result, setResult] = useState<ParseQueryResult>(() => parseQuranQuery('تفسير الآية 255 من سورة البقرة'));

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setResult(parseQuranQuery(query));
  };

  return (
    <div className="app-container">
      <header>
        <h1>تَدَبُّر | TADABBUR</h1>
        <p>مساعد التفسير القرآني الموثق — بدون ذكاء توليدي وبأعلى درجات الدقة والتحقق</p>
      </header>

      <div className="phase1-banner">
        <strong>المرحلة الأولى: الأساس التقني وتدقيق المصادر (Phase 1 Baseline)</strong>
        <p>تم تأسيس المعمارية التقنية، وهيكلة قاعدة البيانات، والمدقق الحتمي للمدخلات، وتدقيق التراخيص الشرعية والقانونية.</p>
      </div>

      <div className="search-box">
        <form onSubmit={handleSearch} className="search-input-group">
          <input
            type="text"
            className="search-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="اكتب اسم السورة ورقم الآية (مثال: البقرة 255 أو آل عمران 13-15)"
          />
          <button type="submit" className="search-btn">
            فحص الاستعلام
          </button>
        </form>

        {result.status === 'SUCCESS' ? (
          <div className="query-result-card">
            <h3>نتيجة تحليل الاستعلام الحتمي (Deterministic Resolution):</h3>
            <p><strong>السورة:</strong> سورة {result.surah.nameAr} ({result.surah.nameEn}) — رقم {result.surah.id}</p>
            <p><strong>الآيات المطلوبة:</strong> {result.ayahs.join('، ')}</p>
            <p><strong>إجمالي آيات السورة:</strong> {result.surah.totalVerses} آية ({result.surah.revelationType})</p>
            <p><strong>نوع الاستعلام:</strong> {result.isWholeSurah ? 'كامل السورة' : result.ayahs.length > 1 ? 'مجموعة آيات' : 'آية مفردة'}</p>
          </div>
        ) : (
          <div className="query-result-card error-card">
            <h3>خطأ في التحقق من المدخلات:</h3>
            <p>{result.messageAr}</p>
            <small>{result.messageEn} [Code: {result.errorCode}]</small>
          </div>
        )}
      </div>

      <div className="attribution-card">
        <h4>بيان المصادر والتوثيق الأكاديمي:</h4>
        <p><strong>النص القرآني:</strong> معتمد بالرسم العثماني المطابق لمصحف المدينة النبوية من مشروع تنزيل (Tanzil Project) بترخيص CC-BY 3.0.</p>
        <p><strong>التفاسير المعتمدة:</strong> تفسير القرآن العظيم (ابن كثير) كمصدر افتراضي مع التحقق من سلامة الأسانيد وتوزيع النطاقات.</p>
      </div>
    </div>
  );
};
