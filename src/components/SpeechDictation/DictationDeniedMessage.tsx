import { MicrophoneSlashIcon } from '@phosphor-icons/react';
import Text from '../Text/Text';
import { cn } from '../../utils/utils';

export interface DictationDeniedMessageProps {
  className?: string;
}

/**
 * Shown when the microphone was blocked (AE-3411): how to allow it in the
 * site's settings. The field keeps working by typing.
 */
export const DictationDeniedMessage = ({
  className,
}: Readonly<DictationDeniedMessageProps>) => (
  <div
    role="alert"
    data-testid="dictation-denied"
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
      Não foi possível usar o microfone. Para ditar, libere o acesso nas
      configurações do site: clique no cadeado ao lado do endereço, permita o
      microfone e tente de novo.
    </Text>
  </div>
);
