/**
 * Tafsir Quality & Verification Status Transparency Helper
 *
 * Centralizes per-record quality classification and plain-language Arabic/English
 * user explanations without conflating structurally checked passages with
 * source-verified passages, and strictly quarantining excluded entries.
 */

import { TafsirEntry } from './models';

export type ResolvedQualityTier =
  | 'SOURCE_VERIFIED'
  | 'STRUCTURALLY_CHECKED'
  | 'AL_MUYASSAR_VERIFIED'
  | 'QUARANTINED';

export interface TafsirQualityInfo {
  tier: ResolvedQualityTier;
  shortLabelAr: string;
  shortLabelEn: string;
  statementAr: string;
  statementEn: string;
  explanationAr: string;
  explanationEn: string;
  isQuarantined: boolean;
}

export function isQuarantinedEntry(entry: Partial<TafsirEntry> | null | undefined): boolean {
  if (!entry) return false;
  return (
    entry.qualityTier === 'QUARANTINED' ||
    entry.verificationStatus === 'quarantined' ||
    entry.verificationStatus === 'needs_review'
  );
}

export function resolveTafsirQualityInfo(entry: TafsirEntry): TafsirQualityInfo {
  if (isQuarantinedEntry(entry)) {
    return {
      tier: 'QUARANTINED',
      shortLabelAr: 'مستبعد للمراجعة',
      shortLabelEn: 'Quarantined',
      statementAr: 'هذا المقطع قيد المراجعة العلمية وغير متاح في النسخة المعتمدة',
      statementEn: 'This record is excluded for scholarly review.',
      explanationAr: 'تم استبعاد هذا المقطع لوجود خلل بنيوي أو حاجة لمطابقة إضافية مع النسخة الأصلية.',
      explanationEn: 'Excluded due to structural checks pending manual verification against original pages.',
      isQuarantined: true
    };
  }

  if (entry.sourceId === 'al-muyassar') {
    return {
      tier: 'AL_MUYASSAR_VERIFIED',
      shortLabelAr: 'نص مضبوط',
      shortLabelEn: 'Verified Edition',
      statementAr: 'نص مضبوط من طبعة مجمع الملك فهد المعتمدة',
      statementEn: 'Text verified from the King Fahd Complex edition',
      explanationAr:
        'يُعرض هذا المقطع من الطبعة الثانية المنقحة للتفسير الميسّر الصادرة عن مجمع الملك فهد لطباعة المصحف الشريف (1430هـ)، ضمن المقاطع النشطة بعد استبعاد النصوص التي تحتاج لمراجعة.',
      explanationEn:
        'Sourced from the 2nd Revised Edition of Al-Tafsir Al-Muyassar published by the King Fahd Complex (1430 AH / 2009), from the verified active records.',
      isQuarantined: false
    };
  }

  const isSourceVerified =
    entry.qualityTier === 'SOURCE_VERIFIED' ||
    entry.verificationStatus === 'source_verified' ||
    entry.verificationStatus === 'manually_verified_corrected';

  if (isSourceVerified) {
    return {
      tier: 'SOURCE_VERIFIED',
      shortLabelAr: 'مراجَع مقابل الأصل',
      shortLabelEn: 'Source Verified',
      statementAr: 'تمت مراجعة النص مقابل النسخة الأصلية',
      statementEn: 'Text reviewed against the original edition',
      explanationAr:
        'تمت مقارنة هذا المقطع ومراجعة نصه وحدود آياته مباشرة مقابل الصفحات المصورة من طبعة دار ابن حزم المعتمدة (1419هـ).',
      explanationEn:
        'This specific passage and its verse mapping were reviewed directly against the scanned pages of the Dar Ibn Hazm printed edition (1419 AH).',
      isQuarantined: false
    };
  }

  return {
    tier: 'STRUCTURALLY_CHECKED',
    shortLabelAr: 'فحص آلي',
    shortLabelEn: 'Structurally Checked',
    statementAr: 'تم فحص الاستخراج والربط آليًا، ولم تتم المراجعة النصية اليدوية بالكامل',
    statementEn: 'Extracted & mapped automatically; full manual proofreading pending',
    explanationAr:
      'تم التحقق آليًا من سلامة ترتيب السورة وربط الآيات واستبعاد المقاطع المختلة بنيوياً، لكن هذا المقطع بعينه لم يُقارن كلمة بكلمة بالنسخة المصورة بعد؛ لذا قد تظهر آثار يسيرة من الرقمنة الآلية.',
    explanationEn:
      'This passage passed automated structural and verse-boundary integrity checks, but has not yet undergone word-for-word manual comparison against scanned pages.',
    isQuarantined: false
  };
}
