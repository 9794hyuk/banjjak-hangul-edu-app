import type { DecodableBook, MasteryRecord } from '../types/edu';

interface GenerateBookParams {
  childName: string;
  mastery: Record<string, MasteryRecord>;
  geminiApiKey?: string;
}

const ROYAL_BOOK_ART = [
  '/books/fairy1_p1.webp',
  '/books/fairy1_p2.webp',
  '/books/fairy1_p3.webp',
  '/books/fairy1_p4.webp',
  '/books/fairy2_p1.webp',
  '/books/fairy2_p2.webp',
  '/books/fairy2_p3.webp',
];

/**
 * Generates a personalized Royal Fairy-Ping Decodable Mini Book (4 pages, simple Hangul).
 * Uses Gemini 2.5 Flash API when `geminiApiKey` is configured,
 * and falls back to an instant local illustrated Royal Fairy-Ping story otherwise.
 */
export async function generateDecodableBook({
  childName,
  mastery,
  geminiApiKey,
}: GenerateBookParams): Promise<DecodableBook> {
  const name = childName.trim() || '우리 아이';
  const knownSyllables = Object.values(mastery)
    .filter((m) => m.correct > 0)
    .map((m) => m.key)
    .slice(0, 12);

  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      const prompt = `당신은 48개월 유아 한글 읽기 전문가입니다.
아이 이름: ${name}
테마: 사랑스러운 캐치! 티니핑 마을 (하츄핑, 빛나핑, 초롱핑, 빤짝핑, 오로라핑)
아이가 최근 연습한 글자/단어: ${knownSyllables.length ? knownSyllables.join(', ') : '가, 나, 사자, 오리, 우유'}

규칙:
1. 48개월 아이가 스스로 읽을 수 있도록 받침이 거의 없는 아주 쉬운 4페이지 동화책을 만들어주세요.
2. 각 페이지는 3~4개의 짧은 어절(단어 배열)로 구성하세요.
3. 반드시 아래 JSON 형식으로만 답하세요 (마크다운 코드블록 없이 순수 JSON):
{
  "title": "짧고 귀여운 제목",
  "coverEmoji": "이모지 1개",
  "pages": [
    { "sceneBg": "#FFF4FA", "words": ["어절1", "어절2", "어절3"] }
  ]
}`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(
          geminiApiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts: [{ text: prompt }] }],
            generationConfig: {
              responseMimeType: 'application/json',
              temperature: 0.8,
            },
          }),
        }
      );

      if (res.ok) {
        const data = await res.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (rawText) {
          const parsed = JSON.parse(rawText) as {
            title: string;
            coverEmoji: string;
            pages: Array<{ sceneBg?: string; words: string[] }>;
          };
          if (parsed?.pages?.length) {
            return {
              id: `ai-book-${Date.now()}`,
              title: parsed.title || `${name}의 반짝 로열핑 동화`,
              levelLabel: 'AI 맞춤 동화 ✨',
              coverEmoji: parsed.coverEmoji || '💖',
              coverImageUrl: ROYAL_BOOK_ART[0],
              isAiGenerated: true,
              pages: parsed.pages.slice(0, 4).map((p, idx) => ({
                imageUrl: ROYAL_BOOK_ART[idx % ROYAL_BOOK_ART.length],
                sceneBg: p.sceneBg || '#FFF4FA',
                words: p.words,
              })),
            };
          }
        }
      }
    } catch {
      // Fall through to local smart generator
    }
  }

  const focusWord = knownSyllables[0] || '나비';
  return {
    id: `ai-book-${Date.now()}`,
    title: `${name}과 하츄핑의 보석 파티`,
    levelLabel: '맞춤 동화 ✨',
    coverEmoji: '👑',
    coverImageUrl: '/books/fairy1_p4.webp',
    isAiGenerated: true,
    pages: [
      {
        imageUrl: '/books/fairy1_p1.webp',
        sceneBg: '#FFF4FA',
        words: ['하츄핑이', `${focusWord}`, '노래해요.'],
      },
      {
        imageUrl: '/books/fairy1_p2.webp',
        sceneBg: '#F6F3FF',
        words: ['빤짝핑이랑', '방울을', '불어요.'],
      },
      {
        imageUrl: '/books/fairy1_p3.webp',
        sceneBg: '#FFF8EC',
        words: ['포도와', '우유가', '달콤해요.'],
      },
      {
        imageUrl: '/books/fairy1_p4.webp',
        sceneBg: '#FFF2F8',
        words: [`${name},`, '반짝', '최고예요!'],
      },
    ],
  };
}
