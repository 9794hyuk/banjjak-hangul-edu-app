import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Home,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {
  CONSONANTS,
  HANGUL_WORDS,
  VOWELS,
  composeHangul,
  findMatchingWord,
} from '../data/hangulCurriculum';
import { ROYAL_PINGS, ROYAL_THEME } from '../data/themes';
import type {
  CombineStage,
  CustomCharacterOverride,
  HangulWord,
  RoyalPingCharacter,
} from '../types/edu';
import {
  playFanfare,
  playGentleRetry,
  playPop,
  playSnap,
  playSparkle,
  playVoiceQueue,
  stopAllSpeech,
} from '../services/audio';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  stage: CombineStage;
  caughtIds: string[];
  customCharacters: Record<string, CustomCharacterOverride>;
  activePartner: RoyalPingCharacter;
  onBack: () => void;
  onHome: () => void;
  onMastery: (key: string, isCorrect: boolean) => void;
  onCatch: (itemId: string) => void;
  onStarEarned: (count?: number) => void;
}

type FusionState = 'idle' | 'syllable_ok' | 'word_done' | 'wrong';

export const CombineGame: React.FC<Props> = ({
  stage,
  caughtIds,
  customCharacters,
  activePartner,
  onBack,
  onHome,
  onMastery,
  onCatch,
  onStarEarned,
}) => {
  const [missionIdx, setMissionIdx] = useState(0);
  const [activeSyllableIdx, setActiveSyllableIdx] = useState<0 | 1>(0);
  const [completedSyllables, setCompletedSyllables] = useState<
    [string | null, string | null]
  >([null, null]);
  const [slotCho, setSlotCho] = useState<string | null>(null);
  const [slotJung, setSlotJung] = useState<string | null>(null);
  const [fusionResult, setFusionResult] = useState<string | null>(null);
  const [fusionState, setFusionState] = useState<FusionState>('idle');
  const [dropActive, setDropActive] = useState(false);
  const [hintChar, setHintChar] = useState<string | null>(null);
  const [wrongStreak, setWrongStreak] = useState(0);
  const [toastInfo, setToastInfo] = useState<{
    badge: string;
    title: string;
    charIdx: number;
  } | null>(null);

  const dropzoneRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  const slotChoRef = useRef<string | null>(null);
  const slotJungRef = useRef<string | null>(null);
  const fusionStateRef = useRef<FusionState>('idle');
  const stageRef = useRef<CombineStage>(stage);
  const syllableIdxRef = useRef<0 | 1>(0);
  const missionIdxRef = useRef<number>(0);
  const missionRef = useRef<HangulWord>(HANGUL_WORDS[0]);
  const caughtIdsRef = useRef<string[]>(caughtIds);
  const wrongStreakRef = useRef<number>(0);

  const currentMission = HANGUL_WORDS[missionIdx % HANGUL_WORDS.length];

  useEffect(() => {
    slotChoRef.current = slotCho;
    slotJungRef.current = slotJung;
    fusionStateRef.current = fusionState;
    stageRef.current = stage;
    syllableIdxRef.current = activeSyllableIdx;
    missionIdxRef.current = missionIdx;
    missionRef.current = currentMission;
    caughtIdsRef.current = caughtIds;
    wrongStreakRef.current = wrongStreak;
  });

  const schedule = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  };

  const clearTimers = () => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      stopAllSpeech();
    };
  }, []);

  const resetSlots = (keepCompleted = false) => {
    setSlotCho(null);
    setSlotJung(null);
    slotChoRef.current = null;
    slotJungRef.current = null;
    setFusionResult(null);
    setFusionState('idle');
    fusionStateRef.current = 'idle';
    setHintChar(null);
    if (!keepCompleted) {
      setActiveSyllableIdx(0);
      syllableIdxRef.current = 0;
      setCompletedSyllables([null, null]);
      setWrongStreak(0);
      wrongStreakRef.current = 0;
    }
  };

  const speakMission = (
    m: HangulWord = missionRef.current,
    st: CombineStage = stageRef.current,
    sylIdx: 0 | 1 = syllableIdxRef.current
  ) => {
    if (st === 'step1') {
      void playVoiceQueue([m.word, m.syllables[0].target]);
    } else if (st === 'step2') {
      void playVoiceQueue([m.word, m.syllables[sylIdx].target]);
    }
  };

  useEffect(() => {
    if (stage !== 'free') {
      const id = window.setTimeout(() => {
        speakMission(missionRef.current, stage, 0);
      }, 220);
      return () => window.clearTimeout(id);
    }
    return undefined;
  }, [stage]);

  const pickNextCatchCharIdx = (fallbackIdx: number) => {
    const lockedIdx = ROYAL_PINGS.findIndex(
      (p) => !caughtIdsRef.current.includes(p.id)
    );
    return lockedIdx >= 0 ? lockedIdx : fallbackIdx % ROYAL_PINGS.length;
  };

  const computeNextHint = (m: HangulWord, sylIdx: 0 | 1) => {
    const part = m.syllables[sylIdx];
    return slotChoRef.current !== part.cho ? part.cho : part.jung;
  };

  const triggerHint = () => {
    if (stage === 'free') return;
    playSparkle();
    const sylIdx = stage === 'step2' ? activeSyllableIdx : 0;
    const targetChar = computeNextHint(currentMission, sylIdx);
    setHintChar(targetChar);
    void playVoiceQueue(['hint_ping']);
  };

  const triggerAutoFusion = (cho: string, jung: string) => {
    const comp = composeHangul(cho, jung);
    if (!comp) return;
    setFusionResult(comp);
    setHintChar(null);

    const st = stageRef.current;
    const m = missionRef.current;
    const curIdx = missionIdxRef.current;

    if (st === 'step1') {
      const target = m.syllables[0].target;
      if (comp === target) {
        setFusionState('word_done');
        fusionStateRef.current = 'word_done';
        setWrongStreak(0);
        playFanfare();
        onMastery(comp, true);
        onCatch(`word-${m.word}`);
        const charIdx = pickNextCatchCharIdx(curIdx);
        onCatch(ROYAL_PINGS[charIdx].id);
        onStarEarned(1);

        const dispName =
          customCharacters[ROYAL_PINGS[charIdx].id]?.name ||
          ROYAL_PINGS[charIdx].name;
        setToastInfo({
          badge: ROYAL_THEME.catchPhrase,
          title: `${m.emoji} ${m.word}의 '${comp}' 캐치! (${dispName})`,
          charIdx,
        });
        void playVoiceQueue([comp, m.word, ROYAL_THEME.praiseAudioKey]);

        schedule(() => {
          setToastInfo(null);
          const nextIdx = (curIdx + 1) % HANGUL_WORDS.length;
          setMissionIdx(nextIdx);
          resetSlots(false);
          speakMission(HANGUL_WORDS[nextIdx], 'step1', 0);
        }, 2100);
      } else {
        setFusionState('wrong');
        fusionStateRef.current = 'wrong';
        const nextWrong = wrongStreakRef.current + 1;
        setWrongStreak(nextWrong);
        playGentleRetry();
        onMastery(target, false);
        void playVoiceQueue([comp, 'retry']);
        schedule(() => {
          resetSlots(true);
          if (nextWrong >= 2) {
            setHintChar(m.syllables[0].cho);
          }
        }, 1250);
      }
      return;
    }

    if (st === 'step2') {
      const idx = syllableIdxRef.current;
      const target = m.syllables[idx].target;
      if (comp === target) {
        onMastery(comp, true);
        setWrongStreak(0);
        setCompletedSyllables((prev) => {
          const next: [string | null, string | null] = [...prev] as [
            string | null,
            string | null,
          ];
          next[idx] = comp;
          return next;
        });

        if (idx === 0) {
          setFusionState('syllable_ok');
          fusionStateRef.current = 'syllable_ok';
          playSparkle();
          void playVoiceQueue([comp, 'next_syl', m.syllables[1].target]);
          schedule(() => {
            setActiveSyllableIdx(1);
            syllableIdxRef.current = 1;
            resetSlots(true);
          }, 1150);
        } else {
          setFusionState('word_done');
          fusionStateRef.current = 'word_done';
          playFanfare();
          onMastery(m.word, true);
          onCatch(`word-${m.word}`);
          const charIdx = pickNextCatchCharIdx(curIdx);
          onCatch(ROYAL_PINGS[charIdx].id);
          onStarEarned(2);

          const dispName =
            customCharacters[ROYAL_PINGS[charIdx].id]?.name ||
            ROYAL_PINGS[charIdx].name;
          setToastInfo({
            badge: '2단계 보석 캐치! 🌟',
            title: `${m.emoji} ${m.word} 완성! (${dispName})`,
            charIdx,
          });
          void playVoiceQueue([comp, m.word, 'praise_great']);

          schedule(() => {
            setToastInfo(null);
            const nextIdx = (curIdx + 1) % HANGUL_WORDS.length;
            setMissionIdx(nextIdx);
            resetSlots(false);
            speakMission(HANGUL_WORDS[nextIdx], 'step2', 0);
          }, 2250);
        }
      } else {
        setFusionState('wrong');
        fusionStateRef.current = 'wrong';
        const nextWrong = wrongStreakRef.current + 1;
        setWrongStreak(nextWrong);
        playGentleRetry();
        onMastery(target, false);
        void playVoiceQueue([comp, 'retry']);
        schedule(() => {
          resetSlots(true);
          if (nextWrong >= 2) {
            setHintChar(m.syllables[idx].cho);
          }
        }, 1250);
      }
      return;
    }

    // Free exploration mode
    setFusionState('syllable_ok');
    fusionStateRef.current = 'syllable_ok';
    playSparkle();
    onMastery(comp, true);
    const matched = findMatchingWord(comp);
    if (matched) {
      onCatch(`word-${matched.word}`);
      void playVoiceQueue([comp, matched.word]);
    } else {
      void playVoiceQueue([comp]);
    }
    schedule(() => {
      setFusionState('idle');
      fusionStateRef.current = 'idle';
    }, 650);
  };

  const applyBlockToSlot = (
    type: 'cho' | 'jung',
    char: string,
    hint: string
  ) => {
    if (
      fusionStateRef.current === 'word_done' ||
      fusionStateRef.current === 'syllable_ok'
    ) {
      return;
    }
    playSnap();
    if (hintChar === char) {
      setHintChar(null);
    }
    const nextCho = type === 'cho' ? char : slotChoRef.current;
    const nextJung = type === 'jung' ? char : slotJungRef.current;

    if (type === 'cho') {
      setSlotCho(char);
      slotChoRef.current = char;
    } else {
      setSlotJung(char);
      slotJungRef.current = char;
    }

    if (nextCho && nextJung) {
      triggerAutoFusion(nextCho, nextJung);
    } else {
      void playVoiceQueue([hint]);
    }
  };

  const handleTilePointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    type: 'cho' | 'jung',
    char: string,
    hint: string
  ) => {
    e.preventDefault();
    if (
      fusionStateRef.current === 'word_done' ||
      fusionStateRef.current === 'syllable_ok'
    ) {
      return;
    }
    playPop();

    const startX = e.clientX;
    const startY = e.clientY;
    let moved = false;

    const ghost = document.createElement('div');
    ghost.className = `drag-ghost ${type}`;
    ghost.innerHTML = `<span class="drag-ghost-char">${char}</span><span class="drag-ghost-hint">${hint}</span>`;
    ghost.style.left = `${startX}px`;
    ghost.style.top = `${startY}px`;
    ghost.style.display = 'none';
    document.body.appendChild(ghost);

    const onMove = (ev: PointerEvent) => {
      if (Math.hypot(ev.clientX - startX, ev.clientY - startY) > 8) {
        moved = true;
        ghost.style.display = 'flex';
      }
      ghost.style.left = `${ev.clientX}px`;
      ghost.style.top = `${ev.clientY}px`;

      const zone = dropzoneRef.current;
      if (zone) {
        const r = zone.getBoundingClientRect();
        const over =
          ev.clientX >= r.left - 24 &&
          ev.clientX <= r.right + 24 &&
          ev.clientY >= r.top - 24 &&
          ev.clientY <= r.bottom + 24;
        setDropActive(over);
      }
    };

    const onUp = (ev: PointerEvent) => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      ghost.remove();
      setDropActive(false);

      if (!moved) {
        applyBlockToSlot(type, char, hint);
        return;
      }

      const zone = dropzoneRef.current;
      if (zone) {
        const r = zone.getBoundingClientRect();
        const dropped =
          ev.clientX >= r.left - 35 &&
          ev.clientX <= r.right + 35 &&
          ev.clientY >= r.top - 35 &&
          ev.clientY <= r.bottom + 35;
        if (dropped) {
          applyBlockToSlot(type, char, hint);
        }
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
  };

  const freeMatchedWord =
    stage === 'free' && fusionResult
      ? findMatchingWord(fusionResult)
      : undefined;

  const rewardChar =
    toastInfo !== null ? ROYAL_PINGS[toastInfo.charIdx] : ROYAL_PINGS[0];

  const handleNextWord = () => {
    playPop();
    clearTimers();
    setToastInfo(null);
    const nextIdx = (missionIdx + 1) % HANGUL_WORDS.length;
    setMissionIdx(nextIdx);
    resetSlots(false);
    speakMission(HANGUL_WORDS[nextIdx], stage, 0);
  };

  // Dynamic companion reaction inside the Heart-Jewel Cube
  let cubeSpeech = '자음·모음을 쏙 넣어봐!';
  if (fusionState === 'word_done') {
    cubeSpeech = `와아! ${currentMission.word} 캐치 성공! 💖`;
  } else if (fusionState === 'syllable_ok') {
    cubeSpeech =
      stage === 'step2'
        ? '좋아! 이제 2번째 글자!'
        : freeMatchedWord
          ? `${freeMatchedWord.emoji} ${freeMatchedWord.word}!`
          : '반짝! 합체 성공! ✨';
  } else if (fusionState === 'wrong') {
    cubeSpeech = '어라? 다시 한 번 해볼까?';
  } else if (hintChar) {
    cubeSpeech = `반짝이는 '${hintChar}'를 눌러봐!`;
  } else if (slotCho && !slotJung) {
    const choHint =
      CONSONANTS.find((c) => c.char === slotCho)?.soundHint || slotCho;
    cubeSpeech = `${choHint}! 이제 모음 차례야!`;
  } else if (!slotCho && slotJung) {
    cubeSpeech = `'${slotJung}'! 이제 자음을 찾아볼까?`;
  }

  return (
    <div className="play-screen combine-play-screen">
      {/* Minimal Top Bar: Back + Home + Mission Pill + Hint & Next */}
      <header className="play-topbar">
        <div className="play-nav-group">
          <button
            className="btn-nav-circle"
            onClick={() => {
              stopAllSpeech();
              playPop();
              onBack();
            }}
            aria-label="뒤로가기"
          >
            <ArrowLeft size={22} />
          </button>
          <button
            className="btn-nav-circle home"
            onClick={() => {
              stopAllSpeech();
              playPop();
              onHome();
            }}
            aria-label="홈으로"
          >
            <Home size={20} />
          </button>
        </div>

        {stage === 'step1' && (
          <button
            className="mission-pill-btn"
            onClick={() => speakMission(currentMission, 'step1', 0)}
          >
            <span className="mission-pill-emoji">{currentMission.emoji}</span>
            <span className="mission-pill-text">
              {currentMission.word}의{' '}
              <strong className="mission-target-chip">
                {currentMission.syllables[0].target}
              </strong>{' '}
              합체!
            </span>
            <span className="mission-pill-audio">
              <Volume2 size={18} />
            </span>
          </button>
        )}

        {stage === 'step2' && (
          <button
            className="mission-pill-btn"
            onClick={() =>
              speakMission(currentMission, 'step2', activeSyllableIdx)
            }
          >
            <span className="mission-pill-emoji">{currentMission.emoji}</span>
            <span className="mission-pill-text">
              {currentMission.word}:{' '}
              <strong
                className={`mission-syl-pill ${
                  completedSyllables[0]
                    ? 'done'
                    : activeSyllableIdx === 0
                      ? 'current'
                      : ''
                }`}
              >
                {currentMission.syllables[0].target}
              </strong>
              {' + '}
              <strong
                className={`mission-syl-pill ${
                  completedSyllables[1]
                    ? 'done'
                    : activeSyllableIdx === 1
                      ? 'current'
                      : ''
                }`}
              >
                {currentMission.syllables[1].target}
              </strong>
            </span>
            <span className="mission-pill-audio">
              <Volume2 size={18} />
            </span>
          </button>
        )}

        {stage === 'free' && (
          <div className="mission-pill-btn static">
            <span className="mission-pill-emoji">🪄</span>
            <span className="mission-pill-text">자유 마법 큐브 놀이터</span>
          </div>
        )}

        <div className="play-right-group">
          {stage !== 'free' ? (
            <>
              <button
                className="btn-hint-pill"
                onClick={triggerHint}
                aria-label="힌트 보기"
              >
                <Lightbulb size={16} />
                <span>힌트</span>
              </button>
              <button className="btn-next-word" onClick={handleNextWord}>
                <RefreshCw size={15} />
                <span>다른 단어</span>
              </button>
            </>
          ) : (
            <button
              className="btn-next-word"
              onClick={() => {
                playPop();
                clearTimers();
                resetSlots(false);
              }}
            >
              <RotateCcw size={16} />
              <span>비우기</span>
            </button>
          )}
        </div>
      </header>

      {/* Landscape 3-Column No-Scroll Fusion Board */}
      <div className="combine-board">
        {/* Left: 14 Consonants with Korean Names (ㅅ = 시옷) */}
        <section className="jamo-tray tray-cho" aria-label="자음">
          <div className="tray-header cho">자음</div>
          <div className="tile-grid-cho">
            {CONSONANTS.map((item) => (
              <div
                key={item.char}
                role="button"
                tabIndex={0}
                onPointerDown={(e) =>
                  handleTilePointerDown(e, 'cho', item.char, item.soundHint)
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    applyBlockToSlot('cho', item.char, item.soundHint);
                  }
                }}
                className={`jamo-tile cho ${slotCho === item.char ? 'selected' : ''} ${
                  hintChar === item.char ? 'hint-glow' : ''
                }`}
              >
                <span className="jamo-char">{item.char}</span>
                <span className="jamo-hint">{item.soundHint}</span>
              </div>
            ))}
          </div>
        </section>

        {/* Center: Royal Heart-Jewel Catch Cube with Live Companion Reaction */}
        <section
          ref={dropzoneRef}
          className={`fusion-dropzone ${dropActive ? 'drop-active' : ''}`}
          aria-label="로열 보석 캐치 큐브"
        >
          <div className="cube-companion-strip">
            <CharacterAvatar
              character={activePartner}
              override={customCharacters[activePartner.id]}
              size={48}
            />
            <div className="cube-speech-bubble">{cubeSpeech}</div>
          </div>

          {stage === 'step2' && (
            <div className="word-progress-slots">
              {([0, 1] as const).map((idx) => {
                const doneChar = completedSyllables[idx];
                const isCur = activeSyllableIdx === idx && !doneChar;
                return (
                  <div
                    key={idx}
                    className={`progress-syl-box ${
                      doneChar ? 'done' : isCur ? 'current' : 'waiting'
                    }`}
                  >
                    {doneChar || idx + 1}
                  </div>
                );
              })}
            </div>
          )}

          {fusionState === 'word_done' ? (
            <div className="fusion-result-wrap anim-fusion">
              <div className="fusion-done-emoji">{currentMission.emoji}</div>
              <div className="fusion-word-badge">
                {stage === 'step2' ? currentMission.word : fusionResult}
              </div>
              <div className="fusion-status ok">
                🎉 {currentMission.word} 완성!
              </div>
            </div>
          ) : fusionResult ? (
            <div
              className={`fusion-result-wrap ${
                fusionState === 'wrong' ? 'anim-wobble' : 'anim-fusion'
              }`}
            >
              <div
                className={`fusion-orb-circle ${
                  fusionState === 'wrong' ? 'wrong' : 'ok'
                }`}
              >
                {fusionResult}
              </div>
              {stage === 'free' && (
                <button
                  className="btn-clear-slot"
                  onClick={() => {
                    playPop();
                    resetSlots(false);
                  }}
                >
                  <RotateCcw size={14} /> 비우기
                </button>
              )}
            </div>
          ) : (
            <div className="fusion-empty-guide">
              <div className="formula-row">
                <button
                  type="button"
                  className={`slot-box cho ${slotCho ? 'filled' : ''}`}
                  onClick={() => {
                    if (slotCho) {
                      playPop();
                      setSlotCho(null);
                      slotChoRef.current = null;
                    }
                  }}
                >
                  {slotCho || '자음'}
                </button>
                <span className="plus-sign">+</span>
                <button
                  type="button"
                  className={`slot-box jung ${slotJung ? 'filled' : ''}`}
                  onClick={() => {
                    if (slotJung) {
                      playPop();
                      setSlotJung(null);
                      slotJungRef.current = null;
                    }
                  }}
                >
                  {slotJung || '모음'}
                </button>
              </div>
              {(slotCho || slotJung) && (
                <button
                  className="btn-clear-slot"
                  onClick={() => {
                    playPop();
                    resetSlots(stage === 'step2');
                  }}
                >
                  <RotateCcw size={14} /> 다시 고르기
                </button>
              )}
            </div>
          )}
        </section>

        {/* Right: 10 Basic Vowels */}
        <section className="jamo-tray tray-jung" aria-label="모음">
          <div className="tray-header jung">모음</div>
          <div className="tile-grid-jung">
            {VOWELS.map((item) => (
              <div
                key={item.char}
                role="button"
                tabIndex={0}
                onPointerDown={(e) =>
                  handleTilePointerDown(e, 'jung', item.char, item.soundHint)
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    applyBlockToSlot('jung', item.char, item.soundHint);
                  }
                }}
                className={`jamo-tile jung ${slotJung === item.char ? 'selected' : ''} ${
                  hintChar === item.char ? 'hint-glow' : ''
                }`}
              >
                <span className="jamo-char">{item.char}</span>
                <span className="jamo-hint">{item.soundHint}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Absolute Overlay Heart-Cube Catch Celebration */}
      {toastInfo && (
        <div className="catch-overlay">
          <div className="catch-toast-card cube-burst">
            <div className="burst-sparkles">💖 ✨ 👑 ✨ 💖</div>
            <CharacterAvatar
              character={rewardChar}
              override={customCharacters[rewardChar.id]}
              size={92}
            />
            <div className="catch-toast-copy">
              <div className="catch-badge">{toastInfo.badge}</div>
              <div className="catch-title">{toastInfo.title}</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
