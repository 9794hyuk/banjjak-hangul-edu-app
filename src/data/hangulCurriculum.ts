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

export const JONG_LIST = [
  '', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ',
  'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ',
  'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ',
];

export const CORE_BATCHIM_CHARS = ['ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅅ', 'ㅇ'] as const;

export function composeHangul(cho: string, jung: string, jong = ''): string {
  const choIdx = CHO_LIST.indexOf(cho);
  const jungIdx = JUNG_LIST.indexOf(jung);
  const jongIdx = JONG_LIST.indexOf(jong);
  if (choIdx === -1 || jungIdx === -1 || jongIdx === -1) return '';
  return String.fromCharCode(0xac00 + (choIdx * 21 + jungIdx) * 28 + jongIdx);
}

export function decomposeSyllable(ch: string): SyllablePart {
  const code = ch.charCodeAt(0) - 0xac00;
  const jongIdx = code % 28;
  return {
    target: ch,
    cho: CHO_LIST[Math.floor(code / 588)],
    jung: JUNG_LIST[Math.floor((code % 588) / 28)],
    jong: JONG_LIST[jongIdx] ?? '',
  };
}

export const CONSONANTS: ConsonantItem[] = [
  { char: 'ㄱ', soundHint: '기역' },
  { char: 'ㄴ', soundHint: '니은' },
  { char: 'ㄷ', soundHint: '디귿' },
  { char: 'ㄹ', soundHint: '리을' },
  { char: 'ㅁ', soundHint: '미음' },
  { char: 'ㅂ', soundHint: '비읍' },
  { char: 'ㅅ', soundHint: '시옷' },
  { char: 'ㅇ', soundHint: '이응' },
  { char: 'ㅈ', soundHint: '지읒' },
  { char: 'ㅊ', soundHint: '치읓' },
  { char: 'ㅋ', soundHint: '키읔' },
  { char: 'ㅌ', soundHint: '티읕' },
  { char: 'ㅍ', soundHint: '피읖' },
  { char: 'ㅎ', soundHint: '히읗' },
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

const RAW_BATCHIM_SINGLE: readonly [string, string, WordCategory][] = [
  ['곰', '🐻', '동물'],
  ['별', '⭐', '자연'],
  ['달', '🌙', '자연'],
  ['물', '💧', '자연'],
  ['불', '🔥', '자연'],
  ['눈', '⛄', '자연'],
  ['손', '✋', '사람·세상'],
  ['발', '🦶', '사람·세상'],
  ['산', '⛰️', '자연'],
  ['집', '🏠', '사물'],
  ['입', '👄', '사람·세상'],
  ['공', '⚽', '탈것·놀이'],
  ['밥', '🍚', '음식'],
  ['감', '🍊', '음식'],
  ['밤', '🌰', '음식'],
  ['옷', '👕', '사물'],
  ['붓', '🖌️', '사물'],
  ['강', '🏞️', '자연'],
  ['성', '🏰', '사물'],
  ['핑', '💖', '사람·세상'],
];

const RAW_BATCHIM_TWO: readonly [string, string, WordCategory][] = [
  ['수박', '🍉', '음식'],
  ['가방', '🎒', '사물'],
  ['사탕', '🍬', '음식'],
  ['로봇', '🤖', '탈것·놀이'],
  ['당근', '🥕', '음식'],
  ['구름', '☁️', '자연'],
  ['바람', '🌬️', '자연'],
  ['보석', '💎', '사물'],
  ['마법', '🪄', '사물'],
  ['선물', '🎁', '사물'],
  ['풍선', '🎈', '탈것·놀이'],
  ['하늘', '🌤️', '자연'],
  ['연필', '✏️', '사물'],
  ['우산', '☂️', '사물'],
  ['신발', '👟', '사물'],
  ['기린', '🦒', '동물'],
  ['공룡', '🦕', '동물'],
  ['수영', '🏊', '탈것·놀이'],
  ['음악', '🎵', '사람·세상'],
  ['사랑', '💖', '사람·세상'],
];

function buildWords(
  rows: readonly [string, string, WordCategory][],
  hasBatchim = false
): HangulWord[] {
  return rows.map(([word, emoji, category]) => {
    const syllables = Array.from(word).map((ch) => decomposeSyllable(ch));
    const s1 = syllables[0];
    return {
      word,
      firstSyllable: s1.target,
      cho: s1.cho,
      jung: s1.jung,
      emoji,
      category,
      syllables,
      hasBatchim,
    };
  });
}

export const HANGUL_WORDS: HangulWord[] = buildWords(RAW_WORDS, false);
export const BATCHIM_SINGLE_WORDS: HangulWord[] = buildWords(RAW_BATCHIM_SINGLE, true);
export const BATCHIM_TWO_WORDS: HangulWord[] = buildWords(RAW_BATCHIM_TWO, true);

export const ALL_COLLECTIBLE_WORDS: HangulWord[] = [
  ...HANGUL_WORDS,
  ...BATCHIM_SINGLE_WORDS,
  ...BATCHIM_TWO_WORDS,
];

export function findMatchingWord(syllable: string): HangulWord | undefined {
  return (
    BATCHIM_SINGLE_WORDS.find((w) => w.word === syllable) ||
    ALL_COLLECTIBLE_WORDS.find((w) => w.firstSyllable === syllable)
  );
}

export function getStarterBooks(childName: string): DecodableBook[] {
  const name = childName.trim() || '우리 아이';
  return [
    {
      id: 'book-fairy-butterfly',
      title: '하츄핑과 나비핑의 꽃밭',
      levelLabel: '1단계 · 받침 없는 첫 책',
      coverEmoji: '🦋',
      coverImageUrl: '/books/fairy1_p1.webp',
      pages: [
        {
          imageUrl: '/books/fairy1_p1.webp',
          audioKey: 'fairy1_p1',
          sceneBg: '#FFF4FA',
          words: ['아기', '나비가', '가요.'],
        },
        {
          imageUrl: '/books/fairy1_p2.webp',
          audioKey: 'fairy1_p2',
          sceneBg: '#F6F3FF',
          words: ['하츄핑이', '나비를', '보아요.'],
        },
        {
          imageUrl: '/books/fairy1_p3.webp',
          audioKey: 'fairy1_p3',
          sceneBg: '#FFF8EC',
          words: ['포도와', '우유가', '있어요.'],
        },
        {
          imageUrl: '/books/fairy1_p4.webp',
          audioKey: 'fairy1_p4',
          sceneBg: '#FFF2F8',
          words: [`${name},`, '우와!', '최고예요!'],
        },
      ],
    },
    {
      id: 'book-star-picnic',
      title: '빛나핑의 반짝 소풍',
      levelLabel: '2단계 · 티니핑 친구 소풍',
      coverEmoji: '🌟',
      coverImageUrl: '/books/fairy2_p1.webp',
      pages: [
        {
          imageUrl: '/books/fairy2_p1.webp',
          audioKey: 'fairy2_p1',
          sceneBg: '#FFFBEB',
          words: ['빛나핑이', '소풍을', '가요.'],
        },
        {
          imageUrl: '/books/fairy2_p2.webp',
          audioKey: 'fairy2_p2',
          sceneBg: '#F0FAFF',
          words: ['여우핑과', '야옹핑이', '와요.'],
        },
        {
          imageUrl: '/books/fairy2_p3.webp',
          audioKey: 'fairy2_p3',
          sceneBg: '#FFF2F7',
          words: ['쿠키와', '주스를', '나눠요!'],
        },
      ],
    },
    {
      id: 'book-aurora-space',
      title: '오로라핑의 별빛 우주',
      levelLabel: '3단계 · 쉬운 받침 우주',
      coverEmoji: '🌌',
      coverImageUrl: '/books/fairy3_p1.webp',
      pages: [
        {
          imageUrl: '/books/fairy3_p1.webp',
          audioKey: 'fairy3_p1',
          sceneBg: '#F4F0FF',
          words: ['밤하늘에', '별과', '달이', '떠요.'],
        },
        {
          imageUrl: '/books/fairy3_p2.webp',
          audioKey: 'fairy3_p2',
          sceneBg: '#F6F3FF',
          words: ['오로라핑과', '행운핑이', '웃어요.'],
        },
        {
          imageUrl: '/books/fairy3_p3.webp',
          audioKey: 'fairy3_p3',
          sceneBg: '#FFF6FB',
          words: [`${name},`, '반짝', '별빛', '최고야!'],
        },
      ],
    },
    {
      id: 'book-sweet-party',
      title: '달콤핑의 생일 파티',
      levelLabel: '3단계 · 신나는 생일',
      coverEmoji: '🎂',
      coverImageUrl: '/books/fairy4_p1.webp',
      pages: [
        {
          imageUrl: '/books/fairy4_p1.webp',
          audioKey: 'fairy4_p1',
          sceneBg: '#FFF4F8',
          words: ['오늘은', '달콤핑의', '생일이에요!'],
        },
        {
          imageUrl: '/books/fairy4_p2.webp',
          audioKey: 'fairy4_p2',
          sceneBg: '#FFF9EC',
          words: ['초롱핑이', '선물을', '주어요.'],
        },
        {
          imageUrl: '/books/fairy4_p3.webp',
          audioKey: 'fairy4_p3',
          sceneBg: '#FFF0F7',
          words: ['다 같이', '노래해요,', '사랑해!'],
        },
      ],
    },
    {
      id: 'book-shasha-ocean',
      title: '샤샤핑의 무지개 바다',
      levelLabel: '2단계 · 반짝 바다 여행',
      coverEmoji: '🏖️',
      coverImageUrl: '/books/fairy5_p1.webp',
      pages: [
        {
          imageUrl: '/books/fairy5_p1.webp',
          audioKey: 'fairy5_p1',
          sceneBg: '#EEF9FF',
          words: ['샤샤핑이', '바다에', '가요.'],
        },
        {
          imageUrl: '/books/fairy5_p2.webp',
          audioKey: 'fairy5_p2',
          sceneBg: '#F0FDFA',
          words: ['파도와', '무지개가', '반짝여요.'],
        },
        {
          imageUrl: '/books/fairy5_p3.webp',
          audioKey: 'fairy5_p3',
          sceneBg: '#FFF5FA',
          words: ['포실핑과', '신나게', '놀아요!'],
        },
      ],
    },
  ];
}
