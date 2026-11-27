import React, { useState, useEffect } from 'react';
import { TafsirEntry } from '../../domain/models';
import { resolveTafsirQualityInfo } from '../../domain/tafsirQuality';
import { CheckIcon, InfoIcon, ChevronDownIcon, ChevronUpIcon } from './Icons';

export interface TafsirQualityBadgeProps {
  entry: TafsirEntry;
  language?: 'ar' | 'en';
  compact?: boolean;
}

export const TafsirQualityBadge: React.FC<TafsirQualityBadgeProps> = ({
  entry,
  language = 'ar',
  compact = false
}) => {
  const isAr = language === 'ar';
  const [isExpanded, setIsExpanded] = useState<boolean>(false);

  // Reset explanation collapse cleanly whenever displayed passage changes
  useEffect(() => {
    setIsExpanded(false);
  }, [entry.id]);

  const info = resolveTafsirQualityInfo(entry);
  if (info.isQuarantined) return null;

  const isSourceVerified = info.tier === 'SOURCE_VERIFIED';
  const isMuyassar = info.tier === 'AL_MUYASSAR_VERIFIED';

  const tierClass = isSourceVerified
    ? 'tier-source-verified'
    : isMuyassar
      ? 'tier-muyassar'
      : 'tier-structurally-checked';

  return (
    <div
      className={`tafsir-quality-indicator ${tierClass} ${compact ? 'is-compact' : ''}`}
      data-quality-tier={info.tier}
      data-entry-id={entry.id}
    >
      <button
        type="button"
        className="quality-indicator-trigger"
        onClick={() => setIsExpanded((prev) => !prev)}
        aria-expanded={isExpanded}
        title={isAr ? 'اضغط لعرض توضيح حالة المراجعة' : 'Tap to view verification details'}
      >
        <span className="quality-trigger-main">
          <span className="quality-status-icon" aria-hidden="true">
            {isSourceVerified || isMuyassar ? <CheckIcon size={14} /> : <InfoIcon size={14} />}
          </span>
          <span className="quality-statement-text">
            {isAr ? info.statementAr : info.statementEn}
          </span>
        </span>

        <span className="quality-more-hint">
          <span>{isExpanded ? (isAr ? 'إخفاء' : 'Hide') : (isAr ? 'توضيح' : 'Details')}</span>
          {isExpanded ? <ChevronUpIcon size={14} /> : <ChevronDownIcon size={14} />}
        </span>
      </button>

      {isExpanded && (
        <div className="quality-explanation-panel" role="note">
          <p className="quality-explanation-text">
            {isAr ? info.explanationAr : info.explanationEn}
          </p>
          <div className="quality-explanation-meta">
            <span>
              {isAr ? `نطاق المقطع: الآيات (${entry.fromAyah}–${entry.toAyah})` : `Passage range: ${entry.fromAyah}–${entry.toAyah}`}
            </span>
            {entry.pageStart && (
              <span>
                {entry.pageEnd && entry.pageEnd !== entry.pageStart
                  ? (isAr ? `الصفحة: ${entry.pageStart}–${entry.pageEnd}` : `Pages: ${entry.pageStart}–${entry.pageEnd}`)
                  : (isAr ? `الصفحة: ${entry.pageStart}` : `Page: ${entry.pageStart}`)}
              </span>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
