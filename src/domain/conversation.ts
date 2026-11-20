import { QuranRetrievalResult } from '../core/retrieval/QuranRetrievalEngine';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: number;
  retrievalResult?: QuranRetrievalResult;
  intentType?: 'QURAN_RETRIEVAL' | 'GREETING' | 'HELP' | 'UNSUPPORTED_QUERY' | 'SYSTEM_NOTIFICATION';
  suggestedPrompts?: string[];
}

export interface Conversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  messages: ChatMessage[];
}
