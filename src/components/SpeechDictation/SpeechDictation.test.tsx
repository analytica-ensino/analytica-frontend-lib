import { act, fireEvent, render, screen } from '@testing-library/react';
import { useStreamSpectrum } from '../../hooks/useStreamSpectrum';
import { DictationStatus } from '../../types/speechDictation';
import { DictationButton } from './DictationButton';
import { DictationStatusMessage } from './DictationStatusMessage';
import { DictationRecordingBar } from './DictationRecordingBar';

jest.mock('../../hooks/useStreamSpectrum', () => ({
  useStreamSpectrum: jest.fn(),
}));

describe('DictationButton', () => {
  it('starts the dictation', () => {
    const onStart = jest.fn();
    render(<DictationButton status={DictationStatus.IDLE} onStart={onStart} />);
    fireEvent.click(screen.getByRole('button', { name: 'Ditar mensagem' }));
    expect(onStart).toHaveBeenCalled();
  });

  it('is busy while the permission is asked', () => {
    render(
      <DictationButton
        status={DictationStatus.REQUESTING}
        onStart={jest.fn()}
      />
    );
    const button = screen.getByRole('button', { name: 'Ditar mensagem' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });

  it.each([DictationStatus.UNSUPPORTED, DictationStatus.UNAVAILABLE])(
    'is not there when %s',
    (status) => {
      render(<DictationButton status={status} onStart={jest.fn()} />);
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
    }
  );
});

describe('DictationRecordingBar', () => {
  it('cancels, stops and draws the waves', () => {
    const onCancel = jest.fn();
    const onStop = jest.fn();
    render(
      <DictationRecordingBar
        stream={null}
        onCancel={onCancel}
        onStop={onStop}
      />
    );
    expect(screen.getAllByTestId('dictation-wave')).toHaveLength(17);
    expect(screen.getByText('Gravando áudio')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar gravação' }));
    fireEvent.click(screen.getByRole('button', { name: 'Parar gravação' }));
    expect(onCancel).toHaveBeenCalled();
    expect(onStop).toHaveBeenCalled();
  });

  it('keeps stop busy while the last words arrive', () => {
    const onCancel = jest.fn();
    render(
      <DictationRecordingBar
        stream={null}
        stopping
        onCancel={onCancel}
        onStop={jest.fn()}
      />
    );
    const stop = screen.getByRole('button', { name: 'Parar gravação' });
    expect(stop).toBeDisabled();
    expect(stop).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByText('Transcrevendo o áudio')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar gravação' }));
    expect(onCancel).toHaveBeenCalled();
  });

  it('moves the waves with the volume', () => {
    render(
      <DictationRecordingBar
        stream={null}
        onCancel={jest.fn()}
        onStop={jest.fn()}
      />
    );
    const [, active, options] = jest
      .mocked(useStreamSpectrum)
      .mock.calls.at(-1)!;
    expect(active).toBe(true);
    // A value past the last wave is ignored
    act(() => options.onFrame([1, ...Array<number>(17).fill(0)]));
    const waves = screen.getAllByTestId('dictation-wave');
    expect(waves[0].style.transform).toBe('scaleY(1)');
    expect(waves[1].style.transform).toBe('scaleY(0.3)');
  });
});

describe('DictationStatusMessage', () => {
  it('explains how to allow the microphone', () => {
    render(<DictationStatusMessage status={DictationStatus.DENIED} />);
    expect(screen.getByTestId('dictation-denied')).toHaveTextContent(
      'configurações do site'
    );
  });

  it('says the browser cannot transcribe', () => {
    render(<DictationStatusMessage status={DictationStatus.UNAVAILABLE} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Este navegador não consegue transcrever'
    );
  });

  it('says nothing otherwise', () => {
    render(<DictationStatusMessage status={DictationStatus.IDLE} />);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
