import React, { useEffect, useMemo, useState } from 'react';
import {
  Home,
  Settings,
  Star,
  Sparkles,
  BookOpen,
  Blocks,
  Ear,
  Trophy,
  Volume2,
} from 'lucide-react';
import type { AppState, DecodableBook, ScreenId, ThemeId } from './types/edu';
import { THEMES, THEME_LIST } from './data/themes';
import {
  DEFAULT_APP_STATE,
  LocalStorageAdapter,
  SupabaseStorageAdapter,
} from './services/storage';
import {
  playPop,
  playSparkle,
  playVoiceQueue,
  stopAllSpeech,
} from './services/audio';
import { CharacterAvatar } from './components/CharacterAvatar';
import { CombineGame } from './components/CombineGame';
import { SoundCatchGame } from './components/SoundCatchGame';
import { MiniBookReader } from './components/MiniBookReader';
import { CollectionBook } from './components/CollectionBook';
import { ParentModal } from './components/ParentModal';

export function App() {
  const [state, setState] = useState<AppState>(DEFAULT_APP_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [screen, setScreen] = useState<ScreenId>('home');
  const [showParent, setShowParent] = useState(false);

  const storage = useMemo(() => {
    if (state.supabaseUrl && state.supabaseAnonKey) {
      return new SupabaseStorageAdapter(state.supabaseUrl, state.supabaseAnonKey);
    }
    return new LocalStorageAdapter();
  }, [state.supabaseUrl, state.supabaseAnonKey]);

  useEffect(() => {
    const loader = new LocalStorageAdapter();
    loader.load().then((saved) => {
      if (saved) setState(saved);
      setHydrated(true);
    });
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    storage.save(state);
  }, [state, hydrated, storage]);

  const theme = THEMES[state.activeTheme];
  const mascot = theme.characters[0];

  const updateState = (patch: Partial<AppState>) => {
    setState((prev) => ({ ...prev, ...patch }));
  };

  const navigateTo = (next: ScreenId) => {
    stopAllSpeech();
    playPop();
    setScreen(next);
  };

  const handleMastery = (key: string, isCorrect: boolean) => {
    const now = Date.now();
    setState((prev) => {
      const existing = prev.mastery[key] || {
        key,
        correct: 0,
        wrong: 0,
        lastPracticedAt: now,
        nextReviewAt: now,
      };
      const nextCorrect = isCorrect ? existing.correct + 1 : existing.correct;
      const nextWrong = isCorrect ? existing.wrong : existing.wrong + 1;
      const intervalDays = isCorrect ? Math.min(7, Math.pow(2, nextCorrect - 1)) : 1;
      return {
        ...prev,
        mastery: {
          ...prev.mastery,
          [key]: {
            key,
            correct: nextCorrect,
            wrong: nextWrong,
            lastPracticedAt: now,
            nextReviewAt: now + intervalDays * 86400000,
          },
        },
      };
    });
  };

  const handleCatch = (itemId: string) => {
    setState((prev) => {
      if (prev.caughtIds.includes(itemId)) return prev;
      return {
        ...prev,
        caughtIds: [...prev.caughtIds, itemId],
      };
    });
  };

  const handleStarEarned = (count = 1) => {
    setState((prev) => ({
      ...prev,
      starsToday: prev.starsToday + count,
    }));
  };

  const handleAddAiBook = (book: DecodableBook) => {
    setState((prev) => ({
      ...prev,
      aiBooks: [book, ...prev.aiBooks].slice(0, 12),
    }));
  };

  const handleThemeSwitch = (id: ThemeId) => {
    playPop();
    updateState({ activeTheme: id });
    void playVoiceQueue([THEMES[id].themeAudioKey]);
  };

  const handleResetProgress = () => {
    setState((prev) => ({
      ...DEFAULT_APP_STATE,
      childName: prev.childName,
      geminiApiKey: prev.geminiApiKey,
      supabaseUrl: prev.supabaseUrl,
      supabaseAnonKey: prev.supabaseAnonKey,
    }));
  };

  const starProgress = Math.min(state.starsToday, state.dailyGoal);

  return (
    <div
      className="app-shell"
      style={
        {
          '--theme-primary': theme.primary,
          '--theme-primary-dark': theme.primaryDark,
          '--theme-secondary': theme.secondary,
          '--theme-soft-bg': theme.softBg,
        } as React.CSSProperties
      }
    >
      {/* Top Navigation Bar */}
      <header className="top-bar">
        <div className="top-left">
          {screen !== 'home' ? (
            <button className="btn-home" onClick={() => navigateTo('home')}>
              <Home size={22} />
              <span>홈</span>
            </button>
          ) : (
            <div className="brand-badge">
              <span className="brand-emoji">{theme.emoji}</span>
              <span className="brand-name">반짝 한글 놀이터</span>
            </div>
          )}
        </div>

        {/* Theme Switcher Pills */}
        <div className="theme-switcher" role="group" aria-label="테마 선택">
          {THEME_LIST.map((t) => (
            <button
              key={t.id}
              className={`theme-pill ${state.activeTheme === t.id ? 'active' : ''}`}
              onClick={() => handleThemeSwitch(t.id)}
            >
              <span>{t.emoji}</span>
              <span className="theme-pill-label">{t.shortLabel}</span>
            </button>
          ))}
        </div>

        <div className="top-right">
          <div className="daily-stars" title="오늘 모은 별">
            <Star size={20} fill="#FFB800" color="#FFB800" />
            <span>
              {starProgress} / {state.dailyGoal}
            </span>
          </div>
          <button
            className="btn-parent"
            onClick={() => {
              playPop();
              setShowParent(true);
            }}
            aria-label="부모님 설정"
          >
            <Settings size={20} />
            <span className="parent-label">부모</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="main-canvas">
        {screen === 'home' && (
          <div className="home-stage">
            {/* Greeting Hero */}
            <section className="hero-banner">
              <button
                className="mascot-btn"
                onClick={() => {
                  playSparkle();
                  void playVoiceQueue(['greet']);
                }}
              >
                <CharacterAvatar
                  character={mascot}
                  override={state.customCharacters[mascot.id]}
                  size={104}
                />
              </button>
              <div className="hero-text">
                <h1>
                  안녕, <span className="hero-name">{state.childName}</span>!
                </h1>
                <p>1단계 한 글자 · 2단계 두 글자 단어 합체 + 수채화 그림책!</p>
                <button
                  className="btn-greet-voice"
                  onClick={() => {
                    playPop();
                    void playVoiceQueue(['greet']);
                  }}
                >
                  <Volume2 size={17} /> 인사 듣기
                </button>
              </div>
              {/* Subject Roadmap Preview (Future Math & English!) */}
              <div className="subject-islands">
                <div className="island-chip active">🇰🇷 한글 섬</div>
                <div className="island-chip soon">🔢 수학 섬 (예정)</div>
                <div className="island-chip soon">🔤 영어 섬 (예정)</div>
              </div>
            </section>

            {/* 4 Big Tactile Activity Cards */}
            <section className="activity-grid">
              <button
                className="activity-card card-combine"
                onClick={() => navigateTo('combine')}
              >
                <div className="card-icon-circle">
                  <Blocks size={38} />
                </div>
                <div className="card-body">
                  <span className="card-step">1단계 한 글자 · 2단계 단어 완성!</span>
                  <h2>마법 글자 합체</h2>
                  <p>102개 단어를 자석 드래그로 쾅! 합체해요</p>
                </div>
              </button>

              <button
                className="activity-card card-catch"
                onClick={() => navigateTo('catch')}
              >
                <div className="card-icon-circle">
                  <Ear size={38} />
                </div>
                <div className="card-body">
                  <span className="card-step">Step 2 · 소리-글자 매칭</span>
                  <h2>소리 듣고 캐치!</h2>
                  <p>아기 목소리를 듣고 맞는 카드를 톡 눌러요</p>
                </div>
              </button>

              <button
                className="activity-card card-books"
                onClick={() => navigateTo('books')}
              >
                <div className="card-icon-circle">
                  <BookOpen size={38} />
                </div>
                <div className="card-body">
                  <span className="card-step">Step 3 · 실제 수채화 그림책</span>
                  <h2>혼자 읽기 동화책</h2>
                  <p>그림 터치 + 모르는 글자만 톡 힌트!</p>
                </div>
              </button>

              <button
                className="activity-card card-collection"
                onClick={() => navigateTo('collection')}
              >
                <div className="card-icon-circle">
                  <Trophy size={38} />
                </div>
                <div className="card-body">
                  <span className="card-step">
                    <Sparkles size={13} /> 모은 보물 {state.caughtIds.length}개
                  </span>
                  <h2>반짝이 도감</h2>
                  <p>캐치한 친구들과 한글 카드를 다시 들어봐요</p>
                </div>
              </button>
            </section>
          </div>
        )}

        {screen === 'combine' && (
          <CombineGame
            theme={theme}
            customCharacters={state.customCharacters}
            onMastery={handleMastery}
            onCatch={handleCatch}
            onStarEarned={handleStarEarned}
          />
        )}

        {screen === 'catch' && (
          <SoundCatchGame
            theme={theme}
            customCharacters={state.customCharacters}
            onMastery={handleMastery}
            onCatch={handleCatch}
            onStarEarned={handleStarEarned}
          />
        )}

        {screen === 'books' && (
          <MiniBookReader
            childName={state.childName}
            activeTheme={state.activeTheme}
            aiBooks={state.aiBooks}
            mastery={state.mastery}
            geminiApiKey={state.geminiApiKey}
            onAddAiBook={handleAddAiBook}
            onBookCompleted={handleStarEarned}
          />
        )}

        {screen === 'collection' && (
          <CollectionBook
            caughtIds={state.caughtIds}
            customCharacters={state.customCharacters}
          />
        )}
      </main>

      {showParent && (
        <ParentModal
          state={state}
          onUpdate={updateState}
          onClose={() => setShowParent(false)}
          onResetProgress={handleResetProgress}
        />
      )}
    </div>
  );
}

export default App;
