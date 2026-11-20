import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import 'fake-indexeddb/auto';
import { IndexedDBConversationRepository } from '../../src/infrastructure/repositories/IndexedDBConversationRepository';
import { IndexedDBFavoritesRepository } from '../../src/infrastructure/repositories/IndexedDBFavoritesRepository';
import { IndexedDBSettingsRepository } from '../../src/infrastructure/repositories/IndexedDBSettingsRepository';
import { deleteDatabase } from '../../src/infrastructure/database/connection';
import { Conversation } from '../../src/domain/conversation';
import { FavoriteVerse, DEFAULT_SETTINGS } from '../../src/domain/settings';

describe('IndexedDB User Repositories Tests (Conversations, Favorites, Settings)', () => {
  const TEST_DB = 'tadabbur_user_repos_test_db';
  let convRepo: IndexedDBConversationRepository;
  let favRepo: IndexedDBFavoritesRepository;
  let settingsRepo: IndexedDBSettingsRepository;

  beforeEach(async () => {
    await deleteDatabase(TEST_DB);
    convRepo = new IndexedDBConversationRepository(TEST_DB);
    favRepo = new IndexedDBFavoritesRepository(TEST_DB);
    settingsRepo = new IndexedDBSettingsRepository(TEST_DB);
  });

  afterEach(async () => {
    convRepo.close();
    favRepo.close();
    settingsRepo.close();
    await deleteDatabase(TEST_DB);
  });

  describe('ConversationRepository', () => {
    it('saves, retrieves, lists, and deletes conversations', async () => {
      const conv1: Conversation = {
        id: 'c1',
        title: 'تفسير آية الكرسي',
        createdAt: 1000,
        updatedAt: 2000,
        messages: [
          {
            id: 'm1',
            sender: 'user',
            text: 'تفسير آية الكرسي',
            timestamp: 1000
          }
        ]
      };

      const conv2: Conversation = {
        id: 'c2',
        title: 'سورة الإخلاص',
        createdAt: 1500,
        updatedAt: 2500,
        messages: []
      };

      await convRepo.saveConversation(conv1);
      await convRepo.saveConversation(conv2);

      const all = await convRepo.getAllConversations();
      expect(all.length).toBe(2);
      // Sorted by updatedAt descending
      expect(all[0].id).toBe('c2');
      expect(all[1].id).toBe('c1');

      const loaded = await convRepo.getConversation('c1');
      expect(loaded).not.toBeNull();
      expect(loaded?.title).toBe('تفسير آية الكرسي');
      expect(loaded?.messages.length).toBe(1);

      await convRepo.deleteConversation('c1');
      const afterDelete = await convRepo.getAllConversations();
      expect(afterDelete.length).toBe(1);
      expect(afterDelete[0].id).toBe('c2');

      await convRepo.clearAllConversations();
      const afterClear = await convRepo.getAllConversations();
      expect(afterClear.length).toBe(0);
    });
  });

  describe('FavoritesRepository', () => {
    it('manages bookmarking of verses', async () => {
      const fav: FavoriteVerse = {
        id: '2:255',
        surahId: 2,
        verseNumber: 255,
        surahNameAr: 'البقرة',
        surahNameEn: 'Al-Baqarah',
        textUthmani: 'ٱللَّهُ لَآ إِلَـٰهَ إِلَّا هُوَ ٱلْحَىُّ ٱلْقَيُّومُ',
        createdAt: Date.now()
      };

      expect(await favRepo.isFavorite(2, 255)).toBe(false);

      await favRepo.addFavorite(fav);
      expect(await favRepo.isFavorite(2, 255)).toBe(true);

      const all = await favRepo.getAllFavorites();
      expect(all.length).toBe(1);
      expect(all[0].id).toBe('2:255');

      await favRepo.removeFavorite('2:255');
      expect(await favRepo.isFavorite(2, 255)).toBe(false);
      const afterRemove = await favRepo.getAllFavorites();
      expect(afterRemove.length).toBe(0);
    });
  });

  describe('SettingsRepository', () => {
    it('loads defaults when empty and persists modified settings', async () => {
      const initial = await settingsRepo.getSettings();
      expect(initial).toEqual(DEFAULT_SETTINGS);

      const updated = {
        ...initial,
        theme: 'dark' as const,
        quranFontSize: 'xlarge' as const
      };
      await settingsRepo.saveSettings(updated);

      const loaded = await settingsRepo.getSettings();
      expect(loaded.theme).toBe('dark');
      expect(loaded.quranFontSize).toBe('xlarge');
      expect(loaded.language).toBe('ar');
    });
  });
});
