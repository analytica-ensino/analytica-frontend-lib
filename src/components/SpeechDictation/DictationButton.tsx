import { MicrophoneIcon } from '@phosphor-icons/react';
import Button from '../Button/Button';
import { DictationStatus } from '../../types/speechDictation';
import { cn } from '../../utils/utils';

export interface DictationButtonProps {
  status: DictationStatus;
  /** Asks for the microphone and starts recording */
  onStart: () => void;
  disabled?: boolean;
  className?: string;
}

/**
 * The microphone of a prompt (AE-3411). Not rendered where the browser has no
 * speech recognition or cannot transcribe, so the field keeps its send
 * button there.
 */
export const DictationButton = ({
  status,
  onStart,
  disabled = false,
  className,
}: Readonly<DictationButtonProps>) => {
  if (
    status === DictationStatus.UNSUPPORTED ||
    status === DictationStatus.UNAVAILABLE
  )
    return null;
  const isRequesting = status === DictationStatus.REQUESTING;
  return (
    <Button
      variant="raw"
      aria-label="Ditar mensagem"
      aria-busy={isRequesting}
      disabled={disabled || isRequesting}
      onClick={onStart}
      className={cn(
        'flex h-11 w-11 shrink-0 items-center justify-center rounded-full',
        'bg-primary-50 text-text-950 transition-colors hover:bg-primary-100',
        'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300',
        'disabled:cursor-not-allowed disabled:opacity-40',
        className
      )}
    >
      <MicrophoneIcon size={18} aria-hidden />
    </Button>
  );
};
