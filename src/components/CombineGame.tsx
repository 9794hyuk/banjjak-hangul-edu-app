import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Volume2, RotateCcw, RefreshCw } from 'lucide-react';
import {
  CONSONANTS,
  HANGUL_WORDS,
  VOWELS,
  WORD_CATEGORIES,
  composeHangul,
  findMatchingWord,
} from '../data/hangulCurriculum';
import type {
  CustomCharacterOverride,
  HangulWord,
  ThemeConfig,
  WordCategory,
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
  theme: ThemeConfig;
  customCharacters: Record<string, CustomCharacterOverride>;
  onMastery: (key: string, isCorrect: boolean) => void;
  onCatch: (itemId: string) => void;
  onStarEarned: (count?: number) => void;
}

type CombineStage = 'step1' | 'step2' | 'free';
type FusionState = 'idle' | 'syllable_ok' | 'word_done' | 'wrong';

export const CombineGame: React.FC<Props> = ({
  theme,
  customCharacters,
  onMastery,
  onCatch,
  onStarEarned,
}) => {
  const [combineStage, setCombineStage] = useState<CombineStage>('step1');
  const [wordCategory, setWordCategory] = useState<'전체' | WordCategory>('전체');
  const [missionIdx, setMissionIdx] = useState(0);
  const [activeSyllableIdx, setActiveSyllableIdx] = useState<0 | 1>(0);
  const [completedSyllables, setCompletedSyllables] = useState<[string | null, string | null]>([
    null,
    null,
  ]);
  const [slotCho, setSlotCho] = useState<string | null>(null);
  const [slotJung, setSlotJung] = useState<string | null>(null);
  const [fusionResult, setFusionResult] = useState<string | null>(null);
  const [fusionState, setFusionState] = useState<FusionState>('idle');
  const [dropActive, setDropActive] = useState(false);
  const [toastInfo, setToastInfo] = useState<{
    badge: string;
    title: string;
    charIdx: number;
  } | null>(null);

  const dropzoneRef = useRef<HTMLDivElement | null>(null);
  const timersRef = useRef<number[]>([]);

  // Refs to ensure pointerup closures always read fresh values
  const slotChoRef = useRef<string | null>(null);
  const slotJungRef = useRef<string | null>(null);
  const fusionStateRef = useRef<FusionState>('idle');
  const stageRef = useRef<CombineStage>('step1');
  const syllableIdxRef = useRef<0 | 1>(0);
  const missionRef = useRef<HangulWord>(HANGUL_WORDS[0]);
  const poolLenRef = useRef<number>(HANGUL_WORDS.length);

  slotChoRef.current = slotCho;
  slotJungRef.current = slotJung;
  fusionStateRef.current = fusionState;
  stageRef.current = combineStage;
  syllableIdxRef.current = activeSyllableIdx;

  const pool = useMemo(() => {
    if (wordCategory === '전체') return HANGUL_WORDS;
    const filtered = HANGUL_WORDS.filter((w) => w.category === wordCategory);
    return filtered.length ? filtered : HANGUL_WORDS;
  }, [wordCategory]);

  const currentMission = pool[missionIdx % pool.length];
  missionRef.current = currentMission;
  poolLenRef.current = pool.length;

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
    if (!keepCompleted) {
      setActiveSyllableIdx(0);
      syllableIdxRef.current = 0;
      setCompletedSyllables([null, null]);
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
    if (combineStage !== 'free') {
      const id = window.setTimeout(() => {
        speakMission(currentMission, combineStage, 0);
      }, 240);
      return () => window.clearTimeout(id);
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [combineStage, wordCategory]);

  const triggerAutoFusion = (cho: string, jung: string) => {
    const comp = composeHangul(cho, jung);
    if (!comp) return;
    setFusionResult(comp);

    const st = stageRef.current;
    const m = missionRef.current;

    if (st === 'step1') {
      const target = m.syllables[0].target;
      if (comp === target) {
        setFusionState('word_done');
        fusionStateRef.current = 'word_done';
        playFanfare();
        onMastery(comp, true);
        onCatch(`word-${m.word}`);
        const charIdx = missionIdx % theme.characters.length;
        onCatch(theme.characters[charIdx].id);
        onStarEarned(1);

        const dispName =
          customCharacters[theme.characters[charIdx].id]?.name ||
          theme.characters[charIdx].name;
        setToastInfo({
          badge: theme.catchPhrase,
          title: `${m.emoji} ${m.word}의 '${comp}' 성공! (${dispName} 도감)`,
          charIdx,
        });
        void playVoiceQueue([comp, m.word, theme.praiseAudioKey]);

        schedule(() => {
          setToastInfo(null);
          const nextIdx = (missionIdx + 1) % poolLenRef.current;
          setMissionIdx(nextIdx);
          resetSlots(false);
          const nextWord = pool[nextIdx % pool.length];
          speakMission(nextWord, 'step1', 0);
        }, 2200);
      } else {
        setFusionState('wrong');
        fusionStateRef.current = 'wrong';
        playGentleRetry();
        onMastery(target, false);
        void playVoiceQueue([comp, 'retry']);
        schedule(() => {
          resetSlots(true);
        }, 1300);
      }
      return;
    }

    if (st === 'step2') {
      const idx = syllableIdxRef.current;
      const target = m.syllables[idx].target;
      if (comp === target) {
        onMastery(comp, true);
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
          }, 1200);
        } else {
          setFusionState('word_done');
          fusionStateRef.current = 'word_done';
          playFanfare();
          onMastery(m.word, true);
          onCatch(`word-${m.word}`);
          const charIdx = missionIdx % theme.characters.length;
          onCatch(theme.characters[charIdx].id);
          onStarEarned(2);

          const dispName =
            customCharacters[theme.characters[charIdx].id]?.name ||
            theme.characters[charIdx].name;
          setToastInfo({
            badge: '2단계 단어 완성! 🌟',
            title: `${m.emoji} ${m.word} 완성! (${dispName} 도감)`,
            charIdx,
          });
          void playVoiceQueue([comp, m.word, 'praise_great']);

          schedule(() => {
            setToastInfo(null);
            const nextIdx = (missionIdx + 1) % poolLenRef.current;
            setMissionIdx(nextIdx);
            resetSlots(false);
            const nextWord = pool[nextIdx % pool.length];
            speakMission(nextWord, 'step2', 0);
          }, 2350);
        }
      } else {
        setFusionState('wrong');
        fusionStateRef.current = 'wrong';
        playGentleRetry();
        onMastery(target, false);
        void playVoiceQueue([comp, 'retry']);
        schedule(() => {
          resetSlots(true);
        }, 1300);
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

  const applyBlockToSlot = (type: 'cho' | 'jung', char: string, hint: string) => {
    if (
      fusionStateRef.current === 'word_done' ||
      fusionStateRef.current === 'syllable_ok'
    ) {
      return;
    }
    playSnap();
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
    combineStage === 'free' && fusionResult ? findMatchingWord(fusionResult) : undefined;
  const rewardChar =
    toastInfo !== null ? theme.characters[toastInfo.charIdx] : theme.characters[0];

  return (
    <div className="game-stage">
      {/* Stage selector + Skip */}
      <div className="sub-toolbar">
        <div className="pill-tabs" role="tablist" aria-label="합체 단계">
          <button
            className={`pill-tab ${combineStage === 'step1' ? 'active' : ''}`}
            onClick={() => {
              playPop();
              clearTimers();
              setToastInfo(null);
              setCombineStage('step1');
              resetSlots(false);
            }}
          >
            1단계 · 한 글자 합체
          </button>
          <button
            className={`pill-tab ${combineStage === 'step2' ? 'active' : ''}`}
            onClick={() => {
              playPop();
              clearTimers();
              setToastInfo(null);
              setCombineStage('step2');
              resetSlots(false);
            }}
          >
            2단계 · 두 글자 단어 합체 ⭐
          </button>
          <button
            className={`pill-tab ${combineStage === 'free' ? 'active' : ''}`}
            onClick={() => {
              playPop();
              clearTimers();
              setToastInfo(null);
              setCombineStage('free');
              resetSlots(false);
            }}
          >
            🧪 자유 실험실
          </button>
        </div>

        <div className="toolbar-right-group">
          {combineStage !== 'free' && (
            <button
              className="btn-skip-word"
              onClick={() => {
                playPop();
                clearTimers();
                setToastInfo(null);
                const nextIdx = (missionIdx + 1) % pool.length;
                setMissionIdx(nextIdx);
                resetSlots(false);
                speakMission(pool[nextIdx % pool.length], combineStage, 0);
              }}
            >
              <RefreshCw size={15} /> 다른 단어 ({pool.length}개)
            </button>
          )}
          <button
            className="btn-icon-soft"
            onClick={() => {
              playPop();
              clearTimers();
              resetSlots(combineStage === 'step2');
            }}
            title="비우기"
            aria-label="슬롯 비우기"
          >
            <RotateCcw size={18} />
          </button>
        </div>
      </div>

      {/* Category Filter Strip (102 Words!) */}
      {combineStage !== 'free' && (
        <div className="category-strip" role="group" aria-label="단어 주제 필터">
          {WORD_CATEGORIES.map((cat) => {
            const count =
              cat === '전체'
                ? HANGUL_WORDS.length
                : HANGUL_WORDS.filter((w) => w.category === cat).length;
            const active = wordCategory === cat;
            return (
              <button
                key={cat}
                className={`cat-pill ${active ? 'active' : ''}`}
                onClick={() => {
                  playPop();
                  clearTimers();
                  setToastInfo(null);
                  setWordCategory(cat);
                  setMissionIdx(0);
                  resetSlots(false);
                }}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      )}

      {/* Mission Prompt Banner */}
      {combineStage === 'step1' && (
        <button
          className="mission-banner"
          onClick={() => speakMission(currentMission, 'step1', 0)}
        >
          <div className="mission-left">
            <span className="mission-emoji">{currentMission.emoji}</span>
            <div className="mission-text-col">
              <span className="mission-sub">
                1단계 · {currentMission.category} ({(missionIdx % pool.length) + 1}/{pool.length})
              </span>
              <span className="mission-main">
                {currentMission.word}의{' '}
                <strong className="mission-target-pill">
                  {currentMission.syllables[0].target}
                </strong>{' '}
                글자를 합체해줘!
              </span>
            </div>
          </div>
          <span className="mission-speak-pill">
            <Volume2 size={16} /> 듣기
          </span>
        </button>
      )}

      {combineStage === 'step2' && (
        <button
          className="mission-banner"
          onClick={() => speakMission(currentMission, 'step2', activeSyllableIdx)}
        >
          <div className="mission-left">
            <span className="mission-emoji">{currentMission.emoji}</span>
            <div className="mission-text-col">
              <span className="mission-sub">
                2단계 단어 완성 · {currentMission.category} ({(missionIdx % pool.length) + 1}/
                {pool.length})
              </span>
              <span className="mission-main">
                {currentMission.word} 만들기:{' '}
                <strong
                  className={`mission-syl-badge ${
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
                  className={`mission-syl-badge ${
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
            </div>
          </div>
          <span className="mission-speak-pill">
            <Volume2 size={16} /> 듣기
          </span>
        </button>
      )}

      {combineStage === 'free' && (
        <div className="free-mode-banner">
          🧪 자유 실험실: 자음 14개 · 모음 10개를 가운데 마법 큐브로 끌어다 놓거나 톡 눌러보세요!
        </div>
      )}

      {/* Main 3-Column Magnetic Fusion Board */}
      <div className="combine-grid">
        {/* Left: All 14 Basic Consonants */}
        <div className="block-tray tray-cho">
          <div className="tray-label cho">자음 14개 (드래그 / 톡!)</div>
          <div className="tile-grid-14">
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
                className={`jamo-tile cho compact ${slotCho === item.char ? 'selected' : ''}`}
              >
                <span className="jamo-char">{item.char}</span>
                <span className="jamo-hint">{item.soundHint}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Center: Empty Magnetic Fusion Dropzone */}
        <div
          ref={dropzoneRef}
          className={`fusion-dropzone ${dropActive ? 'drop-active' : ''}`}
        >
          {combineStage === 'step2' && (
            <div className="word-progress-slots">
              {([0, 1] as const).map((idx) => {
                const doneChar = completedSyllables[idx];
                const isCur = activeSyllableIdx === idx && !doneChar;
                return (
                  <div
                    key={idx}
                    className={`progress-syl-box ${doneChar ? 'done' : isCur ? 'current' : 'waiting'}`}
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
                {combineStage === 'step2' ? currentMission.word : fusionResult}
              </div>
              <div className="fusion-status ok">🎉 {currentMission.word} 완성!</div>
            </div>
          ) : fusionResult ? (
            <div
              className={`fusion-result-wrap ${
                fusionState === 'wrong' ? 'anim-wobble' : 'anim-fusion'
              }`}
            >
              <div className={`fusion-orb-circle ${fusionState === 'wrong' ? 'wrong' : 'ok'}`}>
                {fusionResult}
              </div>
              <div className={`fusion-status ${fusionState === 'wrong' ? 'wrong' : 'ok'}`}>
                {fusionState === 'wrong'
                  ? '어라? 다시 합체해볼까!'
                  : combineStage === 'step2'
                    ? '좋아! 이제 2번째 글자!'
                    : freeMatchedWord
                      ? `${freeMatchedWord.emoji} ${freeMatchedWord.word}!`
                      : '✨ 합체 성공!'}
              </div>
              {combineStage === 'free' && (
                <button
                  className="btn-clear-free"
                  onClick={() => {
                    playPop();
                    resetSlots(false);
                  }}
                >
                  🔄 비우고 다시 합체
                </button>
              )}
            </div>
          ) : (
            <div className="fusion-empty-guide">
              <div className="fusion-guide-label">
                {combineStage === 'step2'
                  ? `${activeSyllableIdx + 1}번째 글자 '${currentMission.syllables[activeSyllableIdx].target}' 합체하기 👇`
                  : '여기에 끌어다 놓아요! 👇'}
              </div>
              <div className="formula-row">
                <div className={`slot-box cho ${slotCho ? 'filled' : ''}`}>
                  {slotCho || '자음'}
                </div>
                <span className="plus-sign">+</span>
                <div className={`slot-box jung ${slotJung ? 'filled' : ''}`}>
                  {slotJung || '모음'}
                </div>
              </div>
              <div className="fusion-guide-sub">둘 다 넣으면 마법처럼 쾅! 합쳐져요</div>
            </div>
          )}
        </div>

        {/* Right: All 10 Basic Vowels */}
        <div className="block-tray tray-jung">
          <div className="tray-label jung">모음 10개 (드래그 / 톡!)</div>
          <div className="tile-grid-10">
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
                className={`jamo-tile jung compact ${slotJung === item.char ? 'selected' : ''}`}
              >
                <span className="jamo-char">{item.char}</span>
                <span className="jamo-hint">{item.soundHint}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Catch Celebration Toast */}
      {toastInfo && (
        <div className="catch-toast">
          <CharacterAvatar
            character={rewardChar}
            override={customCharacters[rewardChar.id]}
            size={80}
          />
          <div>
            <div className="catch-badge">{toastInfo.badge}</div>
            <div className="catch-title">{toastInfo.title}</div>
          </div>
        </div>
      )}
    </div>
  );
};
