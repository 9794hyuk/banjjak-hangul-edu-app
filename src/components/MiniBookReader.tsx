import React, { useEffect, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Volume2,
  BookOpen,
  Wand2,
  CheckCircle2,
} from 'lucide-react';
import type { DecodableBook, MasteryRecord, ThemeId } from '../types/edu';
import { getStarterBooks } from '../data/hangulCurriculum';
import {
  playFanfare,
  playPop,
  playSparkle,
  playVoiceQueue,
  speakKo,
  stopAllSpeech,
} from '../services/audio';
import { generateDecodableBook } from '../services/ai';

interface Props {
  childName: string;
  activeTheme: ThemeId;
  aiBooks: DecodableBook[];
  mastery: Record<string, MasteryRecord>;
  geminiApiKey: string;
  onAddAiBook: (book: DecodableBook) => void;
  onBookCompleted: () => void;
}

export const MiniBookReader: React.FC<Props> = ({
  childName,
  activeTheme,
  aiBooks,
  mastery,
  geminiApiKey,
  onAddAiBook,
  onBookCompleted,
}) => {
  const starterBooks = getStarterBooks(childName);
  const allBooks = [...aiBooks, ...starterBooks];

  const [selectedBook, setSelectedBook] = useState<DecodableBook | null>(null);
  const [pageIdx, setPageIdx] = useState(0);
  const [highlightedWord, setHighlightedWord] = useState<number | null>(null);
  const [sceneTapped, setSceneTapped] = useState(false);
  const [finished, setFinished] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    return () => {
      stopAllSpeech();
    };
  }, []);

  const handleGenerateAiBook = async () => {
    if (generating) return;
    playSparkle();
    setGenerating(true);
    try {
      const book = await generateDecodableBook({
        childName,
        themeId: activeTheme,
        mastery,
        geminiApiKey,
      });
      onAddAiBook(book);
      setSelectedBook(book);
      setPageIdx(0);
      setFinished(false);
      speakKo(`짜잔! ${book.title} 동화책이 만들어졌어요!`);
    } finally {
      setGenerating(false);
    }
  };

  if (!selectedBook) {
    return (
      <div className="game-stage">
        <div className="book-shelf-header">
          <div>
            <h2 className="section-title">📖 혼자 읽기 동화책</h2>
            <p className="section-desc">
              모르는 글자만 손가락으로 톡 누르면 아기 목소리로 읽어줘요!
            </p>
          </div>
          <button
            className="btn-ai-magic"
            onClick={handleGenerateAiBook}
            disabled={generating}
          >
            <Wand2 size={20} />
            {generating ? '동화책 만드는 중...' : 'AI 맞춤 동화책 만들기'}
          </button>
        </div>

        <div className="book-grid">
          {allBooks.map((book) => (
            <button
              key={book.id}
              className={`book-cover-card ${book.coverImageUrl ? 'illustrated-cover' : ''} ${
                book.isAiGenerated ? 'ai-book' : ''
              }`}
              onClick={() => {
                playPop();
                setSelectedBook(book);
                setPageIdx(0);
                setFinished(false);
                const firstPage = book.pages[0];
                if (firstPage?.audioKey) {
                  void playVoiceQueue([firstPage.audioKey]);
                } else {
                  speakKo(book.title);
                }
              }}
            >
              {book.coverImageUrl ? (
                <>
                  <div className="book-cover-img-wrap">
                    <img src={book.coverImageUrl} alt={book.title} />
                    <span className="book-cover-badge">{book.levelLabel}</span>
                  </div>
                  <div className="book-cover-meta">
                    <div className="book-cover-title left">{book.title}</div>
                    <span className="book-read-pill">읽기 ▶</span>
                  </div>
                </>
              ) : (
                <>
                  <div className="book-cover-emoji">{book.coverEmoji}</div>
                  <div className="book-cover-title">{book.title}</div>
                  <div className="book-cover-level">{book.levelLabel}</div>
                </>
              )}
            </button>
          ))}
        </div>
      </div>
    );
  }

  const page = selectedBook.pages[pageIdx];
  const isLast = pageIdx === selectedBook.pages.length - 1;

  const handleWordTap = (word: string, idx: number) => {
    playPop();
    setHighlightedWord(idx);
    void playVoiceQueue([word]);
    window.setTimeout(() => setHighlightedWord(null), 850);
  };

  const handleIllustrationTap = () => {
    playPop();
    setSceneTapped(true);
    void playVoiceQueue([page.audioKey || page.words.join(' ')]);
    window.setTimeout(() => setSceneTapped(false), 450);
  };

  const handleReadFullPage = () => {
    playPop();
    void playVoiceQueue([page.audioKey || page.words.join(' ')]);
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
      const nextIdx = pageIdx + 1;
      setPageIdx(nextIdx);
      const nextPage = selectedBook.pages[nextIdx];
      if (nextPage?.audioKey) {
        window.setTimeout(() => {
          void playVoiceQueue([nextPage.audioKey!]);
        }, 200);
      }
    }
  };

  return (
    <div className="game-stage book-reader-stage">
      <div className="reader-topbar">
        <button
          className="btn-soft-back"
          onClick={() => {
            stopAllSpeech();
            playPop();
            setSelectedBook(null);
          }}
        >
          <BookOpen size={18} /> 책장으로
        </button>
        <div className="reader-title">{selectedBook.title}</div>
        <div className="reader-pager">
          {pageIdx + 1} / {selectedBook.pages.length}
        </div>
      </div>

      {finished ? (
        <div className="book-complete-card">
          <div className="complete-star-burst">🏆✨</div>
          <h2>혼자서 책 한 권 완독!</h2>
          <p>{childName}, 정말 대단해요! 스티커를 받았어요.</p>
          <div className="complete-actions">
            <button
              className="btn-primary-big"
              onClick={() => {
                playPop();
                setPageIdx(0);
                setFinished(false);
                if (selectedBook.pages[0]?.audioKey) {
                  void playVoiceQueue([selectedBook.pages[0].audioKey]);
                }
              }}
            >
              한 번 더 읽기
            </button>
            <button
              className="btn-secondary-big"
              onClick={() => {
                stopAllSpeech();
                playPop();
                setSelectedBook(null);
              }}
            >
              다른 책 고르기
            </button>
          </div>
        </div>
      ) : page.imageUrl ? (
        <div className="illustrated-reader-wrap">
          <div
            className="illustrated-spread"
            onClick={handleIllustrationTap}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleIllustrationTap();
              }
            }}
          >
            <img
              src={page.imageUrl}
              alt={`${selectedBook.title} ${pageIdx + 1}쪽`}
              className={sceneTapped ? 'tapped' : ''}
            />
            <div className="illustrated-tap-hint">👆 그림을 톡 눌러보세요!</div>
            <div
              className="illustrated-overlay"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="book-words-row">
                {page.words.map((word, idx) => (
                  <button
                    key={`${pageIdx}-${idx}`}
                    className={`illustrated-word-chip ${
                      highlightedWord === idx ? 'speaking' : ''
                    }`}
                    onClick={() => handleWordTap(word, idx)}
                  >
                    {word}
                  </button>
                ))}
              </div>
              <div className="illustrated-sub-hint">
                모르는 글자만 톡 누르면 읽어줘요
              </div>
            </div>
          </div>

          <div className="book-nav-bar">
            <button
              className="nav-arrow-btn"
              disabled={pageIdx === 0}
              onClick={() => {
                stopAllSpeech();
                playPop();
                setPageIdx((i) => Math.max(0, i - 1));
              }}
            >
              <ChevronLeft size={30} />
            </button>

            <button className="btn-read-all" onClick={handleReadFullPage}>
              <Volume2 size={22} /> 전체 읽어주기
            </button>

            <button
              className={`nav-arrow-btn next ${isLast ? 'finish' : ''}`}
              onClick={handleNext}
            >
              {isLast ? (
                <>
                  <CheckCircle2 size={26} /> 다 읽었어요!
                </>
              ) : (
                <ChevronRight size={30} />
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="book-spread" style={{ backgroundColor: page.sceneBg }}>
          <div className="book-scene-art">
            <span className="scene-emoji-big">{page.sceneEmoji}</span>
          </div>

          <div className="book-words-row">
            {page.words.map((word, idx) => (
              <button
                key={`${pageIdx}-${idx}`}
                className={`word-chip ${highlightedWord === idx ? 'speaking' : ''}`}
                onClick={() => handleWordTap(word, idx)}
              >
                {word}
              </button>
            ))}
          </div>

          <div className="book-hint-caption">
            👆 모르는 글자만 톡 눌러보세요!
          </div>

          <div className="book-nav-bar">
            <button
              className="nav-arrow-btn"
              disabled={pageIdx === 0}
              onClick={() => {
                stopAllSpeech();
                playPop();
                setPageIdx((i) => Math.max(0, i - 1));
              }}
            >
              <ChevronLeft size={30} />
            </button>

            <button className="btn-read-all" onClick={handleReadFullPage}>
              <Volume2 size={22} /> 전체 읽어주기
            </button>

            <button
              className={`nav-arrow-btn next ${isLast ? 'finish' : ''}`}
              onClick={handleNext}
            >
              {isLast ? (
                <>
                  <CheckCircle2 size={26} /> 다 읽었어요!
                </>
              ) : (
                <ChevronRight size={30} />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
