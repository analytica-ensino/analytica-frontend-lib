/* eslint-disable no-undef -- tipos do DOM (SpeechRecognitionEvent etc.) são verificados pelo TypeScript */
import type {
  SpeechRecognitionConstructor,
  SpeechRecognitionWindow,
} from '../types/speechRecognition';

/** The language the dictation is transcribed in */
export const DICTATION_LANG = 'pt-BR';

/**
 * A `network` error this soon after starting, before anything was heard, is
 * a browser that cannot reach its speech service at all (Brave fails in
 * ~300ms), not a connection that dropped mid-dictation
 */
export const DICTATION_UNAVAILABLE_WINDOW_MS = 3000;

/**
 * How long a stop waits for the browser's last result and the end of the
 * session, in case it never sends them
 */
export const DICTATION_STOP_TIMEOUT_MS = 3000;

/** How long a browser found unable to transcribe keeps the microphone hidden */
export const DICTATION_UNAVAILABLE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const DICTATION_UNAVAILABLE_KEY = 'analytica:speech-dictation-unavailable';

/**
 * The browser's speech recognizer, by feature detection (never the user
 * agent): `null` where there is none, as in Firefox, or outside a browser.
 *
 * @returns The recognizer's constructor, or `null`
 */
export const getSpeechRecognition = (): SpeechRecognitionConstructor | null => {
  if (typeof window === 'undefined') return null;
  const speechWindow = window as Window & SpeechRecognitionWindow;
  return (
    speechWindow.SpeechRecognition ??
    speechWindow.webkitSpeechRecognition ??
    null
  );
};

/**
 * Whether this browser was found unable to transcribe, recently enough to
 * hide the microphone. Storage access is guarded: some privacy modes throw.
 *
 * @param now - The current time, in ms
 * @returns `true` while the mark is fresh
 */
export const isDictationMarkedUnavailable = (now = Date.now()): boolean => {
  try {
    const markedAt = Number(
      globalThis.localStorage?.getItem(DICTATION_UNAVAILABLE_KEY)
    );
    return markedAt > 0 && now - markedAt < DICTATION_UNAVAILABLE_TTL_MS;
  } catch {
    return false;
  }
};

/**
 * Remembers that this browser cannot transcribe, so the next screens hide
 * the microphone from the start.
 *
 * @param now - The current time, in ms
 */
export const markDictationUnavailable = (now = Date.now()) => {
  try {
    globalThis.localStorage?.setItem(DICTATION_UNAVAILABLE_KEY, String(now));
  } catch {
    // Without storage the next screen just finds it out again
  }
};

/**
 * Whether a `getUserMedia` failure is the person (or the site's settings)
 * blocking the microphone, rather than a missing or busy device.
 *
 * @param error - What `getUserMedia` rejected with
 * @returns `true` for a blocked microphone
 */
export const isMicrophoneBlocked = (error: unknown): boolean => {
  const name = (error as { name?: unknown } | null)?.name;
  return (
    name === 'NotAllowedError' ||
    name === 'SecurityError' ||
    name === 'PermissionDeniedError'
  );
};

/**
 * The text heard so far in a recognition session: every result, final or
 * not, in order.
 *
 * @param results - The session's results
 * @returns The transcript
 */
export const readTranscript = (results: SpeechRecognitionResultList): string =>
  Array.from(results, (result) => result[0]?.transcript ?? '')
    .join(' ')
    .replace(/\s+/g, ' ')
    .trim();

/**
 * Adds a dictated text after what was already written, with one space
 * between them.
 *
 * @param current - What the field holds
 * @param transcript - The dictated text
 * @returns The field's new text
 */
export const appendTranscript = (current: string, transcript: string) =>
  [current.trimEnd(), transcript.trim()].filter(Boolean).join(' ');
