import { act, renderHook } from '@testing-library/react';
import { DictationStatus } from '../types/speechDictation';
import { useSpeechDictation } from './useSpeechDictation';

class FakeRecognition extends EventTarget {
  static last: FakeRecognition | null = null;
  static failStart = false;
  lang = '';
  continuous = false;
  interimResults = false;
  static failStop = false;
  start = jest.fn(() => {
    if (FakeRecognition.failStart) throw new Error('busy');
  });
  // Like the browser: nothing at once; the last result and `end` come later
  stop = jest.fn(() => {
    if (FakeRecognition.failStop) throw new Error('gone');
  });
  abort = jest.fn();

  constructor() {
    super();
    FakeRecognition.last = this;
  }

  say(transcript: string) {
    const event = new Event('result');
    Object.defineProperty(event, 'results', { value: [[{ transcript }]] });
    this.dispatchEvent(event);
  }

  fail(error: string) {
    const event = new Event('error');
    Object.defineProperty(event, 'error', { value: error });
    this.dispatchEvent(event);
  }
}

const speechWindow = window as unknown as Record<string, unknown>;
const track = { stop: jest.fn() };
const stream = { getTracks: () => [track] } as unknown as MediaStream;
const getUserMedia = jest.fn();

const recognition = () => FakeRecognition.last as FakeRecognition;

const setup = () => {
  const onTranscript = jest.fn();
  const view = renderHook(() => useSpeechDictation({ onTranscript }));
  return { ...view, onTranscript };
};

/**
 * Stops, then lets the browser deliver its last words and end the session,
 * as Chrome does after `stop()`
 */
const stopAndEnd = async (
  result: ReturnType<typeof setup>['result'],
  lastWords?: string
): Promise<string | null> => {
  let pending: Promise<string | null> = Promise.resolve('');
  act(() => {
    pending = result.current.stop();
  });
  expect(result.current.status).toBe(DictationStatus.STOPPING);
  act(() => {
    if (lastWords) recognition().say(lastWords);
    recognition().dispatchEvent(new Event('end'));
  });
  let transcript: string | null = '';
  await act(async () => {
    transcript = await pending;
  });
  return transcript;
};

const startRecording = async (
  result: ReturnType<typeof setup>['result']
): Promise<void> => {
  await act(async () => {
    await result.current.start();
  });
};

beforeEach(() => {
  localStorage.clear();
  speechWindow.webkitSpeechRecognition = FakeRecognition;
  FakeRecognition.last = null;
  FakeRecognition.failStart = false;
  FakeRecognition.failStop = false;
  track.stop.mockClear();
  getUserMedia.mockReset().mockResolvedValue(stream);
  Object.defineProperty(navigator, 'mediaDevices', {
    configurable: true,
    value: { getUserMedia },
  });
});

afterEach(() => {
  delete speechWindow.webkitSpeechRecognition;
});

describe('useSpeechDictation', () => {
  it('is unsupported without the API', () => {
    delete speechWindow.webkitSpeechRecognition;
    const { result } = setup();
    expect(result.current.status).toBe(DictationStatus.UNSUPPORTED);
    return act(async () => {
      await result.current.start();
      expect(getUserMedia).not.toHaveBeenCalled();
    });
  });

  it('records in pt-BR and hands the transcript over on stop', async () => {
    const { result, onTranscript } = setup();
    expect(result.current.status).toBe(DictationStatus.IDLE);
    await startRecording(result);

    expect(getUserMedia).toHaveBeenCalledWith({ audio: true });
    expect(result.current.status).toBe(DictationStatus.RECORDING);
    expect(result.current.stream).toBe(stream);
    expect(recognition().lang).toBe('pt-BR');
    expect(recognition().continuous).toBe(true);

    act(() => recognition().say('Crie uma atividade'));
    const transcript = await stopAndEnd(result);

    expect(transcript).toBe('Crie uma atividade');
    expect(onTranscript).toHaveBeenCalledWith('Crie uma atividade');
    expect(result.current.status).toBe(DictationStatus.IDLE);
    expect(result.current.stream).toBeNull();
    expect(track.stop).toHaveBeenCalled();
    // Ended by stop(), never aborted
    expect(recognition().stop).toHaveBeenCalled();
    expect(recognition().abort).not.toHaveBeenCalled();
  });

  it('waits for the last words the browser delivers after stop', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    // Nothing arrived while speaking: the browser sends it only after stop()
    let pending: Promise<string | null> = Promise.resolve('');
    act(() => {
      pending = result.current.stop();
    });
    expect(recognition().stop).toHaveBeenCalled();
    expect(recognition().abort).not.toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalled();
    expect(result.current.stream).toBeNull();
    expect(onTranscript).not.toHaveBeenCalled();

    act(() => recognition().say('Crie uma atividade sobre ecologia'));
    act(() => {
      recognition().dispatchEvent(new Event('end'));
    });
    await expect(pending).resolves.toBe('Crie uma atividade sobre ecologia');
    expect(onTranscript).toHaveBeenCalledWith(
      'Crie uma atividade sobre ecologia'
    );
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('gives up waiting when the browser never ends', async () => {
    jest.useFakeTimers();
    const { result, onTranscript } = setup();
    await startRecording(result);
    act(() => recognition().say('Crie'));
    let pending: Promise<string | null> = Promise.resolve('');
    act(() => {
      pending = result.current.stop();
    });
    act(() => {
      jest.advanceTimersByTime(3000);
    });
    await expect(pending).resolves.toBe('Crie');
    expect(onTranscript).toHaveBeenCalledWith('Crie');
    expect(recognition().abort).toHaveBeenCalled();
    expect(result.current.status).toBe(DictationStatus.IDLE);
    jest.useRealTimers();
  });

  it('finishes at once when the browser cannot stop', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    act(() => recognition().say('Crie'));
    FakeRecognition.failStop = true;
    let transcript: string | null = '';
    await act(async () => {
      transcript = await result.current.stop();
    });
    expect(transcript).toBe('Crie');
    expect(onTranscript).toHaveBeenCalledWith('Crie');
  });

  it('stops once however often it is asked', async () => {
    const { result } = setup();
    await startRecording(result);
    let first: Promise<string | null> = Promise.resolve('');
    let second: Promise<string | null> = Promise.resolve('');
    act(() => {
      first = result.current.stop();
      second = result.current.stop();
    });
    expect(second).toBe(first);
    expect(recognition().stop).toHaveBeenCalledTimes(1);
    act(() => {
      recognition().dispatchEvent(new Event('end'));
    });
    await expect(first).resolves.toBe('');
  });

  it('has nothing to stop when not recording', async () => {
    const { result } = setup();
    await expect(result.current.stop()).resolves.toBe('');
  });

  it('throws the last words away on a cancel while stopping', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    act(() => recognition().say('Crie'));
    let pending: Promise<string | null> = Promise.resolve('');
    act(() => {
      pending = result.current.stop();
    });
    act(() => result.current.cancel());
    // Cancelled, which is not the same as nothing heard
    await expect(pending).resolves.toBeNull();
    expect(recognition().abort).toHaveBeenCalled();
    expect(onTranscript).not.toHaveBeenCalled();
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('keeps listening across the sessions the browser ends', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    act(() => recognition().say('Crie uma atividade'));
    act(() => {
      recognition().dispatchEvent(new Event('end'));
    });
    expect(recognition().start).toHaveBeenCalledTimes(2);
    act(() => recognition().say('sobre frações'));
    await stopAndEnd(result);
    expect(onTranscript).toHaveBeenCalledWith(
      'Crie uma atividade sobre frações'
    );
  });

  it('finishes when the browser cannot start again', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    act(() => recognition().say('Crie'));
    FakeRecognition.failStart = true;
    act(() => {
      recognition().dispatchEvent(new Event('end'));
    });
    expect(onTranscript).toHaveBeenCalledWith('Crie');
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('throws the transcript away on cancel', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    act(() => recognition().say('Não serve'));
    act(() => result.current.cancel());
    expect(onTranscript).not.toHaveBeenCalled();
    expect(track.stop).toHaveBeenCalled();
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('calls nothing when nothing was heard', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    await expect(stopAndEnd(result)).resolves.toBe('');
    expect(onTranscript).not.toHaveBeenCalled();
  });

  it('is denied when the microphone is blocked', async () => {
    getUserMedia.mockRejectedValue(new DOMException('x', 'NotAllowedError'));
    const { result } = setup();
    await startRecording(result);
    expect(result.current.status).toBe(DictationStatus.DENIED);
  });

  it('goes back to idle when the microphone is missing', async () => {
    getUserMedia.mockRejectedValue(new DOMException('x', 'NotFoundError'));
    const { result } = setup();
    await startRecording(result);
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('is denied when the recognition is not allowed', async () => {
    const { result } = setup();
    await startRecording(result);
    act(() => recognition().fail('not-allowed'));
    expect(result.current.status).toBe(DictationStatus.DENIED);
    expect(track.stop).toHaveBeenCalled();
  });

  it('ignores a silence and finishes on other errors', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    act(() => recognition().fail('no-speech'));
    expect(result.current.status).toBe(DictationStatus.RECORDING);
    act(() => recognition().say('Crie'));
    act(() => recognition().fail('network'));
    // Ends the recognition, keeping what was heard
    expect(result.current.status).toBe(DictationStatus.STOPPING);
    act(() => {
      recognition().dispatchEvent(new Event('end'));
    });
    expect(onTranscript).toHaveBeenCalledWith('Crie');
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('hides the microphone for good when the browser cannot transcribe', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    act(() => recognition().fail('network'));
    expect(result.current.status).toBe(DictationStatus.UNAVAILABLE);
    expect(track.stop).toHaveBeenCalled();
    expect(onTranscript).not.toHaveBeenCalled();

    // The next screen knows it from the start
    const next = setup();
    expect(next.result.current.status).toBe(DictationStatus.UNSUPPORTED);
  });

  it('keeps the microphone when the network drops later on', async () => {
    const now = jest.spyOn(Date, 'now').mockReturnValue(0);
    const { result } = setup();
    await startRecording(result);
    now.mockReturnValue(10_000);
    act(() => recognition().fail('network'));
    act(() => {
      recognition().dispatchEvent(new Event('end'));
    });
    expect(result.current.status).toBe(DictationStatus.IDLE);
    expect(setup().result.current.status).toBe(DictationStatus.IDLE);
    now.mockRestore();
  });

  it('ignores the events of a released recognition', async () => {
    const { result, onTranscript } = setup();
    await startRecording(result);
    const old = recognition();
    act(() => result.current.cancel());
    act(() => {
      old.say('tarde demais');
      old.fail('not-allowed');
      old.dispatchEvent(new Event('end'));
    });
    expect(onTranscript).not.toHaveBeenCalled();
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('goes back to idle when the recognition will not start', async () => {
    FakeRecognition.failStart = true;
    const { result } = setup();
    await startRecording(result);
    expect(result.current.status).toBe(DictationStatus.IDLE);
    expect(track.stop).toHaveBeenCalled();
  });

  it('drops a permission answered after a cancel', async () => {
    let grant: (value: MediaStream) => void = () => {};
    getUserMedia.mockReturnValue(
      new Promise<MediaStream>((resolve) => {
        grant = resolve;
      })
    );
    const { result } = setup();
    let starting: Promise<void> = Promise.resolve();
    act(() => {
      starting = result.current.start();
    });
    expect(result.current.status).toBe(DictationStatus.REQUESTING);
    act(() => result.current.cancel());
    await act(async () => {
      grant(stream);
      await starting;
    });
    expect(track.stop).toHaveBeenCalled();
    expect(FakeRecognition.last).toBeNull();
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('drops a refusal answered after a cancel', async () => {
    let refuse: (error: unknown) => void = () => {};
    getUserMedia.mockReturnValue(
      new Promise<MediaStream>((_, reject) => {
        refuse = reject;
      })
    );
    const { result } = setup();
    let starting: Promise<void> = Promise.resolve();
    act(() => {
      starting = result.current.start();
    });
    act(() => result.current.cancel());
    await act(async () => {
      refuse(new DOMException('x', 'NotAllowedError'));
      await starting;
    });
    expect(result.current.status).toBe(DictationStatus.IDLE);
  });

  it('does not start twice while recording', async () => {
    const { result } = setup();
    await startRecording(result);
    await startRecording(result);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('releases the microphone when the page is left or on unmount', async () => {
    const { result, unmount } = setup();
    await startRecording(result);
    act(() => {
      window.dispatchEvent(new Event('pagehide'));
    });
    expect(track.stop).toHaveBeenCalledTimes(1);
    expect(result.current.status).toBe(DictationStatus.IDLE);

    await startRecording(result);
    unmount();
    expect(track.stop).toHaveBeenCalledTimes(2);
    expect(recognition().abort).toHaveBeenCalled();
  });
});
