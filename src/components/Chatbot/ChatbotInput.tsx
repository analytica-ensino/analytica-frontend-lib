import { useCallback, useRef, useState, type KeyboardEvent } from 'react';
import { PaperPlaneTiltIcon } from '@phosphor-icons/react';
import Button from '../Button/Button';
import Text from '../Text/Text';
import TextArea from '../TextArea/TextArea';
import { DictationButton } from '../SpeechDictation/DictationButton';
import { DictationStatusMessage } from '../SpeechDictation/DictationStatusMessage';
import { DictationRecordingBar } from '../SpeechDictation/DictationRecordingBar';
import { useSpeechDictation } from '../../hooks/useSpeechDictation';
import { DictationStatus } from '../../types/speechDictation';
import { appendTranscript } from '../../utils/speechDictation';
import { cn } from '../../utils/utils';

const MIN_HEIGHT = 40;
const MAX_HEIGHT = 120;

/**
 * Props for the chatbot text input
 */
export interface ChatbotInputProps {
  onSend: (text: string) => void;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  /** Height of the empty field, in pixels */
  minHeight?: number;
  /** Weight of the send icon; filled by default */
  sendIconWeight?: 'fill' | 'regular';
  /** Extra classes of the send button */
  sendButtonClassName?: string;
  /**
   * Voice dictation (AE-3411): the microphone takes the send button's place
   * while the field is empty. Off by default; hidden where the browser has
   * no speech recognition
   */
  dictation?: boolean;
}

/**
 * Auto-resizing textarea + send button. Enter sends, Shift+Enter creates a
 * new line, as is standard for chat UIs.
 *
 * Uses the library's `<TextArea>` component (design-system compliant)
 * with its built-in `autoResize` — no manual DOM height manipulation.
 */
export default function ChatbotInput({
  onSend,
  disabled = false,
  placeholder = 'Pergunte ao assistente...',
  className,
  minHeight = MIN_HEIGHT,
  sendIconWeight = 'fill',
  sendButtonClassName,
  dictation = false,
}: Readonly<ChatbotInputProps>) {
  const [value, setValue] = useState('');
  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  const speech = useSpeechDictation({
    // Into the field, after what was there, to be edited: never sent alone
    onTranscript: (transcript) => {
      setValue((current) => appendTranscript(current, transcript));
      requestAnimationFrame(() => textAreaRef.current?.focus());
    },
  });
  const isRecording = dictation && speech.status === DictationStatus.RECORDING;
  const showMicrophone =
    dictation &&
    !isRecording &&
    speech.status !== DictationStatus.UNSUPPORTED &&
    speech.status !== DictationStatus.UNAVAILABLE &&
    value.trim().length === 0;

  // While recording, send is active as in the Figma: it stops and sends
  // what the field holds plus what was heard
  const isSendDisabled =
    disabled || (!isRecording && value.trim().length === 0);

  const submit = useCallback(() => {
    // O botão de enviar não usa `disabled` nem `aria-disabled` (ver o
    // comentário no `<Button>` abaixo), então o clique continua chegando até
    // aqui mesmo com o botão desabilitado — esta guarda é o que impede o
    // envio. Vale também para o Enter no textarea.
    if (isSendDisabled) return;
    const text = isRecording
      ? appendTranscript(value, speech.stop())
      : value.trim();
    if (!text) return;
    onSend(text);
    setValue('');
  }, [isRecording, isSendDisabled, onSend, speech, value]);

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLTextAreaElement>) => {
      // Ignore Enter while an IME composition is in progress (e.g. typing
      // Japanese/Chinese), otherwise confirming the composition would
      // submit the message prematurely.
      if (e.nativeEvent.isComposing) return;
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submit();
      }
    },
    [submit]
  );

  const row = (
    <div
      className={cn(
        'flex items-center gap-2 border-t border-background-200 bg-background p-3',
        isRecording && 'gap-6',
        className
      )}
    >
      {/* `TextArea` wraps its <textarea> in a flex column, so `flex-1`
          needs to live on this outer wrapper — passing it via
          `className` would only affect the inner element. */}
      {isRecording ? (
        <DictationRecordingBar
          stream={speech.stream}
          onCancel={speech.cancel}
          onStop={speech.stop}
        />
      ) : (
        <div className="flex-1 min-w-0">
          <TextArea
            ref={textAreaRef}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            autoResize
            minHeight={minHeight}
            aria-label="Mensagem para o assistente"
            className="w-full"
            style={{ maxHeight: MAX_HEIGHT, overflowY: 'auto' }}
          />
        </div>
      )}
      {/* Use the library's `<Button>` with `variant="raw"` (same pattern
          as `ChatbotFab`) so the send action goes through the shared
          component. `raw` keeps custom sizing/shape without inheriting
          the default solid/outline/link classes.

          Acessibilidade (AE-2667): o estado desabilitado vai SÓ no rótulo
          ("Enviar mensagem, desabilitado, botão"). O VoiceOver anuncia
          "escurecido" tanto para o `disabled` nativo quanto para
          `aria-disabled="true"`, então nenhum dos dois pode estar no botão.
          Ele segue focável; quem bloqueia o envio é a guarda do `submit`, e o
          visual vem das variantes `data-[disabled=true]:` (que o Tailwind
          emite depois das `hover:`, então continuam vencendo o hover).

          O ícone é decorativo e vai `aria-hidden`: o rótulo do botão já diz o
          que ele faz, e sem isso o Safari expõe o `<svg>` como um grupo no
          conteúdo do botão — era de onde vinha o "grupo" no fim da leitura. */}
      {showMicrophone ? (
        <DictationButton
          status={speech.status}
          onStart={speech.start}
          disabled={disabled}
        />
      ) : (
        <Button
          variant="raw"
          type="button"
          onClick={submit}
          data-disabled={isSendDisabled}
          aria-label={
            isSendDisabled ? 'Enviar mensagem, desabilitado' : 'Enviar mensagem'
          }
          className={cn(
            'flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full',
            'bg-primary-500 text-white transition-colors',
            'hover:bg-primary-600',
            'data-[disabled=true]:bg-background-200 data-[disabled=true]:text-text-500 data-[disabled=true]:cursor-not-allowed',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-300',
            sendButtonClassName
          )}
        >
          <PaperPlaneTiltIcon
            size={20}
            weight={sendIconWeight}
            aria-hidden="true"
          />
        </Button>
      )}
    </div>
  );

  if (!dictation) return row;
  return (
    <div className="flex flex-col gap-2">
      <DictationStatusMessage status={speech.status} />
      {row}
      <Text as="span" aria-live="polite" className="sr-only">
        {isRecording ? 'Gravando áudio' : ''}
      </Text>
    </div>
  );
}
