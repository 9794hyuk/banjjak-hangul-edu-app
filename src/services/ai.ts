import type { DecodableBook, MasteryRecord } from '../types/edu';

export type StoryDifficulty = 'easy' | 'batchim' | 'long';

export interface GenerateBookParams {
  childName: string;
  mastery: Record<string, MasteryRecord>;
  geminiApiKey?: string;
  heroes?: string[];
  theme?: string;
  customPrompt?: string;
  difficulty?: StoryDifficulty;
}

const SCENE_SETS: Record<string, string[]> = {
  space: ['/books/fairy3_p1.webp', '/books/fairy3_p2.webp', '/books/fairy3_p3.webp', '/books/fairy1_p4.webp'],
  party: ['/books/fairy4_p1.webp', '/books/fairy4_p2.webp', '/books/fairy4_p3.webp', '/books/fairy1_p4.webp'],
  ocean: ['/books/fairy5_p1.webp', '/books/fairy5_p2.webp', '/books/fairy5_p3.webp', '/books/fairy1_p4.webp'],
  picnic: ['/books/fairy2_p1.webp', '/books/fairy2_p2.webp', '/books/fairy2_p3.webp', '/books/fairy1_p4.webp'],
  garden: ['/books/fairy1_p1.webp', '/books/fairy1_p2.webp', '/books/fairy1_p3.webp', '/books/fairy1_p4.webp'],
};

function pickSceneArt(theme: string, customPrompt: string): string[] {
  const combined = `${theme} ${customPrompt}`;
  if (/우주|별|달|밤/.test(combined)) return SCENE_SETS.space;
  if (/생일|파티|케이크|선물/.test(combined)) return SCENE_SETS.party;
  if (/바다|파도|수영|해변|모래/.test(combined)) return SCENE_SETS.ocean;
  if (/소풍|숲|동물|공룡|쿠키|주스/.test(combined)) return SCENE_SETS.picnic;
  return SCENE_SETS.garden;
}

/**
 * Generates a personalized Teenieping Decodable Storybook (4 pages).
 * Calls Vercel serverless endpoint `/api/story` powered by `gemini-4-hydrogen`,
 * and falls back gracefully to a smart local custom story builder when offline or unbilled.
 */
export async function generateDecodableBook({
  childName,
  mastery,
  geminiApiKey,
  heroes = ['하츄핑'],
  theme = '반짝 꽃밭 모험',
  customPrompt = '',
  difficulty = 'easy',
}: GenerateBookParams): Promise<DecodableBook> {
  const name = childName.trim() || '앤써니';
  const chosenHeroes = heroes.length ? heroes.slice(0, 2) : ['하츄핑'];
  const knownSyllables = Object.values(mastery)
    .filter((m) => m.correct > 0)
    .map((m) => m.key)
    .slice(0, 12);

  const artSet = pickSceneArt(theme, customPrompt);
  const diffLabel =
    difficulty === 'easy'
      ? 'AI 맞춤 · 1단계 ✨'
      : difficulty === 'batchim'
        ? 'AI 맞춤 · 받침 ✨'
        : 'AI 맞춤 · 긴 문장 ✨';

  try {
    const res = await fetch('/api/story', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        childName: name,
        heroes: chosenHeroes,
        theme,
        customPrompt,
        difficulty,
        knownSyllables,
        clientApiKey: geminiApiKey?.trim() || undefined,
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        story?: {
          title?: string;
          coverEmoji?: string;
          pages?: Array<{ sceneBg?: string; words: string[] }>;
        };
      };
      const parsed = data?.story;
      if (parsed?.pages?.length) {
        return {
          id: `ai-book-${Date.now()}`,
          title: parsed.title || `${name}과 ${chosenHeroes[0]}의 ${theme}`,
          levelLabel: diffLabel,
          coverEmoji: parsed.coverEmoji || '💖',
          coverImageUrl: artSet[0],
          isAiGenerated: true,
          pages: parsed.pages.slice(0, 4).map((p, idx) => ({
            imageUrl: artSet[idx % artSet.length],
            sceneBg: p.sceneBg || '#FFF4FA',
            words: p.words,
          })),
        };
      }
    }
  } catch {
    // Fall through to local smart story builder
  }

  // Smart local custom story fallback reflecting chosen heroes, theme, and custom prompt
  const hero1 = chosenHeroes[0];
  const hero2 = chosenHeroes[1] || (hero1 === '하츄핑' ? '빛나핑' : '하츄핑');
  const promptTokens = customPrompt
    .replace(/[.!?,~]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 2)
    .slice(0, 2);
  const keyTopic = promptTokens[0] || theme.split(' ')[0] || knownSyllables[0] || '보석';

  return {
    id: `ai-book-${Date.now()}`,
    title: customPrompt
      ? `${hero1}의 ${keyTopic} 이야기`
      : `${name}과 ${hero1}의 ${theme}`,
    levelLabel: '맞춤 동화 ✨',
    coverEmoji: /우주|별/.test(theme)
      ? '🌌'
      : /생일|파티/.test(theme)
        ? '🎂'
        : /바다/.test(theme)
          ? '🏖️'
          : '👑',
    coverImageUrl: artSet[0],
    isAiGenerated: true,
    pages: [
      {
        imageUrl: artSet[0],
        sceneBg: '#FFF4FA',
        words: [`${hero1}이`, `${keyTopic}`, '놀러', '가요.'],
      },
      {
        imageUrl: artSet[1],
        sceneBg: '#F6F3FF',
        words: [`${hero2}과`, '반갑게', '인사해요.'],
      },
      {
        imageUrl: artSet[2],
        sceneBg: '#FFF8EC',
        words: [
          difficulty === 'easy' ? '포도와' : '수박과',
          '우유를',
          '나눠요.',
        ],
      },
      {
        imageUrl: artSet[3],
        sceneBg: '#FFF2F8',
        words: [`${name},`, '우와!', '최고예요!'],
      },
    ],
  };
}
