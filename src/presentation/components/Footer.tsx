import React from 'react';
import { RubElHizbIcon } from './Icons';

export interface FooterProps {
  language?: 'ar' | 'en';
}

export const Footer: React.FC<FooterProps> = ({ language = 'ar' }) => {
  const isAr = language === 'ar';

  return (
    <footer className="app-footer" role="contentinfo">
      <div className="footer-inner-wrapper">
        {/* Project Identity */}
        <div className="footer-brand-header">
          <div className="footer-brand-emblem">
            <RubElHizbIcon size={20} color="var(--color-primary)" />
          </div>
          <span className="footer-brand-title">
            {isAr ? 'تَدَبُّر | TADABBUR' : 'TADABBUR | تَدَبُّر'}
          </span>
        </div>

        {/* Compact Cohesive Legal & Developer Notice */}
        <div className="footer-main-text">
          <p className="footer-charity-statement">
            {isAr ? (
              <>
                «تَدَبُّر» — مشروع صدقة جارية بإذن الله، يهدف إلى تيسير فهم القرآن الكريم وتفسيره وتقريب معانيه لكل مسلم.
                {' '}
                <strong className="footer-dev-name">إعداد وتطوير: محمد كرم إبراهيم.</strong>
              </>
            ) : (
              <>
                “Tadabbur” is an ongoing charitable initiative (Sadaqah Jariyah), dedicated to facilitating the understanding and reflection upon the Holy Quran.
                {' '}
                <strong className="footer-dev-name">Engineered & Developed by: Mohamed Karam Ibrahim.</strong>
              </>
            )}
          </p>
          <p className="footer-legal-notice">
            {isAr ? (
              <>جميع الحقوق محفوظة للمشروع من حيث البرمجة والتصميم والهوية البصرية، ولا تشمل هذه الحقوق ملكية النصوص الأصلية أو كتب التفسير. تم إدراج مصادر التفسير بعد الحصول على الموافقات اللازمة، وفق نطاق الموافقات الخاصة بكل مصدر.</>
            ) : (
              <>All rights reserved to the project regarding code, design, and visual brand identity, excluding original sacred scripture and classical texts. Integrated under verified academic scopes.</>
            )}
          </p>
        </div>

        {/* Academic Edition Provenance Chips */}
        <div className="footer-provenance-chips">
          <div className="provenance-chip" title="مشروع تنزيل">
            <span className="provenance-dot" />
            <span>{isAr ? 'المصحف: تنزيل (الرسم العثماني v1.1)' : 'Quran: Tanzil (Uthmani v1.1)'}</span>
          </div>

          <div className="provenance-chip" title="مجمع الملك فهد">
            <span className="provenance-dot dot-emerald" />
            <span>{isAr ? 'التفسير الميسّر: مجمع الملك فهد (ط2، 1430هـ)' : 'Al-Muyassar: King Fahd Complex (1430 AH)'}</span>
          </div>

          <div className="provenance-chip" title="دار ابن حزم">
            <span className="provenance-dot dot-amber" />
            <span>{isAr ? 'تفسير ابن كثير: دار ابن حزم (بيروت، 1419هـ)' : 'Ibn Kathir: Dar Ibn Hazm (1419 AH)'}</span>
          </div>
        </div>

        {/* Copyright Subline */}
        <div className="footer-subline">
          <span>{isAr ? 'تَدَبُّر © 1446هـ / 2026م — متاح للجميع لوجه الله تعالى' : 'Tadabbur © 1446 AH / 2026 AD — Dedicated for the Sake of Allah'}</span>
        </div>
      </div>
    </footer>
  );
};
