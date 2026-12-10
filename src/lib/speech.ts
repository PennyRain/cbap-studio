import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Giọng nói dùng Web Speech API có sẵn trong trình duyệt — miễn phí, không API key, không server.
 * Chất lượng:
 *  - TTS (đọc mẫu): Chrome/Edge/Safari đều có.
 *  - STT (nhận giọng nói): chỉ Chrome/Edge (dựa trên dịch vụ của Google, cần mạng).
 *    Firefox chưa hỗ trợ -> UI phải có lối thoát bằng cách gõ văn bản.
 */

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function recognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

function pickEnglishVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;
  const en = voices.filter((v) => /^en[-_]/i.test(v.lang));
  const preferred = en.find((v) => /google us english/i.test(v.name))
    || en.find((v) => /aria|jenny|guy/i.test(v.name))
    || en.find((v) => /en[-_]US/i.test(v.lang))
    || en[0];
  return preferred ?? voices[0] ?? null;
}

let voicesWarmed = false;

/** Đọc một đoạn tiếng Anh. Trả false nếu trình duyệt không hỗ trợ. */
export function speak(text: string, rate = 0.95): boolean {
  if (!speechSupported()) return false;
  if (!voicesWarmed) {
    window.speechSynthesis.getVoices();
    voicesWarmed = true;
  }
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = rate;
  utter.pitch = 1;
  const voice = pickEnglishVoice();
  if (voice) utter.voice = voice;
  window.speechSynthesis.speak(utter);
  return true;
}

export function stopSpeaking() {
  if (speechSupported()) window.speechSynthesis.cancel();
}

export type RecognitionStatus = 'idle' | 'listening' | 'denied' | 'network' | 'error';

export interface RecognitionHook {
  supported: boolean;
  status: RecognitionStatus;
  /** Bản chữ cuối cùng đã nhận diện được (không tính interim) */
  transcript: string;
  interim: string;
  start: () => void;
  stop: () => void;
  reset: () => void;
}

type AnyRecognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>>; resultIndex?: number }) => void) | null;
  onerror: ((ev: { error: string }) => void) | null;
  onend: (() => void) | null;
};

export function useSpeechRecognition(lang = 'en-US'): RecognitionHook {
  const supported = recognitionSupported();
  const [status, setStatus] = useState<RecognitionStatus>('idle');
  const [transcript, setTranscript] = useState('');
  const [interim, setInterim] = useState('');
  const recRef = useRef<AnyRecognition | null>(null);

  const cleanup = useCallback(() => {
    try {
      recRef.current?.abort();
    } catch {
      /* bỏ qua */
    }
    recRef.current = null;
  }, []);

  useEffect(() => cleanup, [cleanup]);

  const start = useCallback(() => {
    if (!supported) return;
    cleanup();
    const Ctor = (window as unknown as Record<string, new () => AnyRecognition>).SpeechRecognition
      || (window as unknown as Record<string, new () => AnyRecognition>).webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      let finalText = '';
      let interimText = '';
      for (let i = 0; i < ev.results.length; i++) {
        const res = ev.results[i] as ArrayLike<{ transcript: string }> & { isFinal?: boolean };
        const txt = res[0]?.transcript ?? '';
        if (res.isFinal) finalText += txt;
        else interimText += txt;
      }
      if (finalText) setTranscript((prev) => (prev + ' ' + finalText).trim());
      setInterim(interimText);
    };
    rec.onerror = (ev) => {
      if (ev.error === 'not-allowed' || ev.error === 'service-not-allowed') setStatus('denied');
      else if (ev.error === 'network') setStatus('network');
      else if (ev.error !== 'aborted') setStatus('error');
      setInterim('');
    };
    rec.onend = () => {
      setInterim('');
      setStatus((s) => (s === 'listening' ? 'idle' : s));
    };
    recRef.current = rec;
    try {
      rec.start();
      setStatus('listening');
    } catch {
      setStatus('error');
    }
  }, [supported, lang, cleanup]);

  const stop = useCallback(() => {
    try {
      recRef.current?.stop();
    } catch {
      /* bỏ qua */
    }
  }, []);

  const reset = useCallback(() => {
    setTranscript('');
    setInterim('');
    setStatus('idle');
  }, []);

  return { supported, status, transcript, interim, start, stop, reset };
}
