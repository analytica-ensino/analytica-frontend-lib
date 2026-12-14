import { MicrophoneSlashIcon } from '@phosphor-icons/react';
import Text from '../Text/Text';
import { DictationStatus } from '../../types/speechDictation';
import { cn } from '../../utils/utils';

/** What the field says when the dictation cannot be used */
const DICTATION_MESSAGES: Partial<Record<DictationStatus, string>> = {
  [DictationStatus.DENIED]:
    'Não foi possível usar o microfone. Para ditar, libere o acesso nas configurações do site: clique no cadeado ao lado do endereço, permita o microfone e tente de novo.',
  [DictationStatus.UNAVAILABLE]:
    'Este navegador não consegue transcrever o áudio. Para ditar, use o Google Chrome, o Edge ou o Safari; aqui, digite sua mensagem.',
};

export interface DictationStatusMessageProps {
  status: DictationStatus;
  className?: string;
}

/**
 * Explains why the dictation cannot be used (AE-3411): the microphone was
 * blocked (how to allow it in the site's settings) or the browser cannot
 * transcribe. Nothing for the other statuses. The field keeps working by
 * typing.
 */
export const DictationStatusMessage = ({
  status,
  className,
}: Readonly<DictationStatusMessageProps>) => {
  const message = DICTATION_MESSAGES[status];
  if (!message) return null;
  return (
    <div
      role="alert"
      data-testid={`dictation-${status}`}
      className={cn(
        'flex items-start gap-2 rounded-lg bg-warning-background px-3 py-2',
        className
      )}
    >
      <MicrophoneSlashIcon
        size={18}
        aria-hidden
        className="mt-0.5 shrink-0 text-warning-700"
      />
      <Text size="sm" className="text-warning-800">
        {message}
      </Text>
    </div>
  );
};
