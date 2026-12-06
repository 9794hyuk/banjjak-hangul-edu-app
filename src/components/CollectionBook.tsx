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
  const [pingFilter, setPingFilter] = useState<'all' | 'caught'>('all');
  const [pingPage, setPingPage] = useState(0);
  const [wordPage, setWordPage] = useState(0);

  const caughtWords = ALL_COLLECTIBLE_WORDS.filter((w) =>
    caughtIds.includes(`word-${w.word}`)
  );
  const caughtPingsList = ROYAL_PINGS.filter((c) => caughtIds.includes(c.id));
  const caughtPingCount = caughtPingsList.length;

  const displayedPings = pingFilter === 'caught' ? caughtPingsList : ROYAL_PINGS;
  const perPingPage = 8; // 4x2 grid, zero scroll
  const totalPingPages = Math.max(1, Math.ceil(displayedPings.length / perPingPage));
  const safePingPage = Math.min(pingPage, totalPingPages - 1);
  const visiblePings = displayedPings.slice(
    safePingPage * perPingPage,
    safePingPage * perPingPage + perPingPage
  );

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
            💖 티니핑 ({caughtPingCount}/{ROYAL_PINGS.length})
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

        <div className="play-right-group">
          {view === 'pings' && (
            <button
              type="button"
              className={`pings-filter-pill ${pingFilter === 'caught' ? 'active' : ''}`}
              onClick={() => {
                playPop();
                setPingPage(0);
                setPingFilter((prev) => (prev === 'all' ? 'caught' : 'all'));
              }}
            >
              {pingFilter === 'all' ? `전체 ${ROYAL_PINGS.length}` : `내 티니핑 ${caughtPingCount}`}
            </button>
          )}
        </div>
      </header>

      {view === 'pings' ? (
        <div className="pings-collection-wrap">
          <div className="pings-collection-grid four-by-two">
            {visiblePings.map((char) => {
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
                  style={
                    isCaught
                      ? {
                          borderColor: isPartner ? undefined : `${char.color}66`,
                        }
                      : undefined
                  }
                  onClick={() => {
                    if (isCaught) {
                      playSparkle();
                      void playVoiceQueue([displayName, 'partner_hi']);
                    } else {
                      playPop();
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      if (isCaught) {
                        playSparkle();
                        void playVoiceQueue([displayName, 'partner_hi']);
                      }
                    }
                  }}
                >
                  {isCaught ? (
                    <>
                      <CharacterAvatar
                        character={char}
                        override={customCharacters[char.id]}
                        size={68}
                        variant="standee"
                        className="collect-standee-avatar"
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
                      <div className="ping-silhouette-wrap">
                        <CharacterAvatar
                          character={char}
                          override={customCharacters[char.id]}
                          size={64}
                          variant="standee"
                          silhouette
                          className="collect-standee-avatar"
                        />
                        <span className="ping-silhouette-lock" aria-hidden="true">
                          <Lock size={12} />
                        </span>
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

          {totalPingPages > 1 && (
            <div className="words-pager pings-pager">
              <button
                type="button"
                className="btn-nav-circle sm"
                disabled={safePingPage === 0}
                aria-label="이전 티니핑 페이지"
                onClick={() => {
                  playPop();
                  setPingPage((p) => Math.max(0, p - 1));
                }}
              >
                <ChevronLeft size={18} />
              </button>
              <span className="shelf-page-num">
                {safePingPage + 1} / {totalPingPages}
              </span>
              <button
                type="button"
                className="btn-nav-circle sm"
                disabled={safePingPage >= totalPingPages - 1}
                aria-label="다음 티니핑 페이지"
                onClick={() => {
                  playPop();
                  setPingPage((p) => Math.min(totalPingPages - 1, p + 1));
                }}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          )}
        </div>
      ) : caughtWords.length === 0 ? (
        <div className="empty-words-card">
          <div className="empty-words-emoji">💖✨</div>
          <h3>아직 모은 낱말 카드가 없어요</h3>
          <p>
            글자 합체나 소리 찾기 놀이를 하면 {ALL_COLLECTIBLE_WORDS.length}개 낱말 카드가
            차곡차곡 모여요!
          </p>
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
