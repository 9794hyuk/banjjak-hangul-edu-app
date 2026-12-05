import React, { useEffect, useState } from 'react';
import { Volume2, Sparkles } from 'lucide-react';
import { HANGUL_WORDS } from '../data/hangulCurriculum';
import type { CustomCharacterOverride, HangulWord, ThemeConfig } from '../types/edu';
import {
  playFanfare,
  playGentleRetry,
  playPop,
  playVoiceQueue,
  stopAllSpeech,
} from '../services/audio';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  theme: ThemeConfig;
  customCharacters: Record<string, CustomCharacterOverride>;
  onMastery: (key: string, isCorrect: boolean) => void;
  onCatch: (itemId: string) => void;
  onStarEarned: () => void;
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
  theme,
  customCharacters,
  onMastery,
  onCatch,
  onStarEarned,
}) => {
  const [round, setRound] = useState(() => buildRound());
  const [mode, setMode] = useState<'word' | 'syllable'>('word');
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
    const timer = setTimeout(() => speakPrompt(round, mode), 260);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round, mode]);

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
      setStreak((s) => s + 1);
      playFanfare();
      onMastery(round.target.firstSyllable, true);
      onMastery(round.target.word, true);
      onCatch(`word-${round.target.word}`);
      const charIdx = streak % theme.characters.length;
      onCatch(theme.characters[charIdx].id);
      onStarEarned();
      void playVoiceQueue([round.target.word, theme.praiseAudioKey]);

      setTimeout(() => {
        setSolved(false);
        setRound(buildRound());
      }, 1900);
    } else {
      setWrongKey(choice.word);
      playGentleRetry();
      onMastery(round.target.firstSyllable, false);
      void playVoiceQueue([choice.word, 'retry']);
      setTimeout(() => setWrongKey(null), 700);
    }
  };

  const rewardChar = theme.characters[streak % theme.characters.length];

  return (
    <div className="game-stage catch-stage">
      <div className="sub-toolbar">
        <div className="pill-tabs">
          <button
            className={`pill-tab ${mode === 'word' ? 'active' : ''}`}
            onClick={() => {
              playPop();
              setMode('word');
            }}
          >
            그림 + 낱말 찾기
          </button>
          <button
            className={`pill-tab ${mode === 'syllable' ? 'active' : ''}`}
            onClick={() => {
              playPop();
              setMode('syllable');
            }}
          >
            글자만 보고 찾기 (고수!)
          </button>
        </div>
        <div className="streak-badge">
          <Sparkles size={18} /> 연속 {streak}개
        </div>
      </div>

      {/* Audio Prompt Banner */}
      <button className="prompt-speaker-btn" onClick={() => speakPrompt()}>
        <div className="speaker-circle">
          <Volume2 size={34} />
        </div>
        <div className="prompt-text-col">
          <span className="prompt-main">소리 다시 듣기</span>
          <span className="prompt-sub">잘 듣고 맞는 카드를 톡 눌러요!</span>
        </div>
      </button>

      {/* 3 Big Tactile Choices */}
      <div className="choice-grid">
        {round.choices.map((choice) => {
          const isCorrect = solved && choice.word === round.target.word;
          const isWrong = wrongKey === choice.word;
          return (
            <button
              key={choice.word}
              className={`choice-card ${isCorrect ? 'correct' : ''} ${isWrong ? 'wobble' : ''}`}
              onClick={() => handleSelect(choice)}
            >
              {mode === 'word' ? (
                <>
                  <span className="choice-emoji">{choice.emoji}</span>
                  <span className="choice-word">{choice.word}</span>
                </>
              ) : (
                <>
                  <span className="choice-syllable-big">{choice.firstSyllable}</span>
                  <span className="choice-mini-hint">{choice.word}</span>
                </>
              )}
            </button>
          );
        })}
      </div>

      {solved && (
        <div className="catch-toast">
          <CharacterAvatar
            character={rewardChar}
            override={customCharacters[rewardChar.id]}
            size={80}
          />
          <div>
            <div className="catch-badge">{theme.catchPhrase}</div>
            <div className="catch-title">
              {round.target.emoji} {round.target.word} 정답!
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
