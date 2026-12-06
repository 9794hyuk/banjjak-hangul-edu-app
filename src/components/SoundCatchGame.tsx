import React, { useEffect, useState } from 'react';
import { ArrowLeft, Heart, Home, Sparkles, Volume2 } from 'lucide-react';
import { HANGUL_WORDS } from '../data/hangulCurriculum';
import { ROYAL_PINGS, ROYAL_THEME } from '../data/themes';
import type {
  CatchMode,
  CustomCharacterOverride,
  HangulWord,
  MasteryRecord,
} from '../types/edu';
import {
  playFanfare,
  playGentleRetry,
  playPop,
  playVoiceQueue,
  stopAllSpeech,
} from '../services/audio';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  mode: CatchMode;
  mastery: Record<string, MasteryRecord>;
  caughtIds: string[];
  customCharacters: Record<string, CustomCharacterOverride>;
  onBack: () => void;
  onHome: () => void;
  onMastery: (key: string, isCorrect: boolean) => void;
  onCatch: (itemId: string) => void;
  onStarEarned: (count?: number) => void;
}

function buildRound(
  mode: CatchMode,
  mastery: Record<string, MasteryRecord>
): { target: HangulWord; choices: HangulWord[] } {
  let target: HangulWord;

  if (mode === 'review') {
    const scored = [...HANGUL_WORDS].map((w) => {
      const mSyl = mastery[w.firstSyllable];
      const mWord = mastery[w.word];
      const wrong = (mSyl?.wrong || 0) + (mWord?.wrong || 0);
      const correct = (mSyl?.correct || 0) + (mWord?.correct || 0);
      const score = wrong * 4 - correct + Math.random() * 1.2;
      return { w, score };
    });
    scored.sort((a, b) => b.score - a.score);
    const topPool = scored.slice(0, 12).map((x) => x.w);
    target = topPool[Math.floor(Math.random() * topPool.length)];
  } else {
    target = HANGUL_WORDS[Math.floor(Math.random() * HANGUL_WORDS.length)];
  }

  const distractors = [...HANGUL_WORDS]
    .filter((w) => w.firstSyllable !== target.firstSyllable)
    .sort(() => Math.random() - 0.5)
    .slice(0, 2);

  const choices = [target, ...distractors].sort(() => Math.random() - 0.5);
  return { target, choices };
}

export const SoundCatchGame: React.FC<Props> = ({
  mode,
  mastery,
  caughtIds,
  customCharacters,
  onBack,
  onHome,
  onMastery,
  onCatch,
  onStarEarned,
}) => {
  const [round, setRound] = useState(() => buildRound(mode, mastery));
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [streak, setStreak] = useState(0);
  const [superCatch, setSuperCatch] = useState(false);
  const [rewardCharIdx, setRewardCharIdx] = useState(0);

  const speakPrompt = (currentRound = round, currentMode = mode) => {
    if (currentMode === 'word') {
      void playVoiceQueue([currentRound.target.word]);
    } else {
      void playVoiceQueue([currentRound.target.firstSyllable]);
    }
  };

  useEffect(() => {
    const timer = window.setTimeout(() => speakPrompt(round, mode), 220);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  const handleSelect = (choice: HangulWord) => {
    if (solved) return;
    if (choice.word === round.target.word) {
      setSolved(true);
      setWrongKey(null);
      const nextStreak = streak + 1;
      const isCombo = nextStreak % 3 === 0;
      setStreak(nextStreak);
      setSuperCatch(isCombo);

      playFanfare();
      onMastery(round.target.firstSyllable, true);
      onMastery(round.target.word, true);
      onCatch(`word-${round.target.word}`);

      const lockedIdx = ROYAL_PINGS.findIndex((p) => !caughtIds.includes(p.id));
      const charIdx =
        lockedIdx >= 0 ? lockedIdx : (nextStreak - 1) % ROYAL_PINGS.length;
      setRewardCharIdx(charIdx);
      onCatch(ROYAL_PINGS[charIdx].id);
      onStarEarned(isCombo ? 2 : 1);

      void playVoiceQueue([
        round.target.word,
        isCombo ? 'catch_super' : ROYAL_THEME.praiseAudioKey,
      ]);

      window.setTimeout(() => {
        setSolved(false);
        setSuperCatch(false);
        const next = buildRound(mode, mastery);
        setRound(next);
        speakPrompt(next, mode);
      }, 2050);
    } else {
      setWrongKey(choice.word);
      setStreak(0);
      playGentleRetry();
      onMastery(round.target.firstSyllable, false);
      const spoken = mode === 'word' ? choice.word : choice.firstSyllable;
      void playVoiceQueue([spoken, 'retry']);
      window.setTimeout(() => setWrongKey(null), 700);
    }
  };

  const guideChar = ROYAL_PINGS[streak % ROYAL_PINGS.length];
  const rewardChar = ROYAL_PINGS[rewardCharIdx] ?? ROYAL_PINGS[0];
  const comboHearts = solved && superCatch ? 3 : streak % 3;

  return (
    <div className="play-screen catch-play-screen">
      {/* Minimal Top Bar: Back + Home + 3-Heart Combo Gauge + Streak */}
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

        <div className="combo-heart-bar" aria-label={`콤보 ${comboHearts} / 3`}>
          <span className="combo-label">
            {mode === 'review' ? '💝 복습 콤보' : '💖 캐치 콤보'}
          </span>
          <div className="combo-hearts-row">
            {[1, 2, 3].map((step) => {
              const lit = comboHearts >= step;
              return (
                <Heart
                  key={step}
                  size={20}
                  fill={lit ? '#FF5C9E' : '#F6DCE8'}
                  color={lit ? '#D93B7D' : '#E7B9CF'}
                  className={lit ? 'combo-heart lit' : 'combo-heart'}
                />
              );
            })}
          </div>
        </div>

        <div className="streak-pill">
          <Sparkles size={16} />
          <span>연속 {streak}</span>
        </div>
      </header>

      <div className="catch-body">
        {/* Speaker Hero Prompt */}
        <div className="catch-prompt-row">
          <CharacterAvatar
            character={guideChar}
            override={customCharacters[guideChar.id]}
            size={84}
          />
          <button
            className="heart-speaker-btn"
            onClick={() => speakPrompt(round, mode)}
          >
            <div className="heart-speaker-icon">
              <Volume2 size={30} />
            </div>
            <div className="heart-speaker-copy">
              <strong>소리 다시 듣기</strong>
              <span>
                {mode === 'review'
                  ? '헷갈렸던 글자! 3개 맞히면 슈퍼 캐치!'
                  : '3개 연속 맞히면 슈퍼 티니핑 캐치!'}
              </span>
            </div>
          </button>
        </div>

        {/* 3 Big Jewel Choice Cards */}
        <div className="catch-choice-grid">
          {round.choices.map((choice) => {
            const isCorrect = solved && choice.word === round.target.word;
            const isWrong = wrongKey === choice.word;
            return (
              <button
                key={choice.word}
                className={`catch-choice-card ${isCorrect ? 'correct' : ''} ${
                  isWrong ? 'wobble' : ''
                }`}
                onClick={() => handleSelect(choice)}
              >
                {mode === 'word' ? (
                  <>
                    <span className="choice-emoji">{choice.emoji}</span>
                    <span className="choice-word">{choice.word}</span>
                  </>
                ) : (
                  <>
                    <span className="choice-syllable-big">
                      {choice.firstSyllable}
                    </span>
                    {isCorrect && (
                      <span className="choice-reveal-word">
                        {choice.emoji} {choice.word}
                      </span>
                    )}
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {solved && (
        <div className="catch-overlay">
          <div className="catch-toast-card cube-burst">
            <div className="burst-sparkles">
              {superCatch ? '👑 💖 슈퍼 콤보 캐치! 💖 👑' : '✨ 💖 반짝 캐치! 💖 ✨'}
            </div>
            <CharacterAvatar
              character={rewardChar}
              override={customCharacters[rewardChar.id]}
              size={108}
              variant="standee"
            />
            <div className="catch-toast-copy">
              <div className="catch-badge">
                {superCatch ? '슈퍼 하트 콤보 보너스! (+2⭐)' : ROYAL_THEME.catchPhrase}
              </div>
              <div className="catch-title">
                {round.target.emoji} {round.target.word} 정답! ({customCharacters[rewardChar.id]?.name || rewardChar.name})
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
