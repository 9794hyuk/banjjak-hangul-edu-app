import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Heart,
  RotateCw,
  Settings,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type {
  AppState,
  CatchMode,
  CombineStage,
  DecodableBook,
  ScreenId,
} from './types/edu';
import { ROYAL_PINGS, ROYAL_THEME, getPingById } from './data/themes';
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
  const [combineStage, setCombineStage] = useState<CombineStage>('step1');
  const [catchMode, setCatchMode] = useState<CatchMode>('word');
  const [selectedBook, setSelectedBook] = useState<DecodableBook | null>(null);
  const [showParent, setShowParent] = useState(false);
  const [hideRotateTip, setHideRotateTip] = useState(false);

  const storage = useMemo(() => {
    if (state.supabaseUrl && state.supabaseAnonKey) {
      return new SupabaseStorageAdapter(
        state.supabaseUrl,
        state.supabaseAnonKey
      );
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
    void storage.save(state);
  }, [state, hydrated, storage]);

  const activePartner = getPingById(state.activePartnerId);
  const activePartnerName =
    state.customCharacters[activePartner.id]?.name || activePartner.name;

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
      const intervalDays = isCorrect
        ? Math.min(7, Math.pow(2, nextCorrect - 1))
        : 1;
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

  const handleSelectPartner = (id: string) => {
    updateState({ activePartnerId: id });
  };

  const handleAddAiBook = (book: DecodableBook) => {
    setState((prev) => ({
      ...prev,
      aiBooks: [book, ...prev.aiBooks].slice(0, 12),
    }));
  };

  const handleResetProgress = () => {
    setState((prev) => ({
      ...DEFAULT_APP_STATE,
      childName: prev.childName,
      customCharacters: prev.customCharacters,
      geminiApiKey: prev.geminiApiKey,
      supabaseUrl: prev.supabaseUrl,
      supabaseAnonKey: prev.supabaseAnonKey,
    }));
  };

  const heartLitCount = Math.min(state.starsToday, state.dailyGoal);
  const unlockedPings = ROYAL_PINGS.filter((p) =>
    state.caughtIds.includes(p.id)
  );

  // Card character avatars (each picks up custom uploaded photos automatically)
  const starPing = getPingById('ping-star');
  const berryPing = getPingById('ping-berry');
  const heartPing = getPingById('ping-heart');
  const rainbowPing = getPingById('ping-rainbow');
  const peachPing = getPingById('ping-peach');
  const mintPing = getPingById('ping-mint');
  const auroraPing = getPingById('ping-aurora');
  const chocoPing = getPingById('ping-choco');

  return (
    <div className="app-shell">
      {!hideRotateTip && (
        <div className="portrait-tip-bar">
          <RotateCw size={15} />
          <span>화면을 가로로 돌리면 더 크게 놀 수 있어요!</span>
          <button
            className="portrait-tip-close"
            onClick={() => setHideRotateTip(true)}
            aria-label="안내 닫기"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* HOME SCREEN */}
      {screen === 'home' && (
        <div className="home-screen">
          <header className="home-topbar">
            <div className="brand-badge">
              <span className="brand-crown">
                <Crown size={20} fill="#FFB800" color="#D97706" />
              </span>
              <span className="brand-name">{ROYAL_THEME.brandName}</span>
            </div>

            <div className="home-topbar-right">
              <div className="heart-gauge-pill" title="오늘 모은 하트 보석">
                <div className="heart-gauge-icons">
                  {[1, 2, 3, 4, 5].map((n) => {
                    const lit = heartLitCount >= n;
                    return (
                      <Heart
                        key={n}
                        size={16}
                        fill={lit ? '#FF5C9E' : '#FCE5F0'}
                        color={lit ? '#D93B7D' : '#F3B8D4'}
                      />
                    );
                  })}
                </div>
                <span className="heart-gauge-count">
                  {state.starsToday}/{state.dailyGoal}
                </span>
              </div>

              <button
                className="btn-parent-icon"
                onClick={() => {
                  playPop();
                  setShowParent(true);
                }}
                aria-label="부모님 설정"
                title="부모님 설정"
              >
                <Settings size={18} />
              </button>
            </div>
          </header>

          <main className="home-stage">
            {/* Left: Interactive Active Partner Medallion + Quick Partner Switcher */}
            <section className="home-mascot-col">
              <button
                className="mascot-medallion"
                onClick={() => {
                  playSparkle();
                  void playVoiceQueue(['greet_royal']);
                }}
              >
                <div className="medallion-halo" />
                <CharacterAvatar
                  character={activePartner}
                  override={state.customCharacters[activePartner.id]}
                  size={158}
                  className="home-mascot-avatar"
                />
              </button>

              <div className="home-greeting-bubble">
                <h1>
                  안녕, <span className="hero-name">{state.childName}</span>!
                </h1>
                <p>{activePartnerName}랑 로열핑 캐치하러 갈까?</p>
                <button
                  className="btn-greet-pill"
                  onClick={() => {
                    playSparkle();
                    void playVoiceQueue(['greet_royal']);
                  }}
                >
                  <Volume2 size={15} />
                  <span>{activePartnerName} 인사</span>
                </button>
              </div>

              {unlockedPings.length > 1 && (
                <div className="partner-strip" aria-label="내 로열핑 친구 바꾸기">
                  {unlockedPings.slice(0, 4).map((p) => {
                    const isActive = p.id === activePartner.id;
                    return (
                      <button
                        key={p.id}
                        className={`partner-pip ${isActive ? 'active' : ''}`}
                        onClick={() => {
                          playSparkle();
                          handleSelectPartner(p.id);
                          void playVoiceQueue(['partner_hi']);
                        }}
                        title={
                          state.customCharacters[p.id]?.name || p.name
                        }
                      >
                        <CharacterAvatar
                          character={p}
                          override={state.customCharacters[p.id]}
                          size={38}
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Right: 4 Character-Featured Tactile Jewel Cards */}
            <section className="home-cards-grid" aria-label="놀이 고르기">
              <button
                className="jewel-activity-card card-combine"
                onClick={() => navigateTo('combine-select')}
              >
                <div className="jewel-card-top">
                  <div className="jewel-card-avatar">
                    <CharacterAvatar
                      character={starPing}
                      override={state.customCharacters[starPing.id]}
                      size={66}
                    />
                  </div>
                  <span className="jewel-tag">ㅅ + ㅏ = 사</span>
                </div>
                <div className="jewel-card-text">
                  <h2>마법 글자 합체</h2>
                  <p>1단계 · 2단계 · 자유 큐브</p>
                </div>
              </button>

              <button
                className="jewel-activity-card card-catch"
                onClick={() => navigateTo('catch-select')}
              >
                <div className="jewel-card-top">
                  <div className="jewel-card-avatar">
                    <CharacterAvatar
                      character={berryPing}
                      override={state.customCharacters[berryPing.id]}
                      size={66}
                    />
                  </div>
                  <span className="jewel-tag">3콤보 캐치!</span>
                </div>
                <div className="jewel-card-text">
                  <h2>소리 듣고 캐치!</h2>
                  <p>그림 · 글자 · 복습 미션</p>
                </div>
              </button>

              <button
                className="jewel-activity-card card-books"
                onClick={() => {
                  setSelectedBook(null);
                  navigateTo('books-select');
                }}
              >
                <div className="jewel-card-top">
                  <div className="jewel-card-avatar">
                    <CharacterAvatar
                      character={heartPing}
                      override={state.customCharacters[heartPing.id]}
                      size={66}
                    />
                  </div>
                  <span className="jewel-tag">그림책 2권 + AI</span>
                </div>
                <div className="jewel-card-text">
                  <h2>반짝 동화책</h2>
                  <p>내가 먼저 읽는 그림책</p>
                </div>
              </button>

              <button
                className="jewel-activity-card card-collection"
                onClick={() => navigateTo('collection')}
              >
                <div className="jewel-card-top">
                  <div className="jewel-card-avatar">
                    <CharacterAvatar
                      character={rainbowPing}
                      override={state.customCharacters[rainbowPing.id]}
                      size={66}
                    />
                  </div>
                  <span className="jewel-tag">
                    <Sparkles size={12} /> {unlockedPings.length}/
                    {ROYAL_PINGS.length} 캐치
                  </span>
                </div>
                <div className="jewel-card-text">
                  <h2>하트 캐치북</h2>
                  <p>모은 로열핑 · 낱말 도감</p>
                </div>
              </button>
            </section>
          </main>
        </div>
      )}

      {/* COMBINE STAGE SELECT SCREEN */}
      {screen === 'combine-select' && (
        <div className="play-screen select-screen">
          <header className="play-topbar">
            <div className="play-nav-group">
              <button
                className="btn-nav-circle"
                onClick={() => navigateTo('home')}
                aria-label="뒤로가기"
              >
                <ArrowLeft size={22} />
              </button>
            </div>
            <h2 className="select-screen-title">✨ 어떤 합체 놀이를 할까?</h2>
            <div className="play-right-group" />
          </header>

          <div className="stage-cards-row three-cols">
            <button
              className="big-stage-card rose"
              onClick={() => {
                setCombineStage('step1');
                navigateTo('combine-play');
              }}
            >
              <div className="stage-badge-pill">1단계</div>
              <CharacterAvatar
                character={peachPing}
                override={state.customCharacters[peachPing.id]}
                size={84}
                className="stage-ping-avatar"
              />
              <div className="stage-visual-demo">
                <span>ㅅ</span>
                <span className="op">+</span>
                <span>ㅏ</span>
                <span className="op">=</span>
                <span className="res">사</span>
              </div>
              <h3>한 글자 합체</h3>
              <p>한 글자부터 차근차근 캐치!</p>
            </button>

            <button
              className="big-stage-card lavender"
              onClick={() => {
                setCombineStage('step2');
                navigateTo('combine-play');
              }}
            >
              <div className="stage-badge-pill">2단계 ⭐</div>
              <CharacterAvatar
                character={starPing}
                override={state.customCharacters[starPing.id]}
                size={84}
                className="stage-ping-avatar"
              />
              <div className="stage-visual-demo">
                <span>사</span>
                <span className="op">+</span>
                <span>자</span>
                <span className="op">=</span>
                <span className="res">🦁사자</span>
              </div>
              <h3>두 글자 단어</h3>
              <p>글자 두 개로 낱말 완성!</p>
            </button>

            <button
              className="big-stage-card mint"
              onClick={() => {
                setCombineStage('free');
                navigateTo('combine-play');
              }}
            >
              <div className="stage-badge-pill">자유 놀이</div>
              <CharacterAvatar
                character={mintPing}
                override={state.customCharacters[mintPing.id]}
                size={84}
                className="stage-ping-avatar"
              />
              <div className="stage-visual-demo">
                <span className="res">🪄 ㄱ~ㅎ + ㅏ~ㅣ</span>
              </div>
              <h3>자유 마법 큐브</h3>
              <p>마음대로 합쳐 소리를 들어요!</p>
            </button>
          </div>
        </div>
      )}

      {/* COMBINE PLAY SCREEN */}
      {screen === 'combine-play' && (
        <CombineGame
          key={combineStage}
          stage={combineStage}
          caughtIds={state.caughtIds}
          customCharacters={state.customCharacters}
          activePartner={activePartner}
          onBack={() => navigateTo('combine-select')}
          onHome={() => navigateTo('home')}
          onMastery={handleMastery}
          onCatch={handleCatch}
          onStarEarned={handleStarEarned}
        />
      )}

      {/* SOUND CATCH STAGE SELECT SCREEN */}
      {screen === 'catch-select' && (
        <div className="play-screen select-screen">
          <header className="play-topbar">
            <div className="play-nav-group">
              <button
                className="btn-nav-circle"
                onClick={() => navigateTo('home')}
                aria-label="뒤로가기"
              >
                <ArrowLeft size={22} />
              </button>
            </div>
            <h2 className="select-screen-title">💖 어떤 소리 찾기를 할까?</h2>
            <div className="play-right-group" />
          </header>

          <div className="stage-cards-row three-cols">
            <button
              className="big-stage-card rose"
              onClick={() => {
                setCatchMode('word');
                navigateTo('catch-play');
              }}
            >
              <div className="stage-badge-pill">1단계</div>
              <CharacterAvatar
                character={berryPing}
                override={state.customCharacters[berryPing.id]}
                size={84}
                className="stage-ping-avatar"
              />
              <div className="stage-visual-demo">🦁 사자</div>
              <h3>그림 + 낱말 찾기</h3>
              <p>그림과 낱말을 함께 보며 찾아요!</p>
            </button>

            <button
              className="big-stage-card lavender"
              onClick={() => {
                setCatchMode('syllable');
                navigateTo('catch-play');
              }}
            >
              <div className="stage-badge-pill">2단계 ⭐</div>
              <CharacterAvatar
                character={auroraPing}
                override={state.customCharacters[auroraPing.id]}
                size={84}
                className="stage-ping-avatar"
              />
              <div className="stage-visual-demo">사</div>
              <h3>글자만 보고 찾기</h3>
              <p>그림 없이 글자만 보고 척척!</p>
            </button>

            <button
              className="big-stage-card mint"
              onClick={() => {
                setCatchMode('review');
                navigateTo('catch-play');
              }}
            >
              <div className="stage-badge-pill">복습 미션 💝</div>
              <CharacterAvatar
                character={chocoPing}
                override={state.customCharacters[chocoPing.id]}
                size={84}
                className="stage-ping-avatar"
              />
              <div className="stage-visual-demo">💖 3콤보</div>
              <h3>맞춤 복습 캐치</h3>
              <p>헷갈렸던 글자만 쏙쏙 연습!</p>
            </button>
          </div>
        </div>
      )}

      {/* SOUND CATCH PLAY SCREEN */}
      {screen === 'catch-play' && (
        <SoundCatchGame
          key={catchMode}
          mode={catchMode}
          mastery={state.mastery}
          caughtIds={state.caughtIds}
          customCharacters={state.customCharacters}
          onBack={() => navigateTo('catch-select')}
          onHome={() => navigateTo('home')}
          onMastery={handleMastery}
          onCatch={handleCatch}
          onStarEarned={handleStarEarned}
        />
      )}

      {/* STORYBOOKS (Bookshelf & Reader) */}
      {(screen === 'books-select' || screen === 'books-play') && (
        <MiniBookReader
          childName={state.childName}
          aiBooks={state.aiBooks}
          selectedBook={selectedBook}
          mastery={state.mastery}
          geminiApiKey={state.geminiApiKey}
          activePartner={activePartner}
          customCharacters={state.customCharacters}
          onSelectBook={(book) => {
            setSelectedBook(book);
            setScreen(book ? 'books-play' : 'books-select');
          }}
          onAddAiBook={handleAddAiBook}
          onBookCompleted={() => handleStarEarned(1)}
          onHome={() => {
            setSelectedBook(null);
            navigateTo('home');
          }}
        />
      )}

      {/* COLLECTION BOOK */}
      {screen === 'collection' && (
        <CollectionBook
          caughtIds={state.caughtIds}
          activePartnerId={state.activePartnerId}
          customCharacters={state.customCharacters}
          onSelectPartner={handleSelectPartner}
          onBack={() => navigateTo('home')}
          onHome={() => navigateTo('home')}
        />
      )}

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
