/* eslint-disable no-undef -- tipos do DOM (SpeechRecognitionEvent etc.) são verificados pelo TypeScript */
import type {
  SpeechRecognitionConstructor,
  SpeechRecognitionWindow,
} from '../types/speechRecognition';

/** The language the dictation is transcribed in */
export const DICTATION_LANG = 'pt-BR';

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
