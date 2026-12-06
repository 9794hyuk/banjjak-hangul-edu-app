export type ScreenId =
  | 'home'
  | 'combine-select'
  | 'combine-play'
  | 'catch-select'
  | 'catch-play'
  | 'books-select'
  | 'books-play'
  | 'collection';

export type CombineStage = 'step1' | 'step2' | 'batchim1' | 'batchim2' | 'free';
export type CatchMode = 'word' | 'syllable' | 'review';

export type WordCategory =
  | '동물'
  | '음식'
  | '탈것·놀이'
  | '사물'
  | '자연'
  | '사람·세상';

export interface SyllablePart {
  target: string;
  cho: string;
  jung: string;
  jong: string;
}

export interface RoyalPingCharacter {
  id: string;
  name: string;
  title: string;
  tagline: string;
  color: string;
  bgSoft: string;
  imageUrl: string;
}

export interface ConsonantItem {
  char: string;
  soundHint: string;
}

export interface VowelItem {
  char: string;
  soundHint: string;
}

export interface HangulWord {
  word: string;
  firstSyllable: string;
  cho: string;
  jung: string;
  emoji: string;
  category: WordCategory;
  syllables: SyllablePart[];
  hasBatchim?: boolean;
}

export interface BookPage {
  imageUrl: string;
  audioKey?: string;
  sceneBg: string;
  words: string[];
}

export interface DecodableBook {
  id: string;
  title: string;
  levelLabel: string;
  coverEmoji: string;
  coverImageUrl: string;
  isAiGenerated?: boolean;
  pages: BookPage[];
}

export type MasteryStatus = 'unseen' | 'learning' | 'practiced' | 'mastered';

export interface MasteryRecord {
  key: string;
  correct: number;
  wrong: number;
  lastPracticedAt: number;
  nextReviewAt: number;
}

export interface CustomCharacterOverride {
  name: string;
  imageDataUrl: string;
}

export interface AppState {
  childName: string;
  activePartnerId: string;
  caughtIds: string[];
  starsToday: number;
  dailyGoal: number;
  mastery: Record<string, MasteryRecord>;
  customCharacters: Record<string, CustomCharacterOverride>;
  aiBooks: DecodableBook[];
  geminiApiKey: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
}

export interface StorageAdapter {
  load(): Promise<AppState | null>;
  save(state: AppState): Promise<void>;
}
