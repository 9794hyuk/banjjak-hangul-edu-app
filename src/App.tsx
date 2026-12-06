import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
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
  const [needsAudioUnlock, setNeedsAudioUnlock] = useState(false);

  const openingPlayedRef = useRef(false);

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

  const playOpeningLine = useCallback((childName: string) => {
    const trimmed = childName.trim() || '앤써니';
    const items =
      trimmed === '앤써니'
        ? ['opening_anthony']
        : [`하이 ${trimmed}! 우리 같이 한글놀이 해보자!`];
    return playVoiceQueue(items, () => {
      openingPlayedRef.current = true;
      setNeedsAudioUnlock(false);
    });
  }, []);

  // Auto-play Home opening voice greeting on initial entry with graceful browser autoplay fallback
  useEffect(() => {
    if (!hydrated || screen !== 'home' || openingPlayedRef.current) return;

    let cancelled = false;
    void playOpeningLine(state.childName).then((ok) => {
      if (!cancelled && !ok && !openingPlayedRef.current) {
        setNeedsAudioUnlock(true);
      }
    });

    const handleFirstTap = (ev: PointerEvent) => {
      if (openingPlayedRef.current) return;
      const target = ev.target as HTMLElement | null;
      // If user immediately taps into an activity card or parent settings, mark handled without interrupting
      if (
        target?.closest('.jewel-activity-card') ||
        target?.closest('.btn-parent-icon') ||
        target?.closest('.modal-backdrop')
      ) {
        openingPlayedRef.current = true;
        setNeedsAudioUnlock(false);
        return;
      }
      playSparkle();
      void playOpeningLine(state.childName);
    };

    window.addEventListener('pointerdown', handleFirstTap, { once: true });
    return () => {
      cancelled = true;
      window.removeEventListener('pointerdown', handleFirstTap);
    };
  }, [hydrated, screen, state.childName, playOpeningLine]);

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
  const partnerBarPings = useMemo(() => {
    const firstFive = unlockedPings.slice(0, 5);
    if (!firstFive.some((p) => p.id === activePartner.id)) {
      return [activePartner, ...unlockedPings.filter((p) => p.id !== activePartner.id).slice(0, 4)];
    }
    return firstFive;
  }, [unlockedPings, activePartner]);

  const starPing = getPingById('ping-star');
  const berryPing = getPingById('ping-berry');
  const heartPing = getPingById('ping-heart');
  const rainbowPing = getPingById('ping-rainbow');
  const peachPing = getPingById('ping-peach');
  const mintPing = getPingById('ping-mint');
  const auroraPing = getPingById('ping-aurora');
  const chocoPing = getPingById('ping-choco');
  const luckyPing = getPingById('tp-010');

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
              <CharacterAvatar
                character={heartPing}
                override={state.customCharacters[heartPing.id]}
                size={34}
                className="brand-mini-avatar"
              />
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
            {/* Left: Interactive Opening Greeting Mascot + Quick Partner Switcher */}
            <section className="home-mascot-col">
              <button
                className="mascot-medallion"
                onClick={() => {
                  playSparkle();
                  void playOpeningLine(state.childName);
                }}
              >
                <div className="medallion-halo" />
                <CharacterAvatar
                  character={activePartner}
                  override={state.customCharacters[activePartner.id]}
                  size={168}
                  variant="standee"
                  className="home-mascot-standee"
                />
              </button>

              <div className="home-greeting-bubble">
                <h1>
                  하이, <span className="hero-name">{state.childName}</span>~~!
                </h1>
                <p>우리 같이 한글놀이 해보자! 💖</p>
                <button
                  className={`btn-greet-pill ${needsAudioUnlock ? 'pulse-invite' : ''}`}
                  onClick={() => {
                    playSparkle();
                    void playOpeningLine(state.childName);
                  }}
                >
                  <Volume2 size={15} />
                  <span>
                    {needsAudioUnlock
                      ? `👆 톡! ${activePartnerName} 인사 듣기`
                      : '인사 다시 듣기'}
                  </span>
                </button>
              </div>

              {partnerBarPings.length > 1 && (
                <div className="partner-strip" aria-label="내 티니핑 친구 바꾸기">
                  {partnerBarPings.map((p) => {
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
                        title={state.customCharacters[p.id]?.name || p.name}
                      >
                        <CharacterAvatar
                          character={p}
                          override={state.customCharacters[p.id]}
                          size={36}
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
                <div className="jewel-card-main">
                  <span className="jewel-tag">1~4단계 · 받침!</span>
                  <div className="jewel-card-text">
                    <h2>마법 글자 합체</h2>
                    <p>1~4단계 · 받침 합체까지!</p>
                  </div>
                </div>
                <CharacterAvatar
                  character={starPing}
                  override={state.customCharacters[starPing.id]}
                  size={114}
                  variant="standee"
                  className="jewel-card-standee"
                />
              </button>

              <button
                className="jewel-activity-card card-catch"
                onClick={() => navigateTo('catch-select')}
              >
                <div className="jewel-card-main">
                  <span className="jewel-tag">3콤보 캐치!</span>
                  <div className="jewel-card-text">
                    <h2>소리 듣고 캐치!</h2>
                    <p>그림 · 글자 · 복습 미션</p>
                  </div>
                </div>
                <CharacterAvatar
                  character={berryPing}
                  override={state.customCharacters[berryPing.id]}
                  size={114}
                  variant="standee"
                  className="jewel-card-standee"
                />
              </button>

              <button
                className="jewel-activity-card card-books"
                onClick={() => {
                  setSelectedBook(null);
                  navigateTo('books-select');
                }}
              >
                <div className="jewel-card-main">
                  <span className="jewel-tag">그림책 5권 + 내 동화</span>
                  <div className="jewel-card-text">
                    <h2>반짝 동화책</h2>
                    <p>내가 먼저 읽고 직접 만드는 책</p>
                  </div>
                </div>
                <CharacterAvatar
                  character={heartPing}
                  override={state.customCharacters[heartPing.id]}
                  size={114}
                  variant="standee"
                  className="jewel-card-standee"
                />
              </button>

              <button
                className="jewel-activity-card card-collection"
                onClick={() => navigateTo('collection')}
              >
                <div className="jewel-card-main">
                  <span className="jewel-tag">
                    <Sparkles size={12} /> {unlockedPings.length}/
                    {ROYAL_PINGS.length} 캐치
                  </span>
                  <div className="jewel-card-text">
                    <h2>하트 캐치북</h2>
                    <p>모은 티니핑 · 낱말 도감</p>
                  </div>
                </div>
                <CharacterAvatar
                  character={rainbowPing}
                  override={state.customCharacters[rainbowPing.id]}
                  size={114}
                  variant="standee"
                  className="jewel-card-standee"
                />
              </button>
            </section>
          </main>
        </div>
      )}

      {/* COMBINE STAGE SELECT SCREEN (2x2 Big Cards + Top-Right Free Cube) */}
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
            <div className="play-right-group">
              <button
                className="btn-free-cube-pill"
                onClick={() => {
                  setCombineStage('free');
                  navigateTo('combine-play');
                }}
              >
                <span>🪄 자유 큐브</span>
              </button>
            </div>
          </header>

          <div className="stage-cards-row two-by-two">
            <button
              className="big-stage-card horizontal rose"
              onClick={() => {
                setCombineStage('step1');
                navigateTo('combine-play');
              }}
            >
              <CharacterAvatar
                character={peachPing}
                override={state.customCharacters[peachPing.id]}
                size={94}
                variant="standee"
                className="stage-ping-standee"
              />
              <div className="stage-card-body">
                <div className="stage-top-row">
                  <span className="stage-badge-pill">1단계</span>
                  <div className="stage-visual-demo compact">
                    <span>ㅅ</span>
                    <span className="op">+</span>
                    <span>ㅏ</span>
                    <span className="op">=</span>
                    <span className="res">사</span>
                  </div>
                </div>
                <h3>한 글자 합체</h3>
                <p>자음 + 모음 첫 걸음!</p>
              </div>
            </button>

            <button
              className="big-stage-card horizontal lavender"
              onClick={() => {
                setCombineStage('step2');
                navigateTo('combine-play');
              }}
            >
              <CharacterAvatar
                character={starPing}
                override={state.customCharacters[starPing.id]}
                size={94}
                variant="standee"
                className="stage-ping-standee"
              />
              <div className="stage-card-body">
                <div className="stage-top-row">
                  <span className="stage-badge-pill">2단계</span>
                  <div className="stage-visual-demo compact">
                    <span>사</span>
                    <span className="op">+</span>
                    <span>자</span>
                    <span className="op">=</span>
                    <span className="res">🦁사자</span>
                  </div>
                </div>
                <h3>두 글자 단어</h3>
                <p>글자 두 개로 낱말 완성!</p>
              </div>
            </button>

            <button
              className="big-stage-card horizontal mint"
              onClick={() => {
                setCombineStage('batchim1');
                navigateTo('combine-play');
              }}
            >
              <CharacterAvatar
                character={mintPing}
                override={state.customCharacters[mintPing.id]}
                size={94}
                variant="standee"
                className="stage-ping-standee"
              />
              <div className="stage-card-body">
                <div className="stage-top-row">
                  <span className="stage-badge-pill">3단계 · 받침 ⭐</span>
                  <div className="stage-visual-demo compact">
                    <span>ㄱ+ㅗ+ㅁ</span>
                    <span className="op">=</span>
                    <span className="res">🐻곰</span>
                  </div>
                </div>
                <h3>한 글자 받침</h3>
                <p>아래 받침까지 쏙 합체!</p>
              </div>
            </button>

            <button
              className="big-stage-card horizontal gold"
              onClick={() => {
                setCombineStage('batchim2');
                navigateTo('combine-play');
              }}
            >
              <CharacterAvatar
                character={auroraPing}
                override={state.customCharacters[auroraPing.id]}
                size={94}
                variant="standee"
                className="stage-ping-standee"
              />
              <div className="stage-card-body">
                <div className="stage-top-row">
                  <span className="stage-badge-pill">4단계 · 마스터 👑</span>
                  <div className="stage-visual-demo compact">
                    <span>수+박</span>
                    <span className="op">=</span>
                    <span className="res">🍉수박</span>
                  </div>
                </div>
                <h3>받침 낱말 완성</h3>
                <p>받침 있는 두 글자 도전!</p>
              </div>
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
                size={96}
                variant="standee"
                className="stage-ping-standee"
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
                character={luckyPing}
                override={state.customCharacters[luckyPing.id]}
                size={96}
                variant="standee"
                className="stage-ping-standee"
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
                size={96}
                variant="standee"
                className="stage-ping-standee"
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
