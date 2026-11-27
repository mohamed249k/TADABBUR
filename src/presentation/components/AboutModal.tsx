import React from 'react';
import { RubElHizbIcon, XIcon, ShieldAlertIcon, CheckIcon } from './Icons';

export interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: 'ar' | 'en';
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, language = 'ar' }) => {
  if (!isOpen) return null;
  const isAr = language === 'ar';

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="about-modal-title">
      <div className="about-modal-dialog" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="about-modal-header">
          <div className="about-brand-row">
            <RubElHizbIcon size={30} color="var(--color-primary)" />
            <div>
              <h3 id="about-modal-title" className="about-dialog-title">{isAr ? 'عن تطبيق تَدَبُّر' : 'About Tadabbur'}</h3>
              <span className="about-dialog-subline">TADABBUR — Digital Quran & Tafsir Sanctuary</span>
            </div>
          </div>
          <button type="button" className="btn-util-icon" onClick={onClose} aria-label="Close dialog">
            <XIcon size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="about-modal-scroll">
          {/* Section 1: What is Tadabbur */}
          <div className="about-section">
            <h4 className="about-section-title">{isAr ? 'ما هو تَدَبُّر؟' : 'What is Tadabbur?'}</h4>
            <p className="about-lead-text">
              {isAr
                ? 'تَدَبُّر هو تطبيق يهدف إلى تقريب معاني القرآن الكريم وتسهيل فهم الآيات، من خلال تجربة تجمع بين تصفح المصحف والاطلاع على التفسير والسؤال عن معاني الآيات.'
                : 'Tadabbur is an application dedicated to bringing the meanings of the Holy Quran closer and facilitating verse comprehension through a seamless experience uniting scripture recitation, exegesis study, and conversational inquiry.'}
            </p>
          </div>

          {/* Section 2: What Can Users Do */}
          <div className="about-section">
            <h4 className="about-section-title">{isAr ? 'ماذا يمكنك أن تفعل؟' : 'What Can You Do?'}</h4>
            <div className="about-features-grid">
              <div className="about-feature-item">
                <CheckIcon size={16} />
                <span>{isAr ? 'تصفح سور وآيات القرآن الكريم بالرسم العثماني الموثق.' : 'Browse Quranic Surahs and verses in authentic Uthmani script.'}</span>
              </div>
              <div className="about-feature-item">
                <CheckIcon size={16} />
                <span>{isAr ? 'قراءة «التفسير الميسّر» وتفسير «ابن كثير» عند توفر المحتوى.' : 'Read Al-Muyassar and Ibn Kathir exegesis where available.'}</span>
              </div>
              <div className="about-feature-item">
                <CheckIcon size={16} />
                <span>{isAr ? 'التبديل الفوري بين مصادر التفسير بسهولة وبدون استبدال صامت.' : 'Easily switch between exegesis sources with zero silent fallbacks.'}</span>
              </div>
              <div className="about-feature-item">
                <CheckIcon size={16} />
                <span>{isAr ? 'البحث عن آية أو موضوع أو اسم سورة بسرعة فائقة.' : 'Search for verses, topics, or Surahs with instant local matching.'}</span>
              </div>
              <div className="about-feature-item">
                <CheckIcon size={16} />
                <span>{isAr ? 'طرح أسئلة حول الآيات باستخدام المحتوى المحلي المتاح.' : 'Ask questions about verses using bundled local scholarly content.'}</span>
              </div>
              <div className="about-feature-item">
                <CheckIcon size={16} />
                <span>{isAr ? 'حفظ الآيات المفضلة والرجوع إليها في أي وقت.' : 'Bookmark cherished verses and revisit them offline.'}</span>
              </div>
              <div className="about-feature-item">
                <CheckIcon size={16} />
                <span>{isAr ? 'الاستفادة من البيانات المحملة بالكامل دون الحاجة إلى إنترنت.' : 'Use all features 100% offline without network connectivity.'}</span>
              </div>
            </div>
          </div>

          {/* Section 3: Important Transparency */}
          <div className="about-section transparency-box">
            <div className="transparency-header">
              <ShieldAlertIcon size={18} />
              <h4>{isAr ? 'الأمانة العلمية والشفافية' : 'Scientific Integrity & Transparency'}</h4>
            </div>
            <ul className="transparency-list">
              <li>
                <strong>{isAr ? 'محتوى محلي بالكامل:' : 'Fully Local Content:'}</strong>{' '}
                {isAr
                  ? 'يعمل التطبيق بالاعتماد الكامل على المحتوى المحلي المتاح للقرآن الكريم والتفاسير المخزنة على جهازك.'
                  : 'The application operates strictly relying on locally bundled scripture and exegesis data on your device.'}
              </li>
              <li>
                <strong>{isAr ? 'استرجاع حتمي بدون ذكاء توليدي:' : 'Deterministic Retrieval, Zero Generative AI:'}</strong>{' '}
                {isAr
                  ? 'يعتمد المساعد على نظام استرجاع حتمي وموثق، وليس على نموذج ذكاء اصطناعي توليدي، حرصاً على قدسية النص القرآني وعدم اختلاق أو تأليف أي تفسير.'
                  : 'The assistant relies on deterministic local retrieval, not a generative AI model, ensuring zero hallucination or artificial paraphrasing.'}
              </li>
              <li>
                <strong>{isAr ? 'مستويات جودة التفسير والشفافية:' : 'Exegesis Availability & Quality Tiers:'}</strong>{' '}
                {isAr
                  ? 'نميّز داخل كل مقطع معروض بين المقاطع التي تمت مراجعتها مباشرة مقابل النسخة الأصلية، والمقاطع التي فُحص استخراجها وربطها آلياً ولم تُراجع يدوياً بالكامل، كما تُستبعد المقاطع المحجورة عن الإنتاج وتُذكر حالة الغياب صراحة دون استبدال صامت.'
                  : 'Each displayed Tafsir passage distinguishes manually source-verified records from structurally checked records, quarantined passages remain excluded, and missing commentary is stated honestly without silent fallback.'}
              </li>
              <li>
                <strong>{isAr ? 'التوثيق الأكاديمي الصريح:' : 'Explicit Scholarly Citation:'}</strong>{' '}
                {isAr
                  ? 'يتم توثيق كل نص قرآني وتفسيري وعزوه بدقة إلى طبعته الأصلية المعتمدة.'
                  : 'Every verse and commentary is rigorously attributed to its authoritative verified edition.'}
              </li>
            </ul>
          </div>

          {/* Section 4: Charitable Charter & Attribution */}
          <div className="about-section charity-section">
            <h4 className="about-section-title">{isAr ? 'مشروع صدقة جارية' : 'Charitable Charter'}</h4>
            <p className="charity-statement">
              {isAr
                ? '«تَدَبُّر» — مشروع صدقة جارية بإذن الله، يهدف إلى تيسير فهم القرآن الكريم وتفسيره وتقريب معانيه لكل مسلم.'
                : '“Tadabbur” is an ongoing charitable project (Sadaqah Jariyah), dedicated to facilitating the understanding and reflection upon the Holy Quran and its authoritative exegesis for every Muslim.'}
            </p>
            <div className="developer-tag">
              <span>{isAr ? 'إعداد وتطوير: محمد كرم إبراهيم.' : 'Engineered & Developed by: Mohamed Karam Ibrahim.'}</span>
            </div>
          </div>

          {/* Section 5: Legal & IP Boundaries */}
          <div className="about-section legal-section">
            <p>
              {isAr
                ? 'جميع الحقوق محفوظة للمشروع من حيث البرمجة والتصميم والهوية البصرية، ولا تشمل هذه الحقوق ملكية النصوص الأصلية أو كتب التفسير.'
                : 'All rights reserved to the project regarding software code, interaction design, and visual brand identity. These rights do not imply ownership of original exegesis texts or sacred scriptures.'}
            </p>
            <p style={{ marginTop: '0.4rem' }}>
              {isAr
                ? 'تم إدراج مصادر التفسير بعد الحصول على الموافقات اللازمة، وفق نطاق الموافقات الخاصة بكل مصدر.'
                : 'Tafsir sources are integrated based on necessary permissions obtained from relevant rights holders, in accordance with the specific scope of authorization for each source.'}
            </p>
          </div>

          {/* Section 6: Verified Edition Citations */}
          <div className="about-section editions-section">
            <h4 className="about-section-title">{isAr ? 'الطبعات والمصادر المعتمدة' : 'Verified Scholarly Editions'}</h4>
            <div className="editions-list">
              <div className="edition-item">
                <span className="edition-bullet" />
                <div>
                  <strong>{isAr ? 'النص القرآني الشريف:' : 'Quranic Scripture:'}</strong>{' '}
                  <span>{isAr ? 'مشروع تنزيل (Tanzil Project v1.1) — برواية حفص عن عاصم بالرسم العثماني.' : 'Tanzil Project (Uthmani v1.1) in Hafs recitation.'}</span>
                </div>
              </div>
              <div className="edition-item">
                <span className="edition-bullet dot-green" />
                <div>
                  <strong>{isAr ? 'التفسير الميسّر:' : 'Al-Tafsir Al-Muyassar:'}</strong>{' '}
                  <span>{isAr ? 'مجمع الملك فهد لطباعة المصحف الشريف بالمدينة المنورة (ط2، 1430هـ / 2009م).' : 'King Fahd Complex for Printing the Holy Quran (2nd ed., 1430 AH / 2009 CE).'}</span>
                </div>
              </div>
              <div className="edition-item">
                <span className="edition-bullet dot-amber" />
                <div>
                  <strong>{isAr ? 'تفسير القرآن العظيم (ابن كثير):' : 'Tafsir Ibn Kathir:'}</strong>{' '}
                  <span>{isAr ? 'طبعة دار ابن حزم للطباعة والنشر والتوزيع — بيروت (ط1، 1419هـ / 1998م).' : 'Dar Ibn Hazm Edition (Beirut, 1st ed., 1419 AH / 1998 CE).'}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Close Action */}
        <div className="about-modal-footer">
          <button type="button" className="btn-close-about" onClick={onClose}>
            {isAr ? 'تم وفهمت الفكرة' : 'Understood & Close'}
          </button>
        </div>
      </div>
    </div>
  );
};
