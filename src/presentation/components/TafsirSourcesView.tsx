import React from 'react';
import { ShieldAlertIcon, InfoIcon } from './Icons';

export interface TafsirSourcesViewProps {
  language?: 'ar' | 'en';
}

interface TafsirSourceAudit {
  id: string;
  nameAr: string;
  nameEn: string;
  authorAr: string;
  authorEn: string;
  deathYearH: number;
  descriptionAr: string;
  descriptionEn: string;
  status: 'BLOCKED' | 'PENDING_VALIDATION' | 'APPROVED';
  reasonAr: string;
  reasonEn: string;
}

const SOURCES: TafsirSourceAudit[] = [
  {
    id: 'ibn-kathir',
    nameAr: 'تفسير القرآن العظيم (تفسير ابن كثير)',
    nameEn: 'Tafsir al-Qur\'an al-Azim (Ibn Kathir)',
    authorAr: 'الحافظ عماد الدين أبو الفداء إسماعيل بن كثير القرشي الدمشقي',
    authorEn: 'Ismail ibn Kathir (d. 774 AH)',
    deathYearH: 774,
    descriptionAr: 'من أشهر كتب التفسير بالمأثور، يعتمد على تفسير القرآن بالقرآن، ثم بالسنة النبوية، ثم بأقوال الصحابة والتابعين مع عناية خاصة بالأحاديث والروايات.',
    descriptionEn: 'The foremost traditional exegesis by transmitted reports (Tafsir bil-Ma\'thur), emphasizing Quran-by-Quran interpretation and prophetic traditions.',
    status: 'BLOCKED',
    reasonAr: 'المتن التراثي الأصلي في الملك العام، لكن النسخ الرقمية المتاحة على الويب مشتقة من طبعات معاصرة محققة ذات حقوق طباعة ونشر. تم حجب استيراده لحين تدقيق نسخة إلكترونية محررة ومصرح بتداولها قانونياً.',
    reasonEn: 'Original text is in public domain, but modern electronic editions bear typography and editorial copyrights. Quarantined until legally certified text provenance is established.'
  },
  {
    id: 'al-qurtubi',
    nameAr: 'الجامع لأحكام القرآن (تفسير القرطبي)',
    nameEn: 'Al-Jami\' li-Ahkam al-Qur\'an (Al-Qurtubi)',
    authorAr: 'الإمام أبو عبد الله محمد بن أحمد بن أبي بكر بن فرح الأنصاري الخزرجي القرطبي',
    authorEn: 'Abu Abd Allah al-Qurtubi (d. 671 AH)',
    deathYearH: 671,
    descriptionAr: 'موسوعة فقهية وتفسيرية شاملة، ركزت على استنباط الأحكام الشرعية ومسائل الفقه مع بيان لغة العرب والمسائل النحوية والقراءات القرآنية.',
    descriptionEn: 'Comprehensive legal and jurisprudential exegesis focusing on legal rulings, Arabic linguistics, and variant recitations.',
    status: 'BLOCKED',
    reasonAr: 'حجم الكتاب ضخم جداً ويتطلب مراجعة شاملة لسلامة النص الرقمي من سقط الطباعة والتأكد من عدم انتهاك حقوق المحققين المعاصرين.',
    reasonEn: 'Massive corpus requiring rigorous digital OCR verification to prevent typographic defects and ensure no contemporary scholarly rights are infringed.'
  },
  {
    id: 'al-tabari',
    nameAr: 'جامع البيان عن تأويل آي القرآن (تفسير الطبري)',
    nameEn: 'Jami\' al-Bayan \'an Ta\'wil Ay al-Qur\'an (Al-Tabari)',
    authorAr: 'الإمام محمد بن جرير بن يزيد بن كثير بن غالب الطبري',
    authorEn: 'Muhammad ibn Jarir al-Tabari (d. 310 AH)',
    deathYearH: 310,
    descriptionAr: 'أم كتب التفسير بالمأثور وأعظمها قدراً، جمع فيه الإمام الطبري الروايات المسندة عن السلف مع الترجيح والتوجيه اللغوي الدقيق.',
    descriptionEn: 'The monumental foundational reference of Quranic exegesis, compiling chains of transmission from the earliest companions and successors.',
    status: 'BLOCKED',
    reasonAr: 'قيد الحجر المنهجي حتى إعداد حزمة بيانات منفصلة ذات بصمة تحقق تشفيرية SHA-256 محققة بصورة مستقلة ومجردة من حقوق النشر التجارية.',
    reasonEn: 'Systematically quarantined pending dedicated open-source data packaging with verifiable SHA-256 cryptographic checksums.'
  }
];

export const TafsirSourcesView: React.FC<TafsirSourcesViewProps> = ({ language = 'ar' }) => {
  return (
    <div className="view-container">
      <div className="view-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
          <ShieldAlertIcon size={28} />
          <div>
            <h2 className="view-card-title" style={{ margin: 0 }}>
              {language === 'ar' ? 'بوابة تراخيص التفسير والأمانة العلمية' : 'Scholarly Integrity & Tafsir Licensing Gate'}
            </h2>
            <p className="view-card-subtitle" style={{ margin: 0 }}>
              {language === 'ar'
                ? 'التدقيق القانوني والأكاديمي لأمهات كتب التفسير ومصادر المحتوى الرقمي'
                : 'Legal & Academic Audit Status for Classical Exegesis Corpora'}
            </p>
          </div>
        </div>

        <div style={{
          backgroundColor: 'var(--color-bg-secondary)',
          border: '1px solid var(--color-border)',
          borderRadius: 'var(--radius-md)',
          padding: '1rem',
          fontSize: '0.9rem',
          lineHeight: '1.6',
          color: 'var(--color-text-primary)'
        }}>
          <strong>{language === 'ar' ? 'سياسة المشروع الثابتة في الملكية الفكرية:' : 'Tadabbur IP Policy:'}</strong>
          <p style={{ marginTop: '0.35rem' }}>
            {language === 'ar'
              ? 'يلتزم مشروع «تَدَبُّر» التزاماً صارماً بالأمانة العلمية وعدم استيراد أو توزيع أي محتوى ديني أو تفسيري ما لم يتم التحقق القطعي من ترخيصه القانوني وسلامة نسبته الرقمية. النص القرآني المعتمد حالياً مأخوذ بالكامل من مشروع تنزيل (Tanzil Project v1.1) برخصة المشاع الإبداعي 3.0.'
              : 'Tadabbur maintains strict commitment to scholarly integrity: no exegesis text is bundled or redistributed without certified digital provenance and distribution authorization. The Holy Quran text is sourced exclusively from the Tanzil Project (v1.1) under CC-BY 3.0.'}
          </p>
        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {SOURCES.map((src) => (
          <div key={src.id} className="view-card" style={{ margin: 0 }}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', color: 'var(--color-primary)', fontWeight: 700, margin: 0 }}>
                  {language === 'ar' ? src.nameAr : src.nameEn}
                </h3>
                <small style={{ color: 'var(--color-text-secondary)', fontSize: '0.85rem' }}>
                  {language === 'ar' ? src.authorAr : src.authorEn} (توفي {src.deathYearH} هـ)
                </small>
              </div>

              <span style={{
                backgroundColor: 'var(--color-warning-surface)',
                color: 'var(--color-warning)',
                border: '1px solid var(--color-warning-border)',
                padding: '0.2rem 0.65rem',
                borderRadius: 'var(--radius-full)',
                fontSize: '0.75rem',
                fontWeight: 700
              }}>
                {language === 'ar' ? 'مُعلّق للتدقيق (BLOCKED)' : 'Quarantined (BLOCKED)'}
              </span>
            </div>

            <p style={{ fontSize: '0.925rem', color: 'var(--color-text-primary)', marginBottom: '0.75rem', lineHeight: '1.6' }}>
              {language === 'ar' ? src.descriptionAr : src.descriptionEn}
            </p>

            <div style={{
              backgroundColor: 'var(--color-bg-secondary)',
              borderInlineStart: '4px solid var(--color-warning)',
              padding: '0.65rem 0.85rem',
              borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
              fontSize: '0.825rem',
              color: 'var(--color-text-secondary)'
            }}>
              <strong>{language === 'ar' ? 'سبب التعليق التحفظي:' : 'Quarantine Rationale:'} </strong>
              {language === 'ar' ? src.reasonAr : src.reasonEn}
            </div>
          </div>
        ))}
      </div>

      <div className="view-card" style={{ marginTop: '1.5rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <InfoIcon size={20} />
          <h3 style={{ fontSize: '1.05rem', color: 'var(--color-primary)', margin: 0 }}>
            {language === 'ar' ? 'خارطة الطريق التقنية للمرحلة القادمة (Phase 4):' : 'Phase 4 Technical Roadmap:'}
          </h3>
        </div>
        <p style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)', lineHeight: '1.6' }}>
          {language === 'ar'
            ? 'سيتم توفير كتب التفسير لاحقاً كـ «حزم بيانات اختيارية قابلة للتنزيل والتثبيت المحلي» (Downloadable Offline Data Packages) بعد التحقق التام من التراخيص وتدقيق ملفات البصمات التشفيرية، مع إمكانية حذف أي حزمة أو إدارتها محلياً بشكل مستقل.'
            : 'Scholarly Tafsir works will be provided in Phase 4 as optional downloadable local packages after rigorous digital rights verification and cryptographic checksum validation.'}
        </p>
      </div>
    </div>
  );
};
