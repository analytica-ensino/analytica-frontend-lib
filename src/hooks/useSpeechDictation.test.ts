import { act, renderHook } from '@testing-library/react';
import { DictationStatus } from '../types/speechDictation';
import { useSpeechDictation } from './useSpeechDictation';

class FakeRecognition extends EventTarget {
  static last: FakeRecognition | null = null;
  static failStart = false;
  lang = '';
  continuous = false;
  interimResults = false;
  start = jest.fn(() => {
    if (FakeRecognition.failStart) throw new Error('busy');
  });
  stop = jest.fn();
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
    let transcript = '';
    act(() => {
      transcript = result.current.stop();
    });

    expect(transcript).toBe('Crie uma atividade');
    expect(onTranscript).toHaveBeenCalledWith('Crie uma atividade');
    expect(result.current.status).toBe(DictationStatus.IDLE);
    expect(result.current.stream).toBeNull();
    expect(track.stop).toHaveBeenCalled();
    expect(recognition().abort).toHaveBeenCalled();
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
    act(() => result.current.stop());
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
    act(() => result.current.stop());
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
