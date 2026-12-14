import {
  appendTranscript,
  DICTATION_UNAVAILABLE_TTL_MS,
  getSpeechRecognition,
  isDictationMarkedUnavailable,
  isMicrophoneBlocked,
  markDictationUnavailable,
  readTranscript,
} from './speechDictation';

const speechWindow = window as unknown as Record<string, unknown>;

describe('getSpeechRecognition', () => {
  afterEach(() => {
    delete speechWindow.SpeechRecognition;
    delete speechWindow.webkitSpeechRecognition;
  });

  it('is null without the API', () => {
    expect(getSpeechRecognition()).toBeNull();
  });

  it('prefers the standard name, then the prefixed one', () => {
    const Standard = jest.fn();
    const Prefixed = jest.fn();
    speechWindow.webkitSpeechRecognition = Prefixed;
    expect(getSpeechRecognition()).toBe(Prefixed);
    speechWindow.SpeechRecognition = Standard;
    expect(getSpeechRecognition()).toBe(Standard);
  });
});

describe('isMicrophoneBlocked', () => {
  it.each(['NotAllowedError', 'SecurityError', 'PermissionDeniedError'])(
    'is true for %s',
    (name) => {
      expect(isMicrophoneBlocked(new DOMException('x', name))).toBe(true);
    }
  );

  it.each([new DOMException('x', 'NotFoundError'), null, undefined, 'x'])(
    'is false for %p',
    (error) => {
      expect(isMicrophoneBlocked(error)).toBe(false);
    }
  );
});

describe('readTranscript', () => {
  it('joins every result, trimming the spaces', () => {
    const results = [
      [{ transcript: ' Crie uma atividade ' }],
      [{ transcript: 'sobre  frações' }],
      [],
    ] as unknown as Parameters<typeof readTranscript>[0];
    expect(readTranscript(results)).toBe('Crie uma atividade sobre frações');
  });
});

describe('appendTranscript', () => {
  it('adds the transcript after the text with one space', () => {
    expect(appendTranscript('Crie uma atividade ', ' sobre frações')).toBe(
      'Crie uma atividade sobre frações'
    );
  });

  it('is the transcript alone in an empty field', () => {
    expect(appendTranscript('', 'sobre frações')).toBe('sobre frações');
  });
});

describe('the unavailable mark', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => jest.restoreAllMocks());

  it('is off until marked, then lasts the TTL', () => {
    expect(isDictationMarkedUnavailable(1000)).toBe(false);
    markDictationUnavailable(1000);
    expect(isDictationMarkedUnavailable(2000)).toBe(true);
    expect(
      isDictationMarkedUnavailable(1000 + DICTATION_UNAVAILABLE_TTL_MS)
    ).toBe(false);
  });

  it('survives a storage that throws', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('blocked');
    });
    expect(() => markDictationUnavailable()).not.toThrow();
    expect(isDictationMarkedUnavailable()).toBe(false);
  });
});
