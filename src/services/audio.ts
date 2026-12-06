import { AUDIO_MANIFEST } from '../data/audioManifest';

// Tactile Web Audio sound effects + Neural child-voice MP3 player with sequential queue

const KEY_TO_SPEECH_TEXT: Record<string, string> = {
  opening_anthony: '하이 앤써니! 우리 같이 한글놀이 해보자!',
  batchim_next: '좋아! 이제 아래 받침을 쏙 넣어볼까?',
  praise_batchim: '우와! 받침까지 완벽하게 합체했어요! 정말 최고야!',
  book_invite: '우리 같이 한번 읽어볼까?',
  greet_royal: '안녕! 반짝 티니핑 놀이터에 온 걸 환영해!',
  greet: '안녕! 반짝 한글 놀이터에 온 걸 환영해!',
  praise_catch: '티니핑 캐치 성공! 정말 잘했어요!',
  praise_great: '우와! 정말 최고예요!',
  praise_book: '혼자서 동화책 한 권을 다 읽었어요! 최고예요!',
  catch_super: '우와! 반짝 하트 콤보! 새로운 티니핑을 캐치했어요!',
  hint_ping: '반짝이는 글자를 톡 눌러봐요!',
  partner_hi: '안녕! 이제 나랑 같이 한글 놀이 하자!',
  retry: '괜찮아요, 다시 한번 해볼까?',
  next_syl: '잘했어요! 이제 두 번째 글자를 만들어 볼까요?',
  fairy1_p1: '아기 나비가 가요.',
  fairy1_p2: '하츄핑이 나비를 보아요.',
  fairy1_p3: '포도와 우유가 있어요.',
  fairy1_p4: '우와! 최고예요!',
  fairy2_p1: '빛나핑이 소풍을 가요.',
  fairy2_p2: '여우핑과 야옹핑이 와요.',
  fairy2_p3: '쿠키와 주스를 나눠요!',
  fairy3_p1: '밤하늘에 별과 달이 떠요.',
  fairy3_p2: '오로라핑과 행운핑이 웃어요.',
  fairy3_p3: '반짝 별빛 최고야!',
  fairy4_p1: '오늘은 달콤핑의 생일이에요!',
  fairy4_p2: '초롱핑이 선물을 주어요.',
  fairy4_p3: '다 같이 노래해요, 사랑해!',
  fairy5_p1: '샤샤핑이 바다에 가요.',
  fairy5_p2: '파도와 무지개가 반짝여요.',
  fairy5_p3: '포실핑과 신나게 놀아요!',
};

let audioCtx: AudioContext | null = null;
let currentAudioEl: HTMLAudioElement | null = null;
let queueToken = 0;
const ttsBlobCache = new Map<string, string>();
let serverTtsDisabled = false;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playPop() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(540, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(760, ctx.currentTime + 0.08);
  gain.gain.setValueAtTime(0.16, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.1);
}

export function playSnap() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  [440, 660].forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = ctx.currentTime + i * 0.04;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.14, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.12);
  });
}

export function playSparkle() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    const start = ctx.currentTime + i * 0.06;
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.15, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.22);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.23);
  });
}

export function playFanfare() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const notes = [523.25, 659.25, 783.99, 659.25, 1046.5];
  const times = [0, 0.08, 0.16, 0.24, 0.32];
  notes.forEach((freq, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const start = ctx.currentTime + times[i];
    osc.frequency.setValueAtTime(freq, start);
    gain.gain.setValueAtTime(0.17, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.3);
  });
}

export function playGentleRetry() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(330, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(260, ctx.currentTime + 0.14);
  gain.gain.setValueAtTime(0.12, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.16);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + 0.18);
}

export function stopAllSpeech() {
  queueToken += 1;
  if (currentAudioEl) {
    try {
      currentAudioEl.pause();
      currentAudioEl.currentTime = 0;
    } catch {
      // Ignore audio pause errors
    }
    currentAudioEl = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore speech synthesis errors
    }
  }
}

function playAudioUrl(url: string, onStarted?: () => void): Promise<boolean> {
  return new Promise((resolve) => {
    const el = new Audio(url);
    currentAudioEl = el;
    let started = false;
    el.onended = () => resolve(started);
    el.onerror = () => resolve(false);
    el.play()
      .then(() => {
        started = true;
        onStarted?.();
      })
      .catch(() => {
        resolve(false);
      });
  });
}

async function fetchGeminiTtsUrl(text: string): Promise<string | null> {
  if (serverTtsDisabled) return null;
  const cached = ttsBlobCache.get(text);
  if (cached) return cached;
  try {
    const res = await fetch('/api/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (res.status === 402 || res.status === 404 || res.status === 503) {
      serverTtsDisabled = true;
      return null;
    }
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.size) return null;
    const blobUrl = URL.createObjectURL(blob);
    ttsBlobCache.set(text, blobUrl);
    return blobUrl;
  } catch {
    return null;
  }
}

export async function playOneClip(
  keyOrText: string,
  onStarted?: () => void
): Promise<boolean> {
  if (typeof window === 'undefined') return false;

  const clean = String(keyOrText || '')
    .replace(/[.!?,~]/g, '')
    .trim();
  const url = AUDIO_MANIFEST[keyOrText] ?? AUDIO_MANIFEST[clean];
  if (url) {
    return playAudioUrl(url, onStarted);
  }

  const spokenText = KEY_TO_SPEECH_TEXT[keyOrText] ?? clean;
  if (!spokenText) return false;

  // Try Gemini 3.8 Flash TTS via /api/tts for dynamic custom stories/names
  const serverUrl = await fetchGeminiTtsUrl(spokenText);
  if (serverUrl) {
    return playAudioUrl(serverUrl, onStarted);
  }

  // Natural-pitch browser fallback (avoid robotic pitch distortion)
  return new Promise((resolve) => {
    if ('speechSynthesis' in window) {
      try {
        const utter = new SpeechSynthesisUtterance(spokenText);
        utter.lang = 'ko-KR';
        utter.rate = 0.9;
        utter.pitch = 1.0;
        const voices = window.speechSynthesis.getVoices();
        const koVoice = voices.find((v) => v.lang.startsWith('ko'));
        if (koVoice) utter.voice = koVoice;
        let started = false;
        utter.onstart = () => {
          started = true;
          onStarted?.();
        };
        utter.onend = () => resolve(started);
        utter.onerror = () => resolve(false);
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Ignore speech synthesis errors on restricted webviews
      }
    }
    resolve(false);
  });
}

export async function playVoiceQueue(
  items: string[],
  onStarted?: () => void
): Promise<boolean> {
  stopAllSpeech();
  const myToken = queueToken;
  let anyStarted = false;
  for (let i = 0; i < items.length; i++) {
    if (myToken !== queueToken) return anyStarted;
    const ok = await playOneClip(
      items[i],
      i === 0
        ? () => {
            anyStarted = true;
            onStarted?.();
          }
        : undefined
    );
    if (ok) anyStarted = true;
    if (!ok && i === 0) return false;
  }
  return anyStarted;
}

export function speakKo(text: string) {
  void playVoiceQueue([text]);
}
