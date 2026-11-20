/**
 * IndexedDB Settings Repository
 *
 * Implements ISettingsRepository to persist user preferences
 * (theme, language, font size, reduced motion) locally in IndexedDB.
 */

import { ISettingsRepository } from '../../domain/repositories';
import { AppSettings, DEFAULT_SETTINGS } from '../../domain/settings';
import { openDatabase } from '../database/connection';
import { STORES } from '../database/schema';

export class IndexedDBSettingsRepository implements ISettingsRepository {
  private db: IDBDatabase | null = null;
  private readonly dbName: string;
  private readonly SETTINGS_KEY = 'app_settings';

  constructor(dbName?: string) {
    this.dbName = dbName || 'tadabbur_database';
  }

  private async getDB(): Promise<IDBDatabase> {
    if (!this.db) {
      this.db = await openDatabase(this.dbName);
    }
    return this.db;
  }

  public async getSettings(): Promise<AppSettings> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.USER_SETTINGS, 'readonly');
      const store = tx.objectStore(STORES.USER_SETTINGS);
      const req = store.get(this.SETTINGS_KEY);

      req.onsuccess = () => {
        if (req.result && req.result.value) {
          resolve({ ...DEFAULT_SETTINGS, ...req.result.value });
        } else {
          resolve(DEFAULT_SETTINGS);
        }
      };
      req.onerror = () => reject(req.error || new Error('Failed to load settings.'));
    });
  }

  public async saveSettings(settings: AppSettings): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORES.USER_SETTINGS, 'readwrite');
      const store = tx.objectStore(STORES.USER_SETTINGS);
      const req = store.put({ key: this.SETTINGS_KEY, value: settings, updatedAt: Date.now() });

      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error || new Error('Failed to save settings.'));
    });
  }

  public close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
    }
  }
}
