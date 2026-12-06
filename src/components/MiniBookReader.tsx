import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Home,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type {
  CustomCharacterOverride,
  DecodableBook,
  MasteryRecord,
  RoyalPingCharacter,
} from '../types/edu';
import { getStarterBooks } from '../data/hangulCurriculum';
import { getPingById } from '../data/themes';
import {
  playFanfare,
  playPop,
  playSparkle,
  playVoiceQueue,
  stopAllSpeech,
} from '../services/audio';
import { generateDecodableBook } from '../services/ai';
import { CharacterAvatar } from './CharacterAvatar';

interface Props {
  childName: string;
  aiBooks: DecodableBook[];
  selectedBook: DecodableBook | null;
  mastery: Record<string, MasteryRecord>;
  geminiApiKey: string;
  activePartner: RoyalPingCharacter;
  customCharacters: Record<string, CustomCharacterOverride>;
  onSelectBook: (book: DecodableBook | null) => void;
  onAddAiBook: (book: DecodableBook) => void;
  onBookCompleted: () => void;
  onHome: () => void;
}

export const MiniBookReader: React.FC<Props> = ({
  childName,
  aiBooks,
  selectedBook,
  mastery,
  geminiApiKey,
  activePartner,
  customCharacters,
  onSelectBook,
  onAddAiBook,
  onBookCompleted,
  onHome,
}) => {
  const starterBooks = getStarterBooks(childName);
  const allBooks = [...aiBooks, ...starterBooks];

  const [shelfPage, setShelfPage] = useState(0);
  const [pageIdx, setPageIdx] = useState(0);
  const [highlightedWord, setHighlightedWord] = useState<number | null>(null);
  const [tappedWords, setTappedWords] = useState<number[]>([]);
  const [sceneTapped, setSceneTapped] = useState(false);
  const [bubbleText, setBubbleText] = useState('우리 같이 한번 읽어볼까~?');
  const [finished, setFinished] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  const openBook = (book: DecodableBook) => {
    playPop();
    onSelectBook(book);
    setPageIdx(0);
    setFinished(false);
    setHighlightedWord(null);
    setTappedWords([]);
    setBubbleText('우리 같이 한번 읽어볼까~?');
    // Invite only — give the child a chance to read first!
    void playVoiceQueue(['book_invite']);
  };

  const handleGenerateAiBook = async () => {
    if (generating) return;
    playSparkle();
    setGenerating(true);
    try {
      const book = await generateDecodableBook({
        childName,
        mastery,
        geminiApiKey,
      });
      onAddAiBook(book);
      openBook(book);
    } finally {
      setGenerating(false);
    }
  };

  // Bookshelf View (3-slot horizontal shelf, zero scroll)
  if (!selectedBook) {
    type ShelfSlot =
      | { kind: 'book'; book: DecodableBook }
      | { kind: 'ai' };

    const slots: ShelfSlot[] = [
      ...allBooks.map((book) => ({ kind: 'book' as const, book })),
      { kind: 'ai' as const },
    ];
    const perPage = 3;
    const totalPages = Math.max(1, Math.ceil(slots.length / perPage));
    const safePage = Math.min(shelfPage, totalPages - 1);
    const visibleSlots = slots.slice(
      safePage * perPage,
      safePage * perPage + perPage
    );

    const auroraPing = getPingById('ping-aurora');

    return (
      <div className="play-screen bookshelf-screen">
        <header className="play-topbar">
          <div className="play-nav-group">
            <button
              className="btn-nav-circle"
              onClick={() => {
                stopAllSpeech();
                playPop();
                onHome();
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

          <h2 className="select-screen-title">📖 어떤 동화책을 읽을까?</h2>

          <div className="shelf-pager-group">
            {totalPages > 1 && (
              <>
                <button
                  className="btn-nav-circle sm"
                  disabled={safePage === 0}
                  onClick={() => {
                    playPop();
                    setShelfPage((p) => Math.max(0, p - 1));
                  }}
                  aria-label="이전 책장"
                >
                  <ChevronLeft size={18} />
                </button>
                <span className="shelf-page-num">
                  {safePage + 1}/{totalPages}
                </span>
                <button
                  className="btn-nav-circle sm"
                  disabled={safePage >= totalPages - 1}
                  onClick={() => {
                    playPop();
                    setShelfPage((p) => Math.min(totalPages - 1, p + 1));
                  }}
                  aria-label="다음 책장"
                >
                  <ChevronRight size={18} />
                </button>
              </>
            )}
          </div>
        </header>

        <div className="bookshelf-row">
          {visibleSlots.map((slot) => {
            if (slot.kind === 'ai') {
              return (
                <button
                  key="ai-magic-card"
                  className="book-shelf-card ai-magic"
                  onClick={handleGenerateAiBook}
                  disabled={generating}
                >
                  <CharacterAvatar
                    character={auroraPing}
                    override={customCharacters[auroraPing.id]}
                    size={126}
                    variant="standee"
                    className="ai-shelf-avatar"
                  />
                  <div className="book-shelf-meta">
                    <span className="book-level-pill ai">
                      <Sparkles size={12} /> 마법 책 만들기
                    </span>
                    <div className="book-shelf-title">
                      {generating ? '만드는 중...' : 'AI 맞춤 동화 ✨'}
                    </div>
                  </div>
                </button>
              );
            }

            const { book } = slot;
            return (
              <button
                key={book.id}
                className="book-shelf-card"
                onClick={() => openBook(book)}
              >
                <div className="book-cover-frame">
                  <img src={book.coverImageUrl} alt={book.title} />
                </div>
                <div className="book-shelf-meta">
                  <span className="book-level-pill">{book.levelLabel}</span>
                  <div className="book-shelf-title">{book.title}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // Book Reader View
  const page = selectedBook.pages[pageIdx];
  const isLast = pageIdx === selectedBook.pages.length - 1;

  const handleWordTap = (word: string, idx: number) => {
    playPop();
    setHighlightedWord(idx);
    setTappedWords((prev) => (prev.includes(idx) ? prev : [...prev, idx]));
    setBubbleText('잘했어! 모르는 글자만 톡 눌러봐!');
    void playVoiceQueue([word]);
    window.setTimeout(() => setHighlightedWord(null), 850);
  };

  const handleIllustrationTap = () => {
    playSparkle();
    setSceneTapped(true);
    setBubbleText('우와! 그림 속 친구도 응원하고 있어요!');
    window.setTimeout(() => setSceneTapped(false), 450);
  };

  const handleReadFullPage = () => {
    playPop();
    setBubbleText('귀 기울여 같이 따라 읽어봐요~ 💖');
    void playVoiceQueue([page.audioKey || page.words.join(' ')]);
  };

  const handlePrev = () => {
    stopAllSpeech();
    playPop();
    setHighlightedWord(null);
    setTappedWords([]);
    setBubbleText('우리 같이 한번 읽어볼까~?');
    setPageIdx((i) => Math.max(0, i - 1));
  };

  const handleNext = () => {
    stopAllSpeech();
    if (isLast) {
      playFanfare();
      setFinished(true);
      onBookCompleted();
      void playVoiceQueue(['praise_book']);
    } else {
      playPop();
      setHighlightedWord(null);
      setTappedWords([]);
      setBubbleText('우리 같이 한번 읽어볼까~?');
      setPageIdx((i) => i + 1);
    }
  };

  return (
    <div className="play-screen book-reader-screen">
      {/* Minimal Top Bar: Back to Shelf + Home + Book Title + Page Dots */}
      <header className="play-topbar">
        <div className="play-nav-group">
          <button
            className="btn-nav-circle"
            onClick={() => {
              stopAllSpeech();
              playPop();
              onSelectBook(null);
            }}
            aria-label="책장으로 돌아가기"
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

        <div className="reader-title-bar">{selectedBook.title}</div>

        <div
          className="reader-dots"
          aria-label={`${pageIdx + 1} / ${selectedBook.pages.length}쪽`}
        >
          {selectedBook.pages.map((_, idx) => (
            <span
              key={idx}
              className={`reader-dot ${
                idx === pageIdx ? 'active' : idx < pageIdx ? 'done' : ''
              }`}
            />
          ))}
        </div>
      </header>

      {finished ? (
        <div className="book-complete-wrap">
          <div className="book-complete-card">
            <CharacterAvatar
              character={activePartner}
              override={customCharacters[activePartner.id]}
              size={118}
              variant="standee"
            />
            <div className="complete-copy">
              <div className="complete-badge">🏆 혼자서 책 한 권 완독!</div>
              <h2>{childName}, 정말 대단해요!</h2>
              <p>반짝 하트 보석과 칭찬 스티커를 받았어요 ✨</p>
              <div className="complete-actions">
                <button
                  className="btn-jewel-primary"
                  onClick={() => {
                    playPop();
                    setPageIdx(0);
                    setTappedWords([]);
                    setFinished(false);
                    setBubbleText('우리 같이 한번 읽어볼까~?');
                    void playVoiceQueue(['book_invite']);
                  }}
                >
                  한 번 더 읽기
                </button>
                <button
                  className="btn-jewel-secondary"
                  onClick={() => {
                    stopAllSpeech();
                    playPop();
                    onSelectBook(null);
                  }}
                >
                  다른 책 고르기
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* Open-Book 2-Column Spread: Left = 100% Pure Illustration, Right = Text & Controls OUTSIDE image */
        <div className="book-open-spread">
          <div
            className="book-art-pane"
            onClick={handleIllustrationTap}
            role="button"
            tabIndex={0}
            aria-label="동화 그림"
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleIllustrationTap();
              }
            }}
          >
            <img
              src={page.imageUrl}
              alt={`${selectedBook.title} ${pageIdx + 1}쪽 그림`}
              className={sceneTapped ? 'tapped' : ''}
            />
          </div>

          <div
            className="book-read-pane"
            style={{ backgroundColor: page.sceneBg }}
          >
            <div className="reader-ping-prompt">
              <CharacterAvatar
                character={activePartner}
                override={customCharacters[activePartner.id]}
                size={52}
              />
              <div className="reader-speech-bubble">{bubbleText}</div>
            </div>

            <div className="book-words-stage">
              <div className="book-words-row">
                {page.words.map((word, idx) => {
                  const isTapped = tappedWords.includes(idx);
                  return (
                    <button
                      key={`${pageIdx}-${idx}`}
                      className={`story-word-chip ${
                        highlightedWord === idx ? 'speaking' : ''
                      } ${isTapped ? 'tapped-once' : ''}`}
                      onClick={() => handleWordTap(word, idx)}
                    >
                      {word}
                    </button>
                  );
                })}
              </div>
              <div className="book-tap-subhint">
                모르는 글자만 톡! 눌러서 들어봐요
              </div>
            </div>

            <div className="book-controls-row">
              <button
                className="btn-page-arrow"
                disabled={pageIdx === 0}
                onClick={handlePrev}
                aria-label="이전 쪽"
              >
                <ChevronLeft size={26} />
              </button>

              <button className="btn-read-full" onClick={handleReadFullPage}>
                <Volume2 size={20} />
                <span>전체 읽어주기</span>
              </button>

              <button
                className={`btn-page-arrow next ${isLast ? 'finish' : ''}`}
                onClick={handleNext}
                aria-label={isLast ? '다 읽었어요' : '다음 쪽'}
              >
                {isLast ? (
                  <>
                    <CheckCircle2 size={22} />
                    <span className="finish-label">완독!</span>
                  </>
                ) : (
                  <ChevronRight size={26} />
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
