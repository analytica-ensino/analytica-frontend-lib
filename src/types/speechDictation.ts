/** Where the voice dictation of a prompt is (AE-3411) */
export enum DictationStatus {
  /** Ready: the microphone button starts it */
  IDLE = 'idle',
  /** Waiting for the browser's microphone permission */
  REQUESTING = 'requesting',
  /** Listening: the recording bar is up */
  RECORDING = 'recording',
  /**
   * Stopped: the browser is delivering its last words before the
   * transcript goes to the field
   */
  STOPPING = 'stopping',
  /** The microphone was blocked; the field explains how to allow it */
  DENIED = 'denied',
  /** The browser has no speech recognition (Firefox): no microphone */
  UNSUPPORTED = 'unsupported',
  /**
   * The browser has the API but cannot transcribe (Brave blocks the speech
   * service): the field says so once and hides the microphone from then on
   */
  UNAVAILABLE = 'unavailable',
}
