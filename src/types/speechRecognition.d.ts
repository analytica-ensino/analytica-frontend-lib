/* eslint-disable no-undef -- tipos do DOM (SpeechRecognitionEvent etc.) são verificados pelo TypeScript */
/**
 * The Web Speech API recognizer (`SpeechRecognition`), which TypeScript's DOM
 * lib leaves out: it ships the events and results, not the recognizer itself.
 * Chrome, Edge and Safari expose it as `webkitSpeechRecognition`; Firefox has
 * none. Only the members the dictation uses.
 */

export interface SpeechRecognitionEventMap {
  end: Event;
  error: SpeechRecognitionErrorEvent;
  result: SpeechRecognitionEvent;
}

export interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  addEventListener<K extends keyof SpeechRecognitionEventMap>(
    type: K,
    listener: (event: SpeechRecognitionEventMap[K]) => void
  ): void;
  addEventListener(
    type: string,
    listener: EventListenerOrEventListenerObject
  ): void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

/** Where the browsers put the recognizer */
export interface SpeechRecognitionWindow {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}
