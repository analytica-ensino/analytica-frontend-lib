import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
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

/** What the screen reader hears while dictating */
const DICTATION_ANNOUNCEMENTS: Partial<Record<DictationStatus, string>> = {
  [DictationStatus.RECORDING]: 'Gravando áudio',
  [DictationStatus.STOPPING]: 'Transcrevendo o áudio',
};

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
   * The text, when the host fills it too (suggestion chips, AE-3409); left
   * out, the input keeps its own
   */
  value?: string;
  /** Every change of the text, typed, dictated or sent */
  onValueChange?: (value: string) => void;
  /**
   * Shown instead of the send button while the field is empty (AE-3409);
   * the send button comes back with the first letter. The dictation's
   * microphone takes this place when `dictation` is on and available
   */
  idleAction?: ReactNode;
  /**
   * Voice dictation (AE-3411): the microphone takes the send button's place
   * while the field is empty. Off by default; hidden where the browser has
   * no speech recognition or cannot transcribe
   */
  dictation?: boolean;
  /**
   * What the text goes to, such as the open conversation: when it changes,
   * a dictation under way is cancelled, and a send waiting for its last words
   * is dropped instead of reaching the new one
   */
  sessionKey?: string;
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
  value: controlledValue,
  onValueChange,
  idleAction,
  dictation = false,
  sessionKey,
}: Readonly<ChatbotInputProps>) {
  const [ownValue, setOwnValue] = useState('');
  const value = controlledValue ?? ownValue;
  // The text right now, for the transcript that arrives after a render
  const valueRef = useRef(value);
  valueRef.current = value;
  const setValue = useCallback(
    (next: string) => {
      valueRef.current = next;
      if (controlledValue === undefined) setOwnValue(next);
      onValueChange?.(next);
    },
    [controlledValue, onValueChange]
  );

  const textAreaRef = useRef<HTMLTextAreaElement>(null);
  // The transcript lands in the field: focus it once the bar gives way
  const focusFieldRef = useRef(false);
  const speech = useSpeechDictation({
    // Into the field, after what was there, to be edited: never sent alone
    onTranscript: (transcript) => {
      setValue(appendTranscript(valueRef.current, transcript));
      focusFieldRef.current = true;
    },
  });
  const isDictating =
    dictation &&
    (speech.status === DictationStatus.RECORDING ||
      speech.status === DictationStatus.STOPPING);
  const isStopping = speech.status === DictationStatus.STOPPING;

  // Another conversation: what was being dictated for the old one, and a
  // send waiting for its last words, do not follow the person there
  const sessionKeyRef = useRef(sessionKey);
  const { cancel, status } = speech;
  const isBusyRef = useRef(false);
  isBusyRef.current =
    status === DictationStatus.REQUESTING ||
    status === DictationStatus.RECORDING ||
    status === DictationStatus.STOPPING;
  useEffect(() => {
    if (sessionKeyRef.current === sessionKey) return;
    sessionKeyRef.current = sessionKey;
    if (isBusyRef.current) cancel();
  }, [cancel, sessionKey]);

  useEffect(() => {
    if (isDictating || !focusFieldRef.current) return;
    focusFieldRef.current = false;
    textAreaRef.current?.focus();
  }, [isDictating]);

  const isEmpty = value.trim().length === 0;
  const canDictate =
    dictation &&
    !isDictating &&
    !disabled &&
    isEmpty &&
    speech.status !== DictationStatus.UNSUPPORTED &&
    speech.status !== DictationStatus.UNAVAILABLE;
  const showIdleAction =
    !canDictate && Boolean(idleAction) && !disabled && isEmpty;
  // While recording, send is active as in the Figma: it stops, waits for
  // the last words and sends them with what the field holds
  const isSendDisabled = disabled || isStopping || (!isDictating && isEmpty);

  const submit = useCallback(async () => {
    // O botão de enviar não usa `disabled` nem `aria-disabled` (ver o
    // comentário no `<Button>` abaixo), então o clique continua chegando até
    // aqui mesmo com o botão desabilitado — esta guarda é o que impede o
    // envio. Vale também para o Enter no textarea.
    if (isSendDisabled) return;
    let text = value.trim();
    if (isDictating) {
      const typed = valueRef.current;
      const transcript = await speech.stop();
      // Cancelled while the browser finished: by the person or because the
      // conversation changed. Nothing goes out
      if (transcript === null) return;
      text = appendTranscript(typed, transcript);
    }
    if (!text) return;
    onSend(text);
    setValue('');
  }, [isDictating, isSendDisabled, onSend, setValue, speech, value]);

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

  let action: ReactNode = (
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
  );
  if (canDictate) {
    action = <DictationButton status={speech.status} onStart={speech.start} />;
  } else if (showIdleAction) {
    action = idleAction;
  }

  const row = (
    <div
      className={cn(
        'flex items-center gap-2 border-t border-background-200 bg-background p-3',
        isDictating && 'gap-6',
        className
      )}
    >
      {/* `TextArea` wraps its <textarea> in a flex column, so `flex-1`
          needs to live on this outer wrapper — passing it via
          `className` would only affect the inner element. */}
      {isDictating ? (
        <DictationRecordingBar
          stream={speech.stream}
          stopping={isStopping}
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
      {action}
    </div>
  );

  if (!dictation) return row;
  return (
    <div className="flex flex-col gap-2">
      <DictationStatusMessage status={speech.status} />
      {row}
      <Text as="span" aria-live="polite" className="sr-only">
        {DICTATION_ANNOUNCEMENTS[speech.status] ?? ''}
      </Text>
    </div>
  );
}
