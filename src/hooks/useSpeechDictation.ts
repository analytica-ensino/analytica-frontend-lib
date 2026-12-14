import { useCallback, useEffect, useRef, useState } from 'react';
import { DictationStatus } from '../types/speechDictation';
import type { SpeechRecognitionInstance } from '../types/speechRecognition';
import {
  DICTATION_LANG,
  DICTATION_STOP_TIMEOUT_MS,
  DICTATION_UNAVAILABLE_WINDOW_MS,
  getSpeechRecognition,
  isDictationMarkedUnavailable,
  isMicrophoneBlocked,
  markDictationUnavailable,
  readTranscript,
} from '../utils/speechDictation';

export interface UseSpeechDictationOptions {
  /** Gets the transcript when the dictation ends; never called empty */
  onTranscript: (transcript: string) => void;
}

export interface UseSpeechDictationReturn {
  status: DictationStatus;
  /** The microphone while recording, for the bar's waves */
  stream: MediaStream | null;
  /** Asks for the microphone and starts listening */
  start: () => Promise<void>;
  /**
   * Stops listening and waits for the browser's last words: the transcript
   * goes to `onTranscript` and the promise resolves with it, empty when
   * nothing was heard. `null` when the dictation was cancelled meanwhile
   * (cancel, unmount, leaving the page): whatever waited on it should drop
   */
  stop: () => Promise<string | null>;
  /** Stops at once and throws the transcript away */
  cancel: () => void;
}

/** A stop waiting for the end of the recognition */
interface PendingStop {
  promise: Promise<string | null>;
  resolve: (transcript: string | null) => void;
  timer: ReturnType<typeof setTimeout>;
}

/**
 * Voice dictation with the browser's own speech recognition (Web Speech API,
 * in pt-BR): no audio goes to our servers and no AI is charged (AE-3411).
 *
 * `start` asks for the microphone (`getUserMedia`, which also feeds the
 * waves) and listens until `stop` or `cancel`. `stop` ends the recognition
 * with `stop()`, so the browser still delivers what it was transcribing, and
 * hands the transcript over when the session ends; `cancel`, an unmount or
 * leaving the page `abort()` it. Our microphone tracks stop on all of them;
 * the waves' `AudioContext` and frame loop end with the stream.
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
  const pendingStopRef = useRef<PendingStop | null>(null);
  // Bumped on every start and release: a permission answered after a cancel
  // or an unmount belongs to a session that is already over
  const sessionRef = useRef(0);
  // The transcript of the recognition sessions already ended (the browser
  // ends one after a silence and the hook starts another) and of the current
  const heardRef = useRef({ ended: '', current: '' });
  const onTranscriptRef = useRef(onTranscript);
  onTranscriptRef.current = onTranscript;

  const releaseMicrophone = useCallback(() => {
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    setStream(null);
  }, []);

  /** Lets go of everything; a stop still waiting is told it was cancelled */
  const release = useCallback(() => {
    sessionRef.current += 1;
    const recognition = recognitionRef.current;
    recognitionRef.current = null;
    recognition?.abort();
    releaseMicrophone();
    const pending = pendingStopRef.current;
    pendingStopRef.current = null;
    if (pending) {
      clearTimeout(pending.timer);
      pending.resolve(null);
    }
  }, [releaseMicrophone]);

  const cancel = useCallback(() => {
    release();
    setStatus(DictationStatus.IDLE);
  }, [release]);

  /** Hands what was heard over and ends the dictation */
  const finish = useCallback(() => {
    const { ended, current } = heardRef.current;
    const transcript = [ended, current].filter(Boolean).join(' ').trim();
    const pending = pendingStopRef.current;
    pendingStopRef.current = null;
    if (pending) clearTimeout(pending.timer);
    release();
    setStatus(DictationStatus.IDLE);
    if (transcript) onTranscriptRef.current(transcript);
    pending?.resolve(transcript);
  }, [release]);

  const stop = useCallback((): Promise<string | null> => {
    const recognition = recognitionRef.current;
    if (!recognition) return Promise.resolve('');
    if (pendingStopRef.current) return pendingStopRef.current.promise;

    let resolve: (transcript: string | null) => void = () => {};
    const promise = new Promise<string | null>((done) => {
      resolve = done;
    });
    pendingStopRef.current = {
      promise,
      resolve,
      timer: setTimeout(finish, DICTATION_STOP_TIMEOUT_MS),
    };
    // The waves stop now; the recognition still delivers its last result
    // and then `end`, which finishes
    releaseMicrophone();
    setStatus(DictationStatus.STOPPING);
    try {
      recognition.stop();
    } catch {
      finish();
    }
    return promise;
  }, [finish, releaseMicrophone]);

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
        // Network or device trouble: `end` follows and keeps what was heard
        stop();
      }
    });
    recognition.addEventListener('end', () => {
      if (!isCurrent()) return;
      if (pendingStopRef.current) {
        // Already over: nothing left to abort
        recognitionRef.current = null;
        finish();
        return;
      }
      // The browser ends a session after a silence; keep listening until
      // the person stops
      const heard = heardRef.current;
      heard.ended = [heard.ended, heard.current].filter(Boolean).join(' ');
      heard.current = '';
      try {
        recognition.start();
      } catch {
        finish();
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
  }, [cancel, finish, release, stop]);

  useEffect(() => {
    window.addEventListener('pagehide', cancel);
    return () => {
      window.removeEventListener('pagehide', cancel);
      release();
    };
  }, [cancel, release]);

  return { status, stream, start, stop, cancel };
}
