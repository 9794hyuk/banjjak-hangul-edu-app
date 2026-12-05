import React, { useEffect, useState } from 'react';
import { ArrowLeft, Home, Sparkles, Volume2 } from 'lucide-react';
import { HANGUL_WORDS } from '../data/hangulCurriculum';
import { ROYAL_PINGS, ROYAL_THEME } from '../data/themes';
import type {
  CatchMode,
  CustomCharacterOverride,
  HangulWord,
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
  customCharacters: Record<string, CustomCharacterOverride>;
  onBack: () => void;
  onHome: () => void;
  onMastery: (key: string, isCorrect: boolean) => void;
  onCatch: (itemId: string) => void;
  onStarEarned: (count?: number) => void;
}

function buildRound(): { target: HangulWord; choices: HangulWord[] } {
  const pool = [...HANGUL_WORDS].sort(() => Math.random() - 0.5);
  const target = pool[0];
  const distractors = pool
    .slice(1)
    .filter((w) => w.firstSyllable !== target.firstSyllable)
    .slice(0, 2);
  const choices = [target, ...distractors].sort(() => Math.random() - 0.5);
  return { target, choices };
}

export const SoundCatchGame: React.FC<Props> = ({
  mode,
  customCharacters,
  onBack,
  onHome,
  onMastery,
  onCatch,
  onStarEarned,
}) => {
  const [round, setRound] = useState(() => buildRound());
  const [wrongKey, setWrongKey] = useState<string | null>(null);
  const [solved, setSolved] = useState(false);
  const [streak, setStreak] = useState(0);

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
      setStreak(nextStreak);
      playFanfare();
      onMastery(round.target.firstSyllable, true);
      onMastery(round.target.word, true);
      onCatch(`word-${round.target.word}`);
      const charIdx = streak % ROYAL_PINGS.length;
      onCatch(ROYAL_PINGS[charIdx].id);
      onStarEarned(1);
      void playVoiceQueue([round.target.word, ROYAL_THEME.praiseAudioKey]);

      window.setTimeout(() => {
        setSolved(false);
        const next = buildRound();
        setRound(next);
        speakPrompt(next, mode);
      }, 1900);
    } else {
      setWrongKey(choice.word);
      playGentleRetry();
      onMastery(round.target.firstSyllable, false);
      const spoken =
        mode === 'word' ? choice.word : choice.firstSyllable;
      void playVoiceQueue([spoken, 'retry']);
      window.setTimeout(() => setWrongKey(null), 700);
    }
  };

  const guideChar = ROYAL_PINGS[streak % ROYAL_PINGS.length];
  const rewardChar = ROYAL_PINGS[Math.max(0, streak - 1) % ROYAL_PINGS.length];

  return (
    <div className="play-screen catch-play-screen">
      {/* Minimal Top Bar: Back + Home + Streak */}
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

        <div className="play-mode-title">
          {mode === 'word' ? '🎨 그림 보고 찾기' : '🔤 글자만 보고 찾기'}
        </div>

        <div className="streak-pill">
          <Sparkles size={16} />
          <span>연속 {streak}개</span>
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
              <span>잘 듣고 맞는 카드를 톡 눌러요!</span>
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
          <div className="catch-toast-card">
            <CharacterAvatar
              character={rewardChar}
              override={customCharacters[rewardChar.id]}
              size={84}
            />
            <div className="catch-toast-copy">
              <div className="catch-badge">{ROYAL_THEME.catchPhrase}</div>
              <div className="catch-title">
                {round.target.emoji} {round.target.word} 정답!
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
