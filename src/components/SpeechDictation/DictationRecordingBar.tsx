import { useRef } from 'react';
import { CaretLeftIcon, StopIcon, WaveformIcon } from '@phosphor-icons/react';
import Button from '../Button/Button';
import Text from '../Text/Text';
import { useStreamSpectrum } from '../../hooks/useStreamSpectrum';
import { cn } from '../../utils/utils';

/** How many wave icons the bar draws, as in the Figma */
const WAVE_COUNT = 17;
/** The height of a wave in silence, so the bar never looks empty */
const WAVE_MIN_SCALE = 0.3;

const BAR_BUTTON_CLASSES = 'h-9 w-9 shrink-0 p-0';

export interface DictationRecordingBarProps {
  /** The microphone, whose volume moves the waves */
  stream: MediaStream | null;
  /** Throws the recording away */
  onCancel: () => void;
  /** Stops and puts the transcript in the field */
  onStop: () => void;
  /**
   * Stopped, waiting for the browser's last words: stop is busy, cancel
   * still throws it all away
   */
  stopping?: boolean;
  className?: string;
}

/**
 * The recording bar of the dictation (AE-3411): cancel on the left, waves
 * that follow the microphone's volume, stop on the right. Takes the field's
 * place while recording.
 */
export const DictationRecordingBar = ({
  stream,
  onCancel,
  onStop,
  stopping = false,
  className,
}: Readonly<DictationRecordingBarProps>) => {
  const wavesRef = useRef<(HTMLSpanElement | null)[]>([]);

  // Writes straight to the DOM: no re-render 60 times a second
  useStreamSpectrum(stream, true, {
    barCount: WAVE_COUNT,
    onFrame: (values) => {
      values.forEach((value, index) => {
        const wave = wavesRef.current[index];
        if (wave) {
          wave.style.transform = `scaleY(${WAVE_MIN_SCALE + (1 - WAVE_MIN_SCALE) * value})`;
        }
      });
    },
  });

  return (
    <div
      data-testid="dictation-recording-bar"
      className={cn(
        'flex h-11 min-w-0 flex-1 items-center justify-between gap-1 rounded-full bg-background-100 px-1',
        className
      )}
    >
      <Button
        variant="outline"
        action="primary"
        aria-label="Cancelar gravação"
        onClick={onCancel}
        className={BAR_BUTTON_CLASSES}
      >
        <CaretLeftIcon size={16} aria-hidden />
      </Button>
      <Text as="span" className="sr-only">
        {stopping ? 'Transcrevendo o áudio' : 'Gravando áudio'}
      </Text>
      <span
        aria-hidden
        className="flex min-w-0 flex-1 items-center justify-center overflow-hidden text-text-900"
      >
        {Array.from({ length: WAVE_COUNT }, (_, index) => (
          <span
            key={index}
            ref={(node) => {
              wavesRef.current[index] = node;
            }}
            data-testid="dictation-wave"
            className="flex shrink-0 transition-transform duration-75"
            style={{ transform: `scaleY(${WAVE_MIN_SCALE})` }}
          >
            <WaveformIcon size={32} />
          </span>
        ))}
      </span>
      <Button
        variant="outline"
        action="primary"
        aria-label="Parar gravação"
        aria-busy={stopping}
        disabled={stopping}
        onClick={onStop}
        className={BAR_BUTTON_CLASSES}
      >
        <StopIcon size={16} weight="fill" aria-hidden />
      </Button>
    </div>
  );
};
