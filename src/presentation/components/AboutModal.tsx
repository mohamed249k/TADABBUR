import React from 'react';
import { RubElHizbIcon, XIcon, ShieldAlertIcon } from './Icons';

export interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  language?: 'ar' | 'en';
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, language = 'ar' }) => {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <RubElHizbIcon size={26} color="var(--color-accent)" />
            <h3>{language === 'ar' ? 'عن تطبيق تَدَبُّر' : 'About Tadabbur'}</h3>
          </div>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            <XIcon size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', fontSize: '0.925rem', lineHeight: '1.6' }}>
          <div>
            <h4 style={{ color: 'var(--color-primary)', fontWeight: 700, marginBottom: '0.25rem' }}>
              {language === 'ar' ? 'الرؤية والهدف' : 'Vision & Objective'}
            </h4>
            <p style={{ color: 'var(--color-text-secondary)' }}>
              {language === 'ar'
                ? '«تَدَبُّر» هو مساعد قرآني رقمي متقن، يهدف إلى تمكين المسلمين والباحثين من الوصول الفوري والدقيق لنص الآيات القرآنية الكريمة وتفاسيرها المعتمدة، مع الالتزام التام بالأمانة العلمية والقانونية.'
                : 'Tadabbur is an authentic digital Quranic assistant enabling instant, verified retrieval of the Holy Quran and scholarly exegesis, built with uncompromising devotion to academic and legal integrity.'}
            </p>
          </div>

          <div style={{
            backgroundColor: 'var(--color-primary-surface)',
            border: '1px solid var(--color-border)',
            borderRadius: 'var(--radius-md)',
            padding: '0.85rem 1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', color: 'var(--color-primary)' }}>
              <ShieldAlertIcon size={18} />
              <strong style={{ fontSize: '0.95rem' }}>
                {language === 'ar' ? 'مبدأ حاسم: استرجاع حتمي بدون ذكاء اصطناعي' : 'Critical Principle: Deterministic, Zero AI'}
              </strong>
            </div>
            <p style={{ color: 'var(--color-text-primary)', fontSize: '0.875rem' }}>
              {language === 'ar'
                ? 'هذا التطبيق لا يستخدم أي نماذج ذكاء اصطناعي توليدي (No LLMs, No Generative AI) إطلاقاً. لا يقوم النظام بتأليف أو تلخيص أو إعادة صياغة أي نص ديني. كافة النصوص مسترجعة حرفياً وبشكل قطعي من قواعد البيانات المحلية المخزنة في جهازك.'
                : 'This application strictly employs NO generative AI models or LLMs. It never hallucinates, synthesizes, or paraphrases religious texts. All verses are retrieved verbatim from locally verified databases.'}
            </p>
          </div>

          <div>
            <h4 style={{ color: 'var(--color-primary)', fontWeight: 700, marginBottom: '0.25rem' }}>
              {language === 'ar' ? 'التوثيق الأكاديمي وترخيص المصدر القرآني' : 'Scripture Provenance & License'}
            </h4>
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: '0.35rem', color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
              <li>• <strong>{language === 'ar' ? 'المصدر المعتمد:' : 'Source:'}</strong> Tanzil Project (مشروع تنزيل القرآني الدولي)</li>
              <li>• <strong>{language === 'ar' ? 'النسخة:' : 'Edition:'}</strong> Tanzil Quran Text (Uthmani, Version 1.1)</li>
              <li>• <strong>{language === 'ar' ? 'الرواية:' : 'Recitation:'}</strong> حفص عن عاصم بالرسم العثماني المصحفي</li>
              <li>• <strong>{language === 'ar' ? 'الترخيص:' : 'License:'}</strong> Creative Commons Attribution 3.0 (بشرط النقل المطابق حرفياً)</li>
              <li>• <strong>{language === 'ar' ? 'بصمة التحقق SHA-256:' : 'SHA-256 Hash:'}</strong> <code style={{ fontSize: '0.8rem', wordBreak: 'break-all' }}>6933e133dd56db772827e85cbaea2a5df1076f7a637a8b417e20ecba095e7d95</code></li>
              <li>• <strong>{language === 'ar' ? 'الموقع الرسمي:' : 'Official URL:'}</strong> <a href="https://tanzil.net" target="_blank" rel="noreferrer" style={{ color: 'var(--color-primary)', textDecoration: 'underline' }}>https://tanzil.net</a></li>
            </ul>
          </div>

          <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
            <button type="button" className="btn-primary" onClick={onClose} style={{ width: '100%' }}>
              {language === 'ar' ? 'إغلاق' : 'Close'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
