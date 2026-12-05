import { AUDIO_MANIFEST } from '../data/audioManifest';

// Tactile Web Audio sound effects + Neural child-voice MP3 player with sequential queue

let audioCtx: AudioContext | null = null;
let currentAudioEl: HTMLAudioElement | null = null;
let queueToken = 0;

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

export function playOneClip(keyOrText: string): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve();
      return;
    }
    const clean = String(keyOrText || '')
      .replace(/[.!?,]/g, '')
      .trim();
    const url = AUDIO_MANIFEST[keyOrText] ?? AUDIO_MANIFEST[clean];
    if (url) {
      const el = new Audio(url);
      currentAudioEl = el;
      el.onended = () => resolve();
      el.onerror = () => resolve();
      el.play().catch(() => resolve());
      return;
    }

    // Fallback only for dynamic text not in AUDIO_MANIFEST (e.g., AI-generated books)
    if ('speechSynthesis' in window && clean) {
      try {
        const utter = new SpeechSynthesisUtterance(clean);
        utter.lang = 'ko-KR';
        utter.rate = 0.92;
        utter.pitch = 1.25;
        const voices = window.speechSynthesis.getVoices();
        const koVoice = voices.find((v) => v.lang.startsWith('ko'));
        if (koVoice) utter.voice = koVoice;
        utter.onend = () => resolve();
        utter.onerror = () => resolve();
        window.speechSynthesis.speak(utter);
        return;
      } catch {
        // Ignore speech synthesis errors on restricted webviews
      }
    }
    resolve();
  });
}

export async function playVoiceQueue(items: string[]): Promise<void> {
  stopAllSpeech();
  const myToken = queueToken;
  for (const item of items) {
    if (myToken !== queueToken) return;
    await playOneClip(item);
  }
}

export function speakKo(text: string) {
  void playVoiceQueue([text]);
}
