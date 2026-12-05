export type ThemeId = 'fairy' | 'dino' | 'rescue';

export type ScreenId = 'home' | 'combine' | 'catch' | 'books' | 'collection';

export type SubjectId = 'hangul' | 'math' | 'english';

export type WordCategory = '동물' | '음식' | '탈것·놀이' | '사물' | '자연' | '사람·세상';

export interface SyllablePart {
  target: string;
  cho: string;
  jung: string;
}

export interface ThemeCharacter {
  id: string;
  name: string;
  tagline: string;
  color: string;
  svgType:
    | 'star-fairy'
    | 'cloud-fairy'
    | 'rainbow-fairy'
    | 'heart-fairy'
    | 'trex'
    | 'tricera'
    | 'brachio'
    | 'stego'
    | 'firetruck'
    | 'police'
    | 'ambulance'
    | 'heli';
  customImageUrl?: string;
}

export interface ThemeConfig {
  id: ThemeId;
  label: string;
  shortLabel: string;
  emoji: string;
  primary: string;
  primaryDark: string;
  secondary: string;
  softBg: string;
  catchPhrase: string;
  praiseAudioKey: string;
  themeAudioKey: string;
  characters: ThemeCharacter[];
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
  syllables: [SyllablePart, SyllablePart];
}

export interface BookPage {
  imageUrl?: string;
  audioKey?: string;
  sceneEmoji: string;
  sceneBg: string;
  words: string[];
  narration?: string;
}

export interface DecodableBook {
  id: string;
  title: string;
  themeId: ThemeId;
  levelLabel: string;
  coverEmoji: string;
  coverImageUrl?: string;
  isAiGenerated?: boolean;
  pages: BookPage[];
}

export type MasteryStatus = 'unseen' | 'learning' | 'practiced' | 'mastered';

export interface MasteryRecord {
  key: string; // e.g., '가', '나', '사자'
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
  activeTheme: ThemeId;
  caughtIds: string[]; // character ids or word keys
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
