import { useCallback, useEffect, useRef, useState } from 'react';
import { DictationStatus } from '../types/speechDictation';
import type { SpeechRecognitionInstance } from '../types/speechRecognition';
import {
  DICTATION_LANG,
  DICTATION_UNAVAILABLE_WINDOW_MS,
  getSpeechRecognition,
  isDictationMarkedUnavailable,
  isMicrophoneBlocked,
  markDictationUnavailable,
  readTranscript,
} from '../utils/speechDictation';

export interface UseSpeechDictationOptions {
  /** Gets the transcript when the person stops; never called empty */
  onTranscript: (transcript: string) => void;
}

export interface UseSpeechDictationReturn {
  status: DictationStatus;
  /** The microphone while recording, for the bar's waves */
  stream: MediaStream | null;
  /** Asks for the microphone and starts listening */
  start: () => Promise<void>;
  /** Stops and hands the transcript to `onTranscript`; returns it too */
  stop: () => string;
  /** Stops and throws the transcript away */
  cancel: () => void;
}

/**
 * Voice dictation with the browser's own speech recognition (Web Speech API,
 * in pt-BR): no audio goes to our servers and no AI is charged (AE-3411).
 *
 * `start` asks for the microphone (`getUserMedia`, which also feeds the
 * waves) and listens until `stop` or `cancel`. The microphone is released
 * (tracks stopped, recognition aborted) on stop, cancel, unmount and when the
 * page is left; the waves' `AudioContext` and frame loop end with the stream.
 *
 * @param options - Where the transcript goes
 * @returns The status, the stream and the controls
 */
export function useSpeechDictation({
  onTranscript,
}: UseSpeechDictationOptions): UseSpeechDictationReturn {
  // Feature detection, plus what an earlier screen found out: a browser that
  // has the API but cannot transcribe (Brave) keeps the microphone hidden
  const [status, setStatus] = useState(() =>
    getSpeechRecognition() && !isDictationMarkedUnavailable()
      ? DictationStatus.IDLE
      : DictationStatus.UNSUPPORTED
  );
  const [stream, setStream] = useState<MediaStream | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);
  // Bumped on every start and release: a permission answered after a cancel
  // or an unmount belongs to a session that is already over
  const sessionRef = useRef(0);
  // The transcript of the recognition sessions already ended (the browser
  // ends one after a silence and the hook starts another) and of the current
  const heardRef = useRef({ ended: '', current: '' });
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const release = useCallback(() => {
    sessionRef.current += 1;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.abort();
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
  }, []);

  const cancel = useCallback(() => {
    release();
    setStatus(DictationStatus.IDLE);
  }, [release]);

  const stop = useCallback(() => {
    const { ended, current } = heardRef.current;
    const transcript = [ended, current].filter(Boolean).join(' ').trim();
    cancel();
    if (transcript) onTranscriptRef.current(transcript);
    return transcript;
  }, [cancel]);

  const start = useCallback(async () => {
    const Recognition = getSpeechRecognition();
    if (!Recognition || recognitionRef.current) return;
    release();
    const session = sessionRef.current;
    setStatus(DictationStatus.REQUESTING);

    let media: MediaStream;
    try {
      media = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (error) {
      if (session !== sessionRef.current) return;
      setStatus(
        isMicrophoneBlocked(error)
          ? DictationStatus.DENIED
          : DictationStatus.IDLE
      );
      return;
    }
    if (session !== sessionRef.current) {
      media.getTracks().forEach((track) => track.stop());
      return;
    }

    const startedAt = Date.now();
    const recognition = new Recognition();
    recognition.lang = DICTATION_LANG;
    recognition.continuous = true;
    recognition.interimResults = true;
    const isCurrent = () => recognitionRef.current === recognition;

    recognition.addEventListener('result', (event) => {
      if (isCurrent()) heardRef.current.current = readTranscript(event.results);
    });
    recognition.addEventListener('error', (event) => {
      if (!isCurrent()) return;
      if (
        event.error === 'not-allowed' ||
        event.error === 'service-not-allowed'
      ) {
        release();
        setStatus(DictationStatus.DENIED);
      } else if (
        event.error === 'network' &&
        !heardRef.current.ended &&
        !heardRef.current.current &&
        Date.now() - startedAt < DICTATION_UNAVAILABLE_WINDOW_MS
      ) {
        release();
        markDictationUnavailable();
        setStatus(DictationStatus.UNAVAILABLE);
      } else if (event.error !== 'no-speech') {
        // Network or device trouble: keep what was heard
        stop();
      }
    });
    recognition.addEventListener('end', () => {
      if (!isCurrent()) return;
      // The browser ends a session after a silence; keep listening until
      // the person stops
      const heard = heardRef.current;
      heard.ended = [heard.ended, heard.current].filter(Boolean).join(' ');
      heard.current = '';
      try {
        recognition.start();
      } catch {
        stop();
      }
    });

    heardRef.current = { ended: '', current: '' };
    recognitionRef.current = recognition;
    streamRef.current = media;
    setStream(media);
    try {
      recognition.start();
    } catch {
      cancel();
      return;
    }
    setStatus(DictationStatus.RECORDING);
  }, [cancel, release, stop]);

  useEffect(() => {
    window.addEventListener('pagehide', cancel);
    return () => {
      window.removeEventListener('pagehide', cancel);
      release();
    };
  }, [cancel, release]);

  return { status, stream, start, stop, cancel };
}
