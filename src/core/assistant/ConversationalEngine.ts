/**
 * Conversational Engine for Tadabbur
 *
 * Simulates a modern conversational assistant experience through 100%
 * deterministic natural language processing, entity extraction, and local
 * Quran retrieval.
 *
 * CRITICAL PRODUCT LAW:
 * Contains ABSOLUTELY NO GENERATIVE AI, LLMs, or external APIs.
 * All responses are produced through deterministic routing and verified source data.
 */

import { QuranRetrievalEngine } from '../retrieval/QuranRetrievalEngine';
import { ChatMessage } from '../../domain/conversation';

export interface AssistantResponse {
  message: ChatMessage;
  suggestedPrompts: string[];
}

// Famous Quranic passage shortcuts mapped to canonical query formats
export const FAMOUS_PASSAGES: Array<{ patterns: RegExp[]; resolvedQuery: string }> = [
  {
    patterns: [
      /آية\s*الكرسي/i,
      /اية\s*الكرسي/i,
      /ayat\s*(?:al|ul)?[- ]?kursi/i,
      /verse\s*of\s*the\s*throne/i
    ],
    resolvedQuery: 'البقرة 255'
  },
  {
    patterns: [
      /خواتيم\s*(?:سورة\s*)?البقرة/i,
      /آخر\s*(?:آيتين\s*من\s*)?البقرة/i,
      /آمن\s*الرسول/i,
      /امن\s*الرسول/i
    ],
    resolvedQuery: 'البقرة 285-286'
  },
  {
    patterns: [
      /آية\s*الدين/i,
      /اية\s*الدين/i,
      /اطول\s*آية/i,
      /أطول\s*آية/i
    ],
    resolvedQuery: 'البقرة 282'
  },
  {
    patterns: [
      /آية\s*النور/i,
      /اية\s*النور/i,
      /verse\s*of\s*light/i
    ],
    resolvedQuery: 'النور 35'
  },
  {
    patterns: [
      /عشر\s*آيات\s*من\s*(?:سورة\s*)?الكهف/i,
      /أوائل\s*(?:سورة\s*)?الكهف/i,
      /اوائل\s*(?:سورة\s*)?الكهف/i,
      /اول\s*(?:سورة\s*)?الكهف/i
    ],
    resolvedQuery: 'الكهف 1-10'
  }
];

// Greeting patterns
const GREETING_PATTERNS = [
  /^(?:السلام\s*عليكم|سلام\s*عليكم|مرحبا|مرحباً|أهلا|اهلا|أهلاً|اهلاً|حياك\s*الله|صباح\s*الخير|مساء\s*الخير)/i,
  /^(?:hello|hi|hey|salam|assalamu\s*alaikum|good\s*(?:morning|afternoon|evening))/i
];

// Help & About patterns
const HELP_PATTERNS = [
  /^(?:من\s*أنت|من\s*انت|ماذا\s*تفعل|كيف\s*تعمل|مساعدة|تعليمات|طريقة\s*الاستخدام|ما\s*هو\s*تدبر|ماهو\s*تدبر)/i,
  /^(?:who\s*are\s*you|what\s*are\s*you|what\s*can\s*you\s*do|how\s*do\s*you\s*work|how\s*to\s*use|help|about)/i
];

const DEFAULT_AR_SUGGESTIONS = [
  'تفسير آية الكرسي',
  'سورة الإخلاص 1-4',
  'الكهف 1-10',
  'البقرة 285-286'
];

const DEFAULT_EN_SUGGESTIONS = [
  'Ayat Al-Kursi (Al-Baqarah 255)',
  'Surah Al-Ikhlas 1-4',
  'Al-Kahf 1-10',
  'Al-Baqarah 285-286'
];

function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `msg_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export class ConversationalEngine {
  private readonly retrievalEngine: QuranRetrievalEngine;

  constructor(retrievalEngine: QuranRetrievalEngine) {
    this.retrievalEngine = retrievalEngine;
  }

  public async processMessage(
    userText: string,
    language: 'ar' | 'en' = 'ar'
  ): Promise<AssistantResponse> {
    const trimmed = userText.trim();

    if (!trimmed) {
      return {
        message: {
          id: generateId(),
          sender: 'assistant',
          text: language === 'ar'
            ? 'فضلاً اكتب اسم السورة ورقم الآية التي ترغب في استعراضها.'
            : 'Please enter a Surah name and verse number you would like to retrieve.',
          timestamp: Date.now(),
          intentType: 'HELP',
          suggestedPrompts: language === 'ar' ? DEFAULT_AR_SUGGESTIONS : DEFAULT_EN_SUGGESTIONS
        },
        suggestedPrompts: language === 'ar' ? DEFAULT_AR_SUGGESTIONS : DEFAULT_EN_SUGGESTIONS
      };
    }

    // 1. Detect Greetings
    if (GREETING_PATTERNS.some(pat => pat.test(trimmed))) {
      const textAr = 'وعليكم السلام ورحمة الله وبركاته. أهلاً بك في «تَدَبُّر»، رفيقك القرآني الموثق. يمكنك البحث عن أي آية بالاسم والرقم، أو كتابة اسم سورة ومقطع من الآيات للاستعراض والتأمل.';
      const textEn = 'Peace be upon you and welcome to Tadabbur, your verified Quranic companion. You can request any verse by Surah name and number, or explore specific verse ranges.';
      const suggestions = language === 'ar' ? DEFAULT_AR_SUGGESTIONS : DEFAULT_EN_SUGGESTIONS;

      return {
        message: {
          id: generateId(),
          sender: 'assistant',
          text: language === 'ar' ? textAr : textEn,
          timestamp: Date.now(),
          intentType: 'GREETING',
          suggestedPrompts: suggestions
        },
        suggestedPrompts: suggestions
      };
    }

    // 2. Detect Help / Identity / Capability Questions
    if (HELP_PATTERNS.some(pat => pat.test(trimmed))) {
      const textAr = 'أنا «تَدَبُّر» — مساعد قرآني رقمي موثق يعمل محلياً بالكامل دون أي ذكاء اصطناعي توليدي أو خوادم خارجية. مهمتي هي استرجاع النص القرآني الشريف بالرسم العثماني برواية حفص عن عاصم من «مشروع تنزيل» المعتمد وربطه ببيان مصادر التفسير المحققة.';
      const textEn = 'I am Tadabbur — a verified digital Quran companion that operates 100% locally with zero generative AI and no backend servers. My role is to retrieve the noble Quranic text in authentic Uthmani script (Hafs recitation) from the verified Tanzil Project alongside verified scholarly references.';
      const suggestions = language === 'ar'
        ? ['تفسير سورة الفاتحة', 'النساء 5 و7 و9', 'آل عمران 13-15', 'الملك 1-5']
        : ['Surah Al-Fatihah', 'An-Nisa 5, 7, and 9', 'Aal-Imran 13-15', 'Al-Mulk 1-5'];

      return {
        message: {
          id: generateId(),
          sender: 'assistant',
          text: language === 'ar' ? textAr : textEn,
          timestamp: Date.now(),
          intentType: 'HELP',
          suggestedPrompts: suggestions
        },
        suggestedPrompts: suggestions
      };
    }

    // 3. Resolve Famous Passages shortcuts
    let effectiveQuery = trimmed;
    const isTafsirExplicit = /تفسير|معنى|شرح|tafsir|explain/i.test(trimmed);
    for (const item of FAMOUS_PASSAGES) {
      if (item.patterns.some(p => p.test(trimmed))) {
        let prefix = 'تفسير';
        if (/ميسر|الميسر|muyassar/i.test(trimmed)) {
          prefix = 'تفسير ميسر';
        } else if (/ابن\s*كثير|ابنكثير|ibn[- ]?kathir/i.test(trimmed)) {
          prefix = 'تفسير ابن كثير';
        }
        effectiveQuery = isTafsirExplicit ? `${prefix} ${item.resolvedQuery}` : item.resolvedQuery;
        break;
      }
    }

    // 4. Dispatch to deterministic QuranRetrievalEngine
    const result = await this.retrievalEngine.resolveAndRetrieve(effectiveQuery);

    if (result.status === 'SUCCESS') {
      const verseCount = result.verses.length;
      let conversationalHeader = '';
      // Check if Tafsir was specifically requested
      const isTafsirReq = !!result.isTafsirRequest;
      const hasTafsirEntries = !!(result.tafsirEntries && result.tafsirEntries.length > 0);
      const isAlMuyassar = result.tafsirSource?.id === 'al-muyassar';

      const sourceTitleAr = isAlMuyassar ? '«التفسير الميسّر» (مجمع الملك فهد)' : '«تفسير القرآن العظيم» للإمام ابن كثير';
      const sourceTitleEn = isAlMuyassar ? 'Al-Tafsir Al-Muyassar (King Fahd Complex)' : 'Tafsir Ibn Kathir';
      const packageNameAr = isAlMuyassar ? '«التفسير الميسّر»' : '«تفسير ابن كثير»';
      const packageNameEn = isAlMuyassar ? 'Al-Muyassar Tafsir' : 'Ibn Kathir Tafsir';

      if (isTafsirReq) {
        if (result.tafsirInstalled && hasTafsirEntries) {
          conversationalHeader = language === 'ar'
            ? (verseCount === 1
                ? `إليك الآية الكريمة رقم (${result.verses[0].verseNumber}) من سورة ${result.surah.nameAr} مع بيان تفسيرها من ${sourceTitleAr}:`
                : `إليك الآيات الكريمة (${result.verses[0].verseNumber} - ${result.verses[verseCount - 1].verseNumber}) من سورة ${result.surah.nameAr} مع تفسيرها من ${sourceTitleAr}:`)
            : (verseCount === 1
                ? `Here is verse ${result.verses[0].verseNumber} of Surah ${result.surah.nameEn} with Tafsir from ${sourceTitleEn}:`
                : `Here are verses ${result.verses[0].verseNumber} - ${result.verses[verseCount - 1].verseNumber} of Surah ${result.surah.nameEn} with Tafsir from ${sourceTitleEn}:`);
        } else if (result.tafsirInstalled && !hasTafsirEntries) {
          conversationalHeader = language === 'ar'
            ? `إليك النص القرآني الكريم من سورة ${result.surah.nameAr}. تنبيه: لا يتوفر تفسير مؤكد مستقل لهذه الآية بعينها في ${sourceTitleAr} ضمن قاعدة البيانات الحالية:`
            : `Here is the scripture from Surah ${result.surah.nameEn}. Note: No verified commentary passage linked to this specific verse is currently available in ${sourceTitleEn}:`;
        } else {
          conversationalHeader = language === 'ar'
            ? `إليك الآية الكريمة من سورة ${result.surah.nameAr}. (يمكنك تثبيت حزمة ${packageNameAr} من شاشة مصادر التفسير للاستخدام دون إنترنت):`
            : `Here is the verse from Surah ${result.surah.nameEn}. (You can install the offline ${packageNameEn} package from the Tafsir Sources screen):`;
        }
      } else {
        if (language === 'ar') {
          conversationalHeader = verseCount === 1
            ? `إليك الآية الكريمة رقم (${result.verses[0].verseNumber}) من سورة ${result.surah.nameAr}:`
            : `إليك الآيات الكريمة (${result.verses[0].verseNumber} - ${result.verses[verseCount - 1].verseNumber}) من سورة ${result.surah.nameAr}:`;
        } else {
          conversationalHeader = verseCount === 1
            ? `Here is verse ${result.verses[0].verseNumber} of Surah ${result.surah.nameEn}:`
            : `Here are verses ${result.verses[0].verseNumber} - ${result.verses[verseCount - 1].verseNumber} of Surah ${result.surah.nameEn}:`;
        }
      }

      // Next contextual suggestions
      const nextStart = result.verses[result.verses.length - 1].verseNumber + 1;
      let followUpSuggestion = '';
      if (nextStart <= result.surah.totalVerses) {
        followUpSuggestion = language === 'ar'
          ? `${result.surah.nameAr} ${nextStart}`
          : `${result.surah.nameEn} ${nextStart}`;
      } else {
        followUpSuggestion = language === 'ar' ? 'سورة الإخلاص' : 'Surah Al-Ikhlas';
      }

      const suggestions = [
        followUpSuggestion,
        language === 'ar' ? `سورة ${result.surah.nameAr} كاملة` : `Surah ${result.surah.nameEn}`,
        language === 'ar' ? 'تفسير آية الكرسي' : 'Ayat Al-Kursi'
      ].filter(Boolean);

      return {
        message: {
          id: generateId(),
          sender: 'assistant',
          text: conversationalHeader,
          timestamp: Date.now(),
          retrievalResult: result,
          intentType: 'QURAN_RETRIEVAL',
          suggestedPrompts: suggestions
        },
        suggestedPrompts: suggestions
      };
    }

    // 5. If Retrieval failed: determine if it was general conversation/unsupported or a coordinate syntax error
    const isLikelyQuranAttempt = /سورة|آية|ايه|سوره|surah|ayah|verse|\d+/i.test(trimmed);

    let errorResponseText = '';
    let intent: 'UNSUPPORTED_QUERY' | 'HELP' = 'UNSUPPORTED_QUERY';
    const suggestions = language === 'ar' ? DEFAULT_AR_SUGGESTIONS : DEFAULT_EN_SUGGESTIONS;

    if (!isLikelyQuranAttempt) {
      errorResponseText = language === 'ar'
        ? 'أنا رفيق قرآني متخصص في استرجاع وتوثيق آيات القرآن الكريم وتفاسيرها المعتمدة محلياً وبشكل حتمي بدون ذكاء اصطناعي توليدي. يمكنك أن تطلب مني سورة ورقم آية مثل: «تفسير آية الكرسي» أو «الكهف 1-10» أو «آل عمران 144».'
        : 'I am a dedicated Quran companion specialized in deterministic verse retrieval and scholarly Tafsir. I do not generate AI answers or fatwas. You can ask for any Surah and verse, for example: "Al-Baqarah 255" or "Al-Kahf 1-10".';
    } else {
      errorResponseText = language === 'ar'
        ? `${result.messageAr}\n\nيمكنك تجربة أحد النماذج الموضحة أدناه:`
        : `${result.messageEn}\n\nYou can try one of the suggestions below:`;
      intent = 'HELP';
    }

    return {
      message: {
        id: generateId(),
        sender: 'assistant',
        text: errorResponseText,
        timestamp: Date.now(),
        retrievalResult: result,
        intentType: intent,
        suggestedPrompts: suggestions
      },
      suggestedPrompts: suggestions
    };
  }
}
