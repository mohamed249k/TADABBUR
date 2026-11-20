/**
 * Deterministic text normalizer for Tadabbur search engine.
 * Converts numerals, removes diacritics, and normalizes Arabic orthography
 * strictly for indexing and matching purposes.
 * Original Uthmani script is NEVER modified by this module.
 */

const EASTERN_NUMERALS_MAP: Record<string, string> = {
  '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
  '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9'
};

const TASHKEEL_REGEX = /[\u064B-\u0652\u0670\u06D6-\u06ED]/g; // Fathatan, Dammatan, Kasratan, Fatha, Damma, Kasra, Shadda, Sukun, Quranic marks
const TATWEEL_REGEX = /\u0640/g; // Tatweel / Kashida: ـ

export function convertEasternNumerals(input: string): string {
  return input.replace(/[٠-٩]/g, (digit) => EASTERN_NUMERALS_MAP[digit] ?? digit);
}

export function stripTashkeel(text: string): string {
  return text.replace(TASHKEEL_REGEX, '').replace(TATWEEL_REGEX, '');
}

export function normalizeArabicLetters(text: string): string {
  return text
    .replace(/[أإآٱ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي');
}

export function stripHtml(text: string): string {
  return text.replace(/<[^>]*>/g, '');
}

export function normalizeForSearch(input: string): string {
  if (!input) return '';
  const noHtml = stripHtml(input);
  const convertedNumerals = convertEasternNumerals(noHtml);
  const stripped = stripTashkeel(convertedNumerals);
  const normalized = normalizeArabicLetters(stripped);
  return normalized.trim().toLowerCase();
}
