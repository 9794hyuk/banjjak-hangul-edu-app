import type { AppState, StorageAdapter } from '../types/edu';
import { ROYAL_PINGS } from '../data/themes';

const STORAGE_KEY = 'banjjak_hangul_edu_v1';
const VALID_PING_IDS = new Set(ROYAL_PINGS.map((p) => p.id));

export const DEFAULT_APP_STATE: AppState = {
  childName: '앤써니',
  activePartnerId: 'ping-heart',
  caughtIds: ['ping-heart', 'ping-star', 'ping-berry', 'ping-mint'],
  starsToday: 0,
  dailyGoal: 5,
  mastery: {},
  customCharacters: {},
  aiBooks: [],
  geminiApiKey: '',
  supabaseUrl: '',
  supabaseAnonKey: '',
};

function normalizeState(raw: Partial<AppState> | null | undefined): AppState {
  const merged: AppState = {
    ...DEFAULT_APP_STATE,
    ...(raw || {}),
  };

  if (!VALID_PING_IDS.has(merged.activePartnerId)) {
    merged.activePartnerId = 'ping-heart';
  }

  const filteredCaught = (merged.caughtIds || []).filter(
    (id) => id.startsWith('word-') || VALID_PING_IDS.has(id)
  );
  ['ping-heart', 'ping-star', 'ping-berry', 'ping-mint'].forEach((starterId) => {
    if (!filteredCaught.includes(starterId)) {
      filteredCaught.push(starterId);
    }
  });
  merged.caughtIds = Array.from(new Set(filteredCaught));

  merged.aiBooks = (merged.aiBooks || []).map((book) => ({
    ...book,
    coverImageUrl: book.coverImageUrl || '/books/fairy1_p1.webp',
    pages: (book.pages || []).map((p, idx) => ({
      ...p,
      imageUrl: p.imageUrl || `/books/fairy1_p${(idx % 4) + 1}.webp`,
    })),
  }));

  return merged;
}

export class LocalStorageAdapter implements StorageAdapter {
  async load(): Promise<AppState | null> {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<AppState>;
      return normalizeState(parsed);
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
      return normalizeState(rows[0].data);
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
