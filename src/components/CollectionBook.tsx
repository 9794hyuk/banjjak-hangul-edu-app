import React from 'react';
import { Volume2, Lock } from 'lucide-react';
import { HANGUL_WORDS } from '../data/hangulCurriculum';
import { THEME_LIST } from '../data/themes';
import type { CustomCharacterOverride } from '../types/edu';
import { playSparkle, playVoiceQueue, speakKo } from '../services/audio';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  caughtIds: string[];
  customCharacters: Record<string, CustomCharacterOverride>;
}

export const CollectionBook: React.FC<Props> = ({ caughtIds, customCharacters }) => {
  const allCharacters = THEME_LIST.flatMap((t) => t.characters);
  const caughtWords = HANGUL_WORDS.filter((w) => caughtIds.includes(`word-${w.word}`));

  return (
    <div className="game-stage collection-stage">
      <div className="collection-section">
        <h2 className="section-title">
          ✨ 내가 캐치한 친구들 ({allCharacters.filter((c) => caughtIds.includes(c.id)).length} / {allCharacters.length})
        </h2>
        <div className="char-collection-grid">
          {allCharacters.map((char) => {
            const isCaught = caughtIds.includes(char.id);
            const displayName = customCharacters[char.id]?.name || char.name;
            return (
              <button
                key={char.id}
                className={`collect-card ${isCaught ? 'caught' : 'locked'}`}
                onClick={() => {
                  if (isCaught) {
                    playSparkle();
                    speakKo(`${displayName}! ${char.tagline}`);
                  }
                }}
              >
                {isCaught ? (
                  <>
                    <CharacterAvatar
                      character={char}
                      override={customCharacters[char.id]}
                      size={84}
                    />
                    <div className="collect-name">{displayName}</div>
                    <div className="collect-sound-hint">
                      <Volume2 size={14} /> 톡 눌러 듣기
                    </div>
                  </>
                ) : (
                  <>
                    <div className="locked-silhouette">
                      <Lock size={28} />
                    </div>
                    <div className="collect-name muted">???</div>
                    <div className="collect-sound-hint muted">놀이로 캐치해요!</div>
                  </>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="collection-section">
        <h2 className="section-title">
          🏷️ 모은 한글 낱말 카드 ({caughtWords.length} / {HANGUL_WORDS.length})
        </h2>
        {caughtWords.length === 0 ? (
          <div className="empty-collection-hint">
            마법 글자 합체나 소리 찾기 놀이를 하면 102개 낱말 카드가 차곡차곡 모여요!
          </div>
        ) : (
          <div className="word-collection-grid">
            {caughtWords.map((w) => (
              <button
                key={w.word}
                className="word-badge-card"
                onClick={() => {
                  playSparkle();
                  void playVoiceQueue([w.word]);
                }}
              >
                <span className="word-badge-emoji">{w.emoji}</span>
                <span className="word-badge-text">{w.word}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
