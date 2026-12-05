import type {
  ConsonantItem,
  DecodableBook,
  HangulWord,
  SyllablePart,
  VowelItem,
  WordCategory,
} from '../types/edu';

export const CHO_LIST = [
  'ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ',
  'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

export const JUNG_LIST = [
  'ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ',
  'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ',
];

export function composeHangul(cho: string, jung: string): string {
  const choIdx = CHO_LIST.indexOf(cho);
  const jungIdx = JUNG_LIST.indexOf(jung);
  if (choIdx === -1 || jungIdx === -1) return '';
  return String.fromCharCode(0xac00 + (choIdx * 21 + jungIdx) * 28);
}

export function decomposeSyllable(ch: string): SyllablePart {
  const code = ch.charCodeAt(0) - 0xac00;
  return {
    target: ch,
    cho: CHO_LIST[Math.floor(code / 588)],
    jung: JUNG_LIST[Math.floor((code % 588) / 28)],
  };
}

export const CONSONANTS: ConsonantItem[] = [
  { char: 'ㄱ', soundHint: '그' },
  { char: 'ㄴ', soundHint: '느' },
  { char: 'ㄷ', soundHint: '드' },
  { char: 'ㄹ', soundHint: '르' },
  { char: 'ㅁ', soundHint: '므' },
  { char: 'ㅂ', soundHint: '브' },
  { char: 'ㅅ', soundHint: '스' },
  { char: 'ㅇ', soundHint: '으' },
  { char: 'ㅈ', soundHint: '즈' },
  { char: 'ㅊ', soundHint: '츠' },
  { char: 'ㅋ', soundHint: '크' },
  { char: 'ㅌ', soundHint: '트' },
  { char: 'ㅍ', soundHint: '프' },
  { char: 'ㅎ', soundHint: '흐' },
];

export const VOWELS: VowelItem[] = [
  { char: 'ㅏ', soundHint: '아' },
  { char: 'ㅑ', soundHint: '야' },
  { char: 'ㅓ', soundHint: '어' },
  { char: 'ㅕ', soundHint: '여' },
  { char: 'ㅗ', soundHint: '오' },
  { char: 'ㅛ', soundHint: '요' },
  { char: 'ㅜ', soundHint: '우' },
  { char: 'ㅠ', soundHint: '유' },
  { char: 'ㅡ', soundHint: '으' },
  { char: 'ㅣ', soundHint: '이' },
];

export const WORD_CATEGORIES: readonly ('전체' | WordCategory)[] = [
  '전체',
  '동물',
  '음식',
  '탈것·놀이',
  '사물',
  '자연',
  '사람·세상',
];

const RAW_WORDS: readonly [string, string, WordCategory][] = [
  // 동물 (16)
  ['사자', '🦁', '동물'],
  ['나비', '🦋', '동물'],
  ['오리', '🦆', '동물'],
  ['하마', '🦛', '동물'],
  ['여우', '🦊', '동물'],
  ['타조', '🦩', '동물'],
  ['거미', '🕷️', '동물'],
  ['파리', '🪰', '동물'],
  ['소라', '🐚', '동물'],
  ['노루', '🦌', '동물'],
  ['치타', '🐆', '동물'],
  ['비버', '🦫', '동물'],
  ['라마', '🦙', '동물'],
  ['고니', '🦢', '동물'],
  ['퓨마', '🐆', '동물'],
  ['부리', '🐦', '동물'],
  // 음식 (20)
  ['우유', '🥛', '음식'],
  ['포도', '🍇', '음식'],
  ['고기', '🍖', '음식'],
  ['주스', '🧃', '음식'],
  ['치즈', '🧀', '음식'],
  ['오이', '🥒', '음식'],
  ['고추', '🌶️', '음식'],
  ['자두', '🍑', '음식'],
  ['버터', '🧈', '음식'],
  ['커피', '☕', '음식'],
  ['두부', '🧈', '음식'],
  ['쿠키', '🍪', '음식'],
  ['피자', '🍕', '음식'],
  ['초코', '🍫', '음식'],
  ['수프', '🥣', '음식'],
  ['호두', '🌰', '음식'],
  ['유자', '🍋', '음식'],
  ['소다', '🥤', '음식'],
  ['요리', '🍳', '음식'],
  ['오디', '🫐', '음식'],
  // 탈것·놀이 (14)
  ['버스', '🚌', '탈것·놀이'],
  ['기차', '🚂', '탈것·놀이'],
  ['마차', '🐴', '탈것·놀이'],
  ['보트', '🚤', '탈것·놀이'],
  ['요트', '⛵', '탈것·놀이'],
  ['카누', '🛶', '탈것·놀이'],
  ['지프', '🚙', '탈것·놀이'],
  ['스키', '🎿', '탈것·놀이'],
  ['보드', '🛹', '탈것·놀이'],
  ['튜브', '🛟', '탈것·놀이'],
  ['시소', '🎠', '탈것·놀이'],
  ['야구', '⚾', '탈것·놀이'],
  ['큐브', '🧊', '탈것·놀이'],
  ['기구', '🎈', '탈것·놀이'],
  // 사물 (22)
  ['모자', '🧢', '사물'],
  ['비누', '🧼', '사물'],
  ['치마', '👗', '사물'],
  ['바지', '👖', '사물'],
  ['구두', '👞', '사물'],
  ['소파', '🛋️', '사물'],
  ['카드', '💳', '사물'],
  ['지도', '🗺️', '사물'],
  ['휴지', '🧻', '사물'],
  ['나사', '🔩', '사물'],
  ['가구', '🪑', '사물'],
  ['기타', '🎸', '사물'],
  ['하프', '🎵', '사물'],
  ['티비', '📺', '사물'],
  ['고리', '💍', '사물'],
  ['비즈', '📿', '사물'],
  ['유리', '🪟', '사물'],
  ['고무', '🧽', '사물'],
  ['도구', '🛠️', '사물'],
  ['주사', '💉', '사물'],
  ['호미', '⛏️', '사물'],
  ['표지', '🪧', '사물'],
  // 자연 (10)
  ['나무', '🌳', '자연'],
  ['바다', '🌊', '자연'],
  ['파도', '🌊', '자연'],
  ['호수', '🏞️', '자연'],
  ['우주', '🚀', '자연'],
  ['지구', '🌍', '자연'],
  ['서리', '❄️', '자연'],
  ['보리', '🌾', '자연'],
  ['수수', '🌽', '자연'],
  ['가지', '🌿', '자연'],
  // 사람·세상 (20)
  ['아기', '👶', '사람·세상'],
  ['누나', '👧', '사람·세상'],
  ['이모', '👩', '사람·세상'],
  ['고모', '👩', '사람·세상'],
  ['가수', '🎤', '사람·세상'],
  ['교사', '👩‍🏫', '사람·세상'],
  ['어부', '🎣', '사람·세상'],
  ['무사', '🥷', '사람·세상'],
  ['머리', '🙂', '사람·세상'],
  ['이마', '🙂', '사람·세상'],
  ['허리', '🧍', '사람·세상'],
  ['다리', '🦵', '사람·세상'],
  ['피부', '✨', '사람·세상'],
  ['미소', '😊', '사람·세상'],
  ['소리', '🔊', '사람·세상'],
  ['도시', '🏙️', '사람·세상'],
  ['나라', '🇰🇷', '사람·세상'],
  ['거리', '🛣️', '사람·세상'],
  ['구조', '🚒', '사람·세상'],
  ['자유', '🕊️', '사람·세상'],
];

export const HANGUL_WORDS: HangulWord[] = RAW_WORDS.map(([word, emoji, category]) => {
  const s1 = decomposeSyllable(word[0]);
  const s2 = decomposeSyllable(word[1]);
  return {
    word,
    firstSyllable: s1.target,
    cho: s1.cho,
    jung: s1.jung,
    emoji,
    category,
    syllables: [s1, s2],
  };
});

export function findMatchingWord(syllable: string): HangulWord | undefined {
  return HANGUL_WORDS.find((w) => w.firstSyllable === syllable);
}

export function getStarterBooks(childName: string): DecodableBook[] {
  const name = childName.trim() || '우리 아이';
  return [
    {
      id: 'book-illustrated-rescue',
      title: '삐뽀삐뽀 소방차와 아기 오리',
      themeId: 'rescue',
      levelLabel: '✨ 실제 수채화 그림책',
      coverEmoji: '🚒',
      coverImageUrl: '/books/fire_p1.jpg',
      pages: [
        {
          imageUrl: '/books/fire_p1.jpg',
          audioKey: 'book_p1',
          sceneEmoji: '🚒',
          sceneBg: '#FFF1F0',
          words: ['소방차가', '삐뽀삐뽀', '가요.'],
        },
        {
          imageUrl: '/books/fire_p2.jpg',
          audioKey: 'book_p2',
          sceneEmoji: '🚓',
          sceneBg: '#EDF4FF',
          words: ['경찰차도', '부릉부릉', '가요.'],
        },
        {
          imageUrl: '/books/fire_p3.jpg',
          audioKey: 'book_p3',
          sceneEmoji: '🦆',
          sceneBg: '#ECFDF5',
          words: ['아기', '오리가', '나무에', '있어요!'],
        },
      ],
    },
    {
      id: 'book-fairy-1',
      title: '반짝 요정과 나비',
      themeId: 'fairy',
      levelLabel: 'Level 2 · 받침 없는 첫 책',
      coverEmoji: '🧚‍♀️',
      pages: [
        {
          sceneEmoji: '✨🦋',
          sceneBg: '#FFF0F6',
          words: ['아기', '나비가', '가요.'],
        },
        {
          sceneEmoji: '🧚‍♀️🌸',
          sceneBg: '#FFF8E1',
          words: ['요정이', '나비를', '보아요.'],
        },
        {
          sceneEmoji: '🍇🧃',
          sceneBg: '#F3E8FF',
          words: ['포도와', '우유가', '있어요.'],
        },
        {
          sceneEmoji: '🌈💖',
          sceneBg: '#E6FAFF',
          words: [`${name},`, '우와!', '최고예요!'],
        },
      ],
    },
    {
      id: 'book-dino-1',
      title: '아기 공룡과 바나나',
      themeId: 'dino',
      levelLabel: 'Level 2 · 공룡 첫 책',
      coverEmoji: '🦕',
      pages: [
        {
          sceneEmoji: '🦕🌿',
          sceneBg: '#ECFDF5',
          words: ['아기', '공룡이', '아장아장', '가요.'],
        },
        {
          sceneEmoji: '🍌🌳',
          sceneBg: '#FEFCE8',
          words: ['나무에', '바나나가', '있어요.'],
        },
        {
          sceneEmoji: '🦁🦛',
          sceneBg: '#FFF7ED',
          words: ['사자와', '하마도', '와요.'],
        },
        {
          sceneEmoji: '🦕🍌✨',
          sceneBg: '#F0FDF4',
          words: [`${name}랑`, '같이', '하하하!'],
        },
      ],
    },
  ];
}
