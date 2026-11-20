/**
 * IndexedDB Favorites Repository
 *
 * Implements IFavoritesRepository to manage bookmarked verses
 * stored locally in the IndexedDB 'favorites' object store.
 */

import { IFavoritesRepository } from '../../domain/repositories';
import { FavoriteVerse } from '../../domain/settings';
import { openDatabase } from '../database/connection';
import { STORES } from '../database/schema';

export class IndexedDBFavoritesRepository implements IFavoritesRepository {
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

  public async getAllFavorites(): Promise<FavoriteVerse[]> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.FAVORITES, 'readonly');
      const store = tx.objectStore(STORES.FAVORITES);
      const req = store.getAll();

      req.onsuccess = () => {
        const list = (req.result || []) as FavoriteVerse[];
        list.sort((a, b) => b.createdAt - a.createdAt);
        resolve(list);
      };
      req.onerror = () => reject(req.error || new Error('Failed to retrieve favorites.'));
    });
  }

  public async isFavorite(surahId: number, verseNumber: number): Promise<boolean> {
    const db = await this.getDB();
    const id = `${surahId}:${verseNumber}`;
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.FAVORITES, 'readonly');
      const store = tx.objectStore(STORES.FAVORITES);
      const req = store.get(id);

      req.onsuccess = () => resolve(!!req.result);
      req.onerror = () => reject(req.error || new Error(`Failed to check favorite for ${id}`));
    });
  }

  public async addFavorite(favorite: FavoriteVerse): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.FAVORITES, 'readwrite');
      const store = tx.objectStore(STORES.FAVORITES);
      const req = store.put(favorite);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error(`Failed to save favorite ${favorite.id}`));
    });
  }

  public async removeFavorite(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.FAVORITES, 'readwrite');
      const store = tx.objectStore(STORES.FAVORITES);
      const req = store.delete(id);

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error(`Failed to remove favorite ${id}`));
    });
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
