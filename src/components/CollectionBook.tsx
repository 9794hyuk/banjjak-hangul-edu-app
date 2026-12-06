import React, { useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Crown,
  Home,
  Lock,
  Volume2,
} from 'lucide-react';
import { ALL_COLLECTIBLE_WORDS } from '../data/hangulCurriculum';
import { ROYAL_PINGS } from '../data/themes';
import type { CustomCharacterOverride } from '../types/edu';
import {
  playPop,
  playSparkle,
  playVoiceQueue,
  speakKo,
  stopAllSpeech,
} from '../services/audio';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  caughtIds: string[];
  activePartnerId: string;
  customCharacters: Record<string, CustomCharacterOverride>;
  onSelectPartner: (id: string) => void;
  onBack: () => void;
  onHome: () => void;
}

export const CollectionBook: React.FC<Props> = ({
  caughtIds,
  activePartnerId,
  customCharacters,
  onSelectPartner,
  onBack,
  onHome,
}) => {
  const [view, setView] = useState<'pings' | 'words'>('pings');
  const [wordPage, setWordPage] = useState(0);

  const caughtWords = ALL_COLLECTIBLE_WORDS.filter((w) =>
    caughtIds.includes(`word-${w.word}`)
  );
  const caughtPingCount = ROYAL_PINGS.filter((c) =>
    caughtIds.includes(c.id)
  ).length;

  const perPage = 15; // 5x3 grid, zero scroll
  const totalWordPages = Math.max(1, Math.ceil(caughtWords.length / perPage));
  const safeWordPage = Math.min(wordPage, totalWordPages - 1);
  const visibleWords = caughtWords.slice(
    safeWordPage * perPage,
    safeWordPage * perPage + perPage
  );

  return (
    <div className="play-screen collection-play-screen">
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

        <div className="collection-toggle-bar" role="tablist">
          <button
            className={`collection-toggle-pill ${view === 'pings' ? 'active' : ''}`}
            onClick={() => {
              playPop();
              setView('pings');
            }}
          >
            💖 로열핑 ({caughtPingCount}/{ROYAL_PINGS.length})
          </button>
          <button
            className={`collection-toggle-pill ${view === 'words' ? 'active' : ''}`}
            onClick={() => {
              playPop();
              setView('words');
            }}
          >
            🏷️ 낱말 ({caughtWords.length}/{ALL_COLLECTIBLE_WORDS.length})
          </button>
        </div>

        <div className="play-right-group" />
      </header>

      {view === 'pings' ? (
        <div className="pings-collection-grid four-by-two">
          {ROYAL_PINGS.map((char) => {
            const isCaught = caughtIds.includes(char.id);
            const isPartner = activePartnerId === char.id;
            const displayName = customCharacters[char.id]?.name || char.name;
            return (
              <div
                key={char.id}
                role="button"
                tabIndex={0}
                className={`ping-collect-card ${isCaught ? 'caught' : 'locked'} ${
                  isPartner ? 'active-partner' : ''
                }`}
                onClick={() => {
                  if (isCaught) {
                    playSparkle();
                    speakKo(`${displayName}! ${char.tagline}`);
                  } else {
                    playPop();
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (isCaught) {
                      playSparkle();
                      speakKo(`${displayName}! ${char.tagline}`);
                    }
                  }
                }}
              >
                {isCaught ? (
                  <>
                    <CharacterAvatar
                      character={char}
                      override={customCharacters[char.id]}
                      size={74}
                    />
                    <div className="ping-collect-info">
                      <div className="ping-collect-name">{displayName}</div>
                      <div className="ping-collect-cta">
                        <Volume2 size={12} /> 톡! 인사
                      </div>
                      <button
                        type="button"
                        className={`btn-partner-pick ${isPartner ? 'picked' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          playSparkle();
                          onSelectPartner(char.id);
                          void playVoiceQueue(['partner_hi']);
                        }}
                      >
                        <Crown size={11} />
                        <span>{isPartner ? '함께 중' : '홈 친구'}</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="ping-locked-badge">
                      <Lock size={24} />
                    </div>
                    <div className="ping-collect-info">
                      <div className="ping-collect-name muted">???</div>
                      <div className="ping-collect-cta muted">
                        놀이로 캐치!
                      </div>
                    </div>
                  </>
                )}
              </div>
            );
          })}
        </div>
      ) : caughtWords.length === 0 ? (
        <div className="empty-words-card">
          <div className="empty-words-emoji">💖✨</div>
          <h3>아직 모은 낱말 카드가 없어요</h3>
          <p>글자 합체나 소리 찾기 놀이를 하면 102개 낱말 카드가 차곡차곡 모여요!</p>
        </div>
      ) : (
        <div className="words-collection-wrap">
          <div className="words-collection-grid">
            {visibleWords.map((w) => (
              <button
                key={w.word}
                className="word-jewel-card"
                onClick={() => {
                  playSparkle();
                  void playVoiceQueue([w.word]);
                }}
              >
                <span className="word-jewel-emoji">{w.emoji}</span>
                <span className="word-jewel-text">{w.word}</span>
              </button>
            ))}
          </div>

          {totalWordPages > 1 && (
            <div className="words-pager">
              <button
                className="btn-nav-circle sm"
                disabled={safeWordPage === 0}
                onClick={() => {
                  playPop();
                  setWordPage((p) => Math.max(0, p - 1));
                }}
              >
                <ChevronLeft size={18} />
              </button>
              <span className="shelf-page-num">
                {safeWordPage + 1} / {totalWordPages}
              </span>
              <button
                className="btn-nav-circle sm"
                disabled={safeWordPage >= totalWordPages - 1}
                onClick={() => {
                  playPop();
                  setWordPage((p) => Math.min(totalWordPages - 1, p + 1));
                }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
