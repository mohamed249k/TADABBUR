/**
 * IndexedDB Conversation Repository
 *
 * Implements IConversationRepository to persist chat threads and messages
 * locally in IndexedDB without external sync or network requests.
 */

import { IConversationRepository } from '../../domain/repositories';
import { Conversation } from '../../domain/conversation';
import { openDatabase } from '../database/connection';
import { STORES } from '../database/schema';

export class IndexedDBConversationRepository implements IConversationRepository {
  private db: IDBDatabase | null = null;
  private readonly dbName: string;

  constructor(dbName?: string) {
    this.dbName = dbName || 'tadabbur_database';
  }

  private async getDB(): Promise<IDBDatabase> {
    if (!this.db) {
      this.db = await openDatabase(this.dbName);
    }
    return this.db;
  }

  public async getAllConversations(): Promise<Conversation[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONVERSATIONS, 'readonly');
      const store = tx.objectStore(STORES.CONVERSATIONS);
      const req = store.getAll();

      req.onsuccess = () => {
        const list = (req.result || []) as Conversation[];
        list.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(list);
      };
      req.onerror = () => reject(req.error || new Error('Failed to retrieve conversations.'));
    });
  }

  public async getConversation(id: string): Promise<Conversation | null> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONVERSATIONS, 'readonly');
      const store = tx.objectStore(STORES.CONVERSATIONS);
      const req = store.get(id);

      req.onsuccess = () => resolve((req.result as Conversation) || null);
      req.onerror = () => reject(req.error || new Error(`Failed to load conversation ${id}`));
    });
  }

  public async saveConversation(conversation: Conversation): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONVERSATIONS, 'readwrite');
      const store = tx.objectStore(STORES.CONVERSATIONS);
      const req = store.put(conversation);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error(`Failed to save conversation ${conversation.id}`));
    });
  }

  public async deleteConversation(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONVERSATIONS, 'readwrite');
      const store = tx.objectStore(STORES.CONVERSATIONS);
      const req = store.delete(id);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error(`Failed to delete conversation ${id}`));
    });
  }

  public async clearAllConversations(): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.CONVERSATIONS, 'readwrite');
      const store = tx.objectStore(STORES.CONVERSATIONS);
      const req = store.clear();

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error('Failed to clear conversations.'));
    });
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
