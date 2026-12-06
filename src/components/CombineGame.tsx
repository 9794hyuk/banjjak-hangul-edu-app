import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Home,
  Lightbulb,
  RefreshCw,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import {
  BATCHIM_SINGLE_WORDS,
  BATCHIM_TWO_WORDS,
  CONSONANTS,
  CORE_BATCHIM_CHARS,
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
  const pool = useMemo(() => {
    if (stage === 'batchim1') return BATCHIM_SINGLE_WORDS;
    if (stage === 'batchim2') return BATCHIM_TWO_WORDS;
    return HANGUL_WORDS;
  }, [stage]);

  const isTwoSyllable = stage === 'step2' || stage === 'batchim2';

  const [missionIdx, setMissionIdx] = useState(0);
  const [activeSyllableIdx, setActiveSyllableIdx] = useState<0 | 1>(0);
  const [completedSyllables, setCompletedSyllables] = useState<
    [string | null, string | null]
  >([null, null]);
  const [slotCho, setSlotCho] = useState<string | null>(null);
  const [slotJung, setSlotJung] = useState<string | null>(null);
  const [slotJong, setSlotJong] = useState<string | null>(null);
  const [freeBatchimOn, setFreeBatchimOn] = useState(true);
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
  const slotJongRef = useRef<string | null>(null);
  const freeBatchimRef = useRef<boolean>(true);
  const fusionStateRef = useRef<FusionState>('idle');
  const stageRef = useRef<CombineStage>(stage);
  const syllableIdxRef = useRef<0 | 1>(0);
  const missionIdxRef = useRef<number>(0);
  const missionRef = useRef<HangulWord>(pool[0]);
  const poolRef = useRef<HangulWord[]>(pool);
  const caughtIdsRef = useRef<string[]>(caughtIds);
  const wrongStreakRef = useRef<number>(0);

  const currentMission = pool[missionIdx % pool.length];

  const needsBatchim = useMemo(() => {
    if (stage === 'step1' || stage === 'step2') return false;
    if (stage === 'free') return freeBatchimOn;
    const idx = stage === 'batchim2' ? activeSyllableIdx : 0;
    return Boolean(currentMission.syllables[idx]?.jong);
  }, [stage, freeBatchimOn, activeSyllableIdx, currentMission]);

  const needsBatchimRef = useRef<boolean>(needsBatchim);

  useEffect(() => {
    slotChoRef.current = slotCho;
    slotJungRef.current = slotJung;
    slotJongRef.current = slotJong;
    freeBatchimRef.current = freeBatchimOn;
    fusionStateRef.current = fusionState;
    stageRef.current = stage;
    syllableIdxRef.current = activeSyllableIdx;
    missionIdxRef.current = missionIdx;
    missionRef.current = currentMission;
    poolRef.current = pool;
    caughtIdsRef.current = caughtIds;
    wrongStreakRef.current = wrongStreak;
    needsBatchimRef.current = needsBatchim;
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
    setSlotJong(null);
    slotChoRef.current = null;
    slotJungRef.current = null;
    slotJongRef.current = null;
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
    if (st === 'step1' || st === 'batchim1') {
      void playVoiceQueue([m.word]);
    } else if (st === 'step2' || st === 'batchim2') {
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
    if (slotChoRef.current !== part.cho) return part.cho;
    if (slotJungRef.current !== part.jung) return part.jung;
    if (part.jong && slotJongRef.current !== part.jong) return part.jong;
    return part.cho;
  };

  const triggerHint = () => {
    if (stage === 'free') return;
    playSparkle();
    const sylIdx = isTwoSyllable ? activeSyllableIdx : 0;
    const targetChar = computeNextHint(currentMission, sylIdx);
    setHintChar(targetChar);
    void playVoiceQueue(['hint_ping']);
  };

  const triggerAutoFusion = (cho: string, jung: string, jong = '') => {
    const comp = composeHangul(cho, jung, jong);
    if (!comp) return;
    setFusionResult(comp);
    setHintChar(null);

    const st = stageRef.current;
    const m = missionRef.current;
    const curIdx = missionIdxRef.current;
    const curPool = poolRef.current;

    if (st === 'step1' || st === 'batchim1') {
      const target = m.syllables[0].target;
      const isBatchimStage = st === 'batchim1';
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
          badge: isBatchimStage ? '받침 마법 캐치! 🌟' : ROYAL_THEME.catchPhrase,
          title: `${m.emoji} ${m.word} 캐치! (${dispName})`,
          charIdx,
        });
        void playVoiceQueue(
          isBatchimStage
            ? [comp, 'praise_batchim']
            : [comp, m.word, ROYAL_THEME.praiseAudioKey]
        );

        schedule(() => {
          setToastInfo(null);
          const nextIdx = (curIdx + 1) % curPool.length;
          setMissionIdx(nextIdx);
          resetSlots(false);
          speakMission(curPool[nextIdx], st, 0);
        }, 2150);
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

    if (st === 'step2' || st === 'batchim2') {
      const idx = syllableIdxRef.current;
      const target = m.syllables[idx].target;
      const isBatchimStage = st === 'batchim2';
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
          }, 1200);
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
            badge: isBatchimStage ? '4단계 받침 마스터! 👑' : '2단계 보석 캐치! 🌟',
            title: `${m.emoji} ${m.word} 완성! (${dispName})`,
            charIdx,
          });
          void playVoiceQueue([
            comp,
            m.word,
            isBatchimStage ? 'praise_batchim' : 'praise_great',
          ]);

          schedule(() => {
            setToastInfo(null);
            const nextIdx = (curIdx + 1) % curPool.length;
            setMissionIdx(nextIdx);
            resetSlots(false);
            speakMission(curPool[nextIdx], st, 0);
          }, 2300);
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

    // Free exploration mode (2-slot or 3-slot interactive)
    setFusionState('syllable_ok');
    fusionStateRef.current = 'syllable_ok';
    playSparkle();
    onMastery(comp, true);
    const matched = findMatchingWord(comp);
    if (matched && matched.word === comp) {
      onCatch(`word-${matched.word}`);
      void playVoiceQueue([comp]);
    } else if (matched) {
      onCatch(`word-${matched.word}`);
      void playVoiceQueue([comp, matched.word]);
    } else {
      void playVoiceQueue([comp]);
    }
    schedule(() => {
      setFusionState('idle');
      fusionStateRef.current = 'idle';
    }, 450);
  };

  const applyBlockToSlot = (
    type: 'cho' | 'jung',
    char: string,
    hint: string
  ) => {
    if (
      fusionStateRef.current === 'word_done' ||
      fusionStateRef.current === 'syllable_ok' ||
      fusionStateRef.current === 'wrong'
    ) {
      return;
    }
    playSnap();
    if (hintChar === char) {
      setHintChar(null);
    }

    const st = stageRef.current;
    const needBat = needsBatchimRef.current;

    if (type === 'jung') {
      setSlotJung(char);
      slotJungRef.current = char;
      const curCho = slotChoRef.current;

      if (!curCho) {
        void playVoiceQueue([hint]);
        return;
      }

      if (!needBat) {
        triggerAutoFusion(curCho, char, '');
        return;
      }

      // Batchim needed
      if (st === 'free') {
        const curJong = slotJongRef.current || '';
        const comp = composeHangul(curCho, char, curJong);
        setFusionResult(comp);
        void playVoiceQueue([comp]);
        return;
      }

      if (slotJongRef.current) {
        triggerAutoFusion(curCho, char, slotJongRef.current);
      } else {
        const openSyl = composeHangul(curCho, char, '');
        setFusionResult(null);
        void playVoiceQueue([openSyl, 'batchim_next']);
      }
      return;
    }

    // type === 'cho'
    const curCho = slotChoRef.current;
    const curJung = slotJungRef.current;

    // Case A: First consonant not chosen yet
    if (!curCho) {
      setSlotCho(char);
      slotChoRef.current = char;

      if (!curJung) {
        void playVoiceQueue([hint]);
        return;
      }

      if (!needBat) {
        triggerAutoFusion(char, curJung, '');
        return;
      }

      if (st === 'free') {
        const comp = composeHangul(char, curJung, slotJongRef.current || '');
        setFusionResult(comp);
        void playVoiceQueue([comp]);
      } else {
        const openSyl = composeHangul(char, curJung, '');
        void playVoiceQueue([openSyl, 'batchim_next']);
      }
      return;
    }

    // Case B: Consonant & vowel both filled and batchim is active -> fill slotJong!
    if (curCho && curJung && needBat) {
      setSlotJong(char);
      slotJongRef.current = char;

      if (st === 'free') {
        triggerAutoFusion(curCho, curJung, char);
      } else {
        triggerAutoFusion(curCho, curJung, char);
      }
      return;
    }

    // Case C: Consonant was chosen without vowel yet -> replace slotCho
    setSlotCho(char);
    slotChoRef.current = char;
    void playVoiceQueue([hint]);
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
      fusionStateRef.current === 'syllable_ok' ||
      fusionStateRef.current === 'wrong'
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
    const nextIdx = (missionIdx + 1) % pool.length;
    setMissionIdx(nextIdx);
    resetSlots(false);
    speakMission(pool[nextIdx], stage, 0);
  };

  const awaitingBatchim =
    needsBatchim &&
    Boolean(slotCho && slotJung) &&
    fusionState !== 'word_done' &&
    fusionState !== 'wrong';

  const openPreview =
    slotCho && slotJung ? composeHangul(slotCho, slotJung, '') : '';

  const coreBatchimSet = new Set<string>(CORE_BATCHIM_CHARS);

  // Dynamic companion reaction inside the Heart-Jewel Cube
  let cubeSpeech = '자음·모음을 쏙 넣어봐!';
  if (fusionState === 'word_done') {
    cubeSpeech = `와아! ${currentMission.word} 캐치 성공! 💖`;
  } else if (fusionState === 'syllable_ok' && isTwoSyllable) {
    cubeSpeech = '좋아! 이제 2번째 글자!';
  } else if (fusionState === 'wrong') {
    cubeSpeech = '어라? 다시 한 번 해볼까?';
  } else if (hintChar) {
    const isJongHint =
      stage !== 'free' &&
      slotCho &&
      slotJung &&
      currentMission.syllables[isTwoSyllable ? activeSyllableIdx : 0]?.jong ===
        hintChar;
    cubeSpeech = isJongHint
      ? `반짝이는 받침 '${hintChar}'을 눌러봐!`
      : `반짝이는 '${hintChar}'를 눌러봐!`;
  } else if (stage === 'free' && fusionResult) {
    cubeSpeech = freeMatchedWord
      ? `${freeMatchedWord.emoji} ${freeMatchedWord.word}! ${freeBatchimOn ? '받침도 바꿔봐!' : ''}`
      : freeBatchimOn && !slotJong
        ? `'${fusionResult}'에 받침을 더해볼까?`
        : `'${fusionResult}' 반짝 완성! ✨`;
  } else if (awaitingBatchim) {
    cubeSpeech = `'${openPreview}' 완성! 이제 아래 받침 쏙!`;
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

        {(stage === 'step1' || stage === 'batchim1') && (
          <button
            className="mission-pill-btn"
            onClick={() => speakMission(currentMission, stage, 0)}
          >
            <span className="mission-pill-emoji">{currentMission.emoji}</span>
            <span className="mission-pill-text">
              {stage === 'batchim1' ? (
                <>
                  <strong className="mission-target-chip">
                    {currentMission.word}
                  </strong>{' '}
                  받침 합체!
                </>
              ) : (
                <>
                  {currentMission.word}의{' '}
                  <strong className="mission-target-chip">
                    {currentMission.syllables[0].target}
                  </strong>{' '}
                  합체!
                </>
              )}
            </span>
            <span className="mission-pill-audio">
              <Volume2 size={18} />
            </span>
          </button>
        )}

        {isTwoSyllable && (
          <button
            className="mission-pill-btn"
            onClick={() =>
              speakMission(currentMission, stage, activeSyllableIdx)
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
            <span className="mission-pill-text">자유 마법 큐브</span>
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
        {/* Left: 14 Consonants (highlights Batchim mode when awaiting final consonant!) */}
        <section className="jamo-tray tray-cho" aria-label="자음">
          <div
            className={`tray-header ${awaitingBatchim ? 'batchim' : 'cho'}`}
          >
            {awaitingBatchim ? '받침 고르기 👇' : '자음'}
          </div>
          <div className="tile-grid-cho">
            {CONSONANTS.map((item) => {
              const isCoreBatchim = coreBatchimSet.has(item.char);
              const isSelected = awaitingBatchim
                ? slotJong === item.char
                : slotCho === item.char;
              return (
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
                  className={`jamo-tile cho ${isSelected ? 'selected' : ''} ${
                    awaitingBatchim && isCoreBatchim ? 'batchim-ready' : ''
                  } ${hintChar === item.char ? 'hint-glow' : ''}`}
                >
                  <span className="jamo-char">{item.char}</span>
                  <span className="jamo-hint">{item.soundHint}</span>
                </div>
              );
            })}
          </div>
        </section>

        {/* Center: Royal Heart-Jewel Catch Cube (2-Slot or 3-Slot Batchim) */}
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

          {stage === 'free' && (
            <button
              type="button"
              className={`free-batchim-toggle ${freeBatchimOn ? 'on' : 'off'}`}
              onClick={() => {
                playPop();
                const next = !freeBatchimOn;
                setFreeBatchimOn(next);
                resetSlots(false);
              }}
            >
              <span>받침 모드</span>
              <strong>{freeBatchimOn ? 'ON 💖' : 'OFF'}</strong>
            </button>
          )}

          {isTwoSyllable && (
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
                {isTwoSyllable ? currentMission.word : fusionResult}
              </div>
              <div className="fusion-status ok">
                🎉 {currentMission.word} 완성!
              </div>
            </div>
          ) : stage === 'free' && fusionResult ? (
            <div className="fusion-result-wrap anim-fusion">
              <button
                type="button"
                className="fusion-orb-circle ok clickable"
                onClick={() => {
                  playSparkle();
                  void playVoiceQueue([fusionResult]);
                }}
                title="다시 듣기"
              >
                {fusionResult}
              </button>
              {freeBatchimOn && (
                <div className="free-jong-hint">
                  {slotJong
                    ? `받침 '${slotJong}' 합체! 다른 자음으로 바꿔봐!`
                    : '왼쪽 자음을 누르면 받침이 쏙!'}
                </div>
              )}
              <button
                type="button"
                className="btn-clear-slot"
                onClick={() => {
                  playPop();
                  resetSlots(false);
                }}
              >
                <RotateCcw size={14} /> 비우기
              </button>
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
            </div>
          ) : (
            <div className="fusion-empty-guide">
              <div
                className={`batchim-formula-stack ${
                  needsBatchim ? 'has-batchim' : ''
                }`}
              >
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
                  {openPreview && needsBatchim && (
                    <>
                      <span className="plus-sign">=</span>
                      <div className="batchim-open-preview">{openPreview}</div>
                    </>
                  )}
                </div>

                {needsBatchim && (
                  <div className="batchim-slot-row">
                    <span className="plus-sign">+</span>
                    <button
                      type="button"
                      className={`slot-box jong ${
                        slotJong ? 'filled' : awaitingBatchim ? 'waiting-glow' : ''
                      }`}
                      onClick={() => {
                        if (slotJong) {
                          playPop();
                          setSlotJong(null);
                          slotJongRef.current = null;
                        }
                      }}
                    >
                      {slotJong || '받침'}
                    </button>
                  </div>
                )}
              </div>

              {(slotCho || slotJung || slotJong) && (
                <button
                  type="button"
                  className="btn-clear-slot"
                  onClick={() => {
                    playPop();
                    resetSlots(isTwoSyllable);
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
              size={108}
              variant="standee"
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
