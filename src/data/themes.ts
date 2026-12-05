import type { RoyalPingCharacter } from '../types/edu';

export const ROYAL_PINGS: RoyalPingCharacter[] = [
  {
    id: 'ping-heart',
    name: '하트핑',
    title: '사랑의 로열핑',
    tagline: '반짝반짝 하트 마법으로 한글을 깨쳐요!',
    color: '#FF5C9E',
    bgSoft: '#FFE8F2',
    imageUrl: '/art/ping-heart.webp',
  },
  {
    id: 'ping-star',
    name: '별빛핑',
    title: '반짝 별의 로열핑',
    tagline: '황금 별빛 지팡이로 예쁜 글자를 찾아요!',
    color: '#F59E0B',
    bgSoft: '#FEF7DF',
    imageUrl: '/art/ping-star.webp',
  },
  {
    id: 'ping-berry',
    name: '베리핑',
    title: '달콤 라벤더핑',
    tagline: '향기로운 보라 보석처럼 차근차근 배워요!',
    color: '#9B6BFF',
    bgSoft: '#F3EBFF',
    imageUrl: '/art/ping-berry.webp',
  },
  {
    id: 'ping-mint',
    name: '민트핑',
    title: '하늘 비눗방울핑',
    tagline: '몽실몽실 비눗방울 속 글자를 톡 터뜨려요!',
    color: '#20B5A6',
    bgSoft: '#E6FAF7',
    imageUrl: '/art/ping-mint.webp',
  },
  {
    id: 'ping-peach',
    name: '피치핑',
    title: '꽃잎 미소핑',
    tagline: '따뜻한 꽃잎처럼 다정하게 읽어보아요!',
    color: '#FF7B72',
    bgSoft: '#FFF0EE',
    imageUrl: '/art/ping-peach.webp',
  },
  {
    id: 'ping-rainbow',
    name: '무지개핑',
    title: '프리즘 대장핑',
    tagline: '일곱 빛깔 무지개처럼 뭐든지 할 수 있어요!',
    color: '#E056B0',
    bgSoft: '#FCEBFF',
    imageUrl: '/art/ping-rainbow.webp',
  },
];

export const ROYAL_THEME = {
  brandName: '반짝 로열핑 한글',
  primary: '#FF5C9E',
  primaryDark: '#D93B7D',
  secondary: '#9B6BFF',
  gold: '#FFB800',
  catchPhrase: '반짝 로열핑 캐치! 💖',
  praiseAudioKey: 'praise_catch',
} as const;
