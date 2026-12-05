import type { AppState, StorageAdapter } from '../types/edu';

const STORAGE_KEY = 'banjjak_hangul_edu_v1';

export const DEFAULT_APP_STATE: AppState = {
  childName: '하늘',
  activeTheme: 'rescue',
  caughtIds: [],
  starsToday: 0,
  dailyGoal: 5,
  mastery: {},
  customCharacters: {},
  aiBooks: [],
  geminiApiKey: '',
  supabaseUrl: '',
  supabaseAnonKey: '',
};

export class LocalStorageAdapter implements StorageAdapter {
  async load(): Promise<AppState | null> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<AppState>;
      return {
        ...DEFAULT_APP_STATE,
        ...parsed,
      };
    } catch {
      return null;
    }
  }

  async save(state: AppState): Promise<void> {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Handle quota exceeded gracefully
    }
  }
}

/**
 * Cloud sync adapter ready for Supabase free tier!
 * Once Supabase URL & Anon Key are configured in Parent Mode,
 * create a table `edu_state (id text primary key, data jsonb, updated_at timestamptz)`.
 */
export class SupabaseStorageAdapter implements StorageAdapter {
  private url: string;
  private anonKey: string;
  private profileId: string;
  private fallback = new LocalStorageAdapter();

  constructor(url: string, anonKey: string, profileId = 'family-default') {
    this.url = url.replace(/\/$/, '');
    this.anonKey = anonKey;
    this.profileId = profileId;
  }

  async load(): Promise<AppState | null> {
    if (!this.url || !this.anonKey) return this.fallback.load();
    try {
      const res = await fetch(
        `${this.url}/rest/v1/edu_state?id=eq.${this.profileId}&select=data`,
        {
          headers: {
            apikey: this.anonKey,
            Authorization: `Bearer ${this.anonKey}`,
          },
        }
      );
      if (!res.ok) return this.fallback.load();
      const rows = (await res.json()) as Array<{ data: Partial<AppState> }>;
      if (!rows.length) return this.fallback.load();
      return { ...DEFAULT_APP_STATE, ...rows[0].data };
    } catch {
      return this.fallback.load();
    }
  }

  async save(state: AppState): Promise<void> {
    await this.fallback.save(state);
    if (!this.url || !this.anonKey) return;
    try {
      await fetch(`${this.url}/rest/v1/edu_state`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          apikey: this.anonKey,
          Authorization: `Bearer ${this.anonKey}`,
          Prefer: 'resolution=merge-duplicates',
        },
        body: JSON.stringify({
          id: this.profileId,
          data: state,
          updated_at: new Date().toISOString(),
        }),
      });
    } catch {
      // Offline-first: local copy is already saved
    }
  }
}
