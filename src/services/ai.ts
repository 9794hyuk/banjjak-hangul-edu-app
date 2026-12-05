import type { DecodableBook, MasteryRecord, ThemeId } from '../types/edu';
import { THEMES } from '../data/themes';

interface GenerateBookParams {
  childName: string;
  themeId: ThemeId;
  mastery: Record<string, MasteryRecord>;
  geminiApiKey?: string;
}

/**
 * Generates a personalized Decodable Mini Book (4 pages, simple Hangul).
 * Uses real Gemini 2.5 Flash API if `geminiApiKey` is set (utilizing the $10 developer credit!),
 * and falls back to an instant local smart story builder when no API key is configured.
 */
export async function generateDecodableBook({
  childName,
  themeId,
  mastery,
  geminiApiKey,
}: GenerateBookParams): Promise<DecodableBook> {
  const name = childName.trim() || '우리 아이';
  const theme = THEMES[themeId];
  const knownSyllables = Object.values(mastery)
    .filter((m) => m.correct > 0)
    .map((m) => m.key)
    .slice(0, 12);

  if (geminiApiKey && geminiApiKey.trim().length > 10) {
    try {
      const prompt = `당신은 48개월 유아 한글 읽기 전문가입니다.
아이 이름: ${name}
테마: ${theme.label}
아이가 최근 연습한 글자/단어: ${knownSyllables.length ? knownSyllables.join(', ') : '가, 나, 사자, 오리, 우유'}

규칙:
1. 48개월 아이가 스스로 읽을 수 있도록 받침이 거의 없는 아주 쉬운 짧은 4페이지 미니 동화책을 만들어주세요.
2. 각 페이지는 3~4개의 짧은 어절(단어 배열)로 구성하세요.
3. 반드시 아래 JSON 형식으로만 답하세요 (마크다운 코드블록 없이 순수 JSON):
{
  "title": "짧고 귀여운 제목",
  "coverEmoji": "이모지 1개",
  "pages": [
    { "sceneEmoji": "이모지 2개", "sceneBg": "#FFF0F6", "words": ["어절1", "어절2", "어절3"] }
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
            pages: Array<{ sceneEmoji: string; sceneBg: string; words: string[] }>;
          };
          if (parsed?.pages?.length) {
            return {
              id: `ai-book-${Date.now()}`,
              title: parsed.title || `${name}의 반짝 동화`,
              themeId,
              levelLabel: 'AI 맞춤 동화 ✨',
              coverEmoji: parsed.coverEmoji || theme.emoji,
              isAiGenerated: true,
              pages: parsed.pages.slice(0, 5),
            };
          }
        }
      }
    } catch {
      // Fall through to local smart generator
    }
  }

  // Instant smart local decodable story generator (demo / offline fallback)
  const focusWord = knownSyllables[0] || (themeId === 'rescue' ? '소방차' : themeId === 'dino' ? '공룡' : '요정');
  const templates: Record<ThemeId, DecodableBook> = {
    fairy: {
      id: `ai-book-${Date.now()}`,
      title: `${name}과 무지개 요정`,
      themeId: 'fairy',
      levelLabel: '맞춤 동화 ✨ (체험판)',
      coverEmoji: '🌈',
      isAiGenerated: true,
      pages: [
        { sceneEmoji: '☁️✨', sceneBg: '#FFF0F6', words: ['구름이', '둥실둥실', '와요.'] },
        { sceneEmoji: '🧚‍♀️🎵', sceneBg: '#FFF8E1', words: ['요정이', `${focusWord}`, '노래해요.'] },
        { sceneEmoji: '🐰🍓', sceneBg: '#F0FDF4', words: ['아기', '토끼가', '우와', '해요.'] },
        { sceneEmoji: '🌈🌟', sceneBg: '#E6FAFF', words: [`${name},`, '반짝', '최고예요!'] },
      ],
    },
    dino: {
      id: `ai-book-${Date.now()}`,
      title: `${name}과 꼬마 공룡 소풍`,
      themeId: 'dino',
      levelLabel: '맞춤 동화 ✨ (체험판)',
      coverEmoji: '🦖',
      isAiGenerated: true,
      pages: [
        { sceneEmoji: '🦖🌿', sceneBg: '#ECFDF5', words: ['꼬마', '티라노가', '가요.'] },
        { sceneEmoji: '🍇🍉', sceneBg: '#FEFCE8', words: ['포도와', '수박이', '있어요.'] },
        { sceneEmoji: '🦕🎶', sceneBg: '#EFF6FF', words: ['아기', '공룡이', '하하하', '웃어요.'] },
        { sceneEmoji: '🦖🎉', sceneBg: '#F0FDF4', words: [`${name},`, '같이', '놀아요!'] },
      ],
    },
    rescue: {
      id: `ai-book-${Date.now()}`,
      title: `${name} 구조대, 바다로 출동!`,
      themeId: 'rescue',
      levelLabel: '맞춤 동화 ✨ (체험판)',
      coverEmoji: '🚓',
      isAiGenerated: true,
      pages: [
        { sceneEmoji: '🚓💨', sceneBg: '#EFF6FF', words: ['경찰차가', '씽씽', '가요.'] },
        { sceneEmoji: '🚁☁️', sceneBg: '#FFFBEB', words: ['헬기가', '하늘로', '날아요.'] },
        { sceneEmoji: '🦛🌊', sceneBg: '#ECFEFF', words: ['하마가', '바다에서', '손을', '흔들어요.'] },
        { sceneEmoji: '🚒🚓✨', sceneBg: '#FFF1F0', words: [`${name}`, '구조대,', '출동', '완료!'] },
      ],
    },
  };

  return templates[themeId];
}
