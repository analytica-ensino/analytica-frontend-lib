import { useState } from 'react';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { CaretUpIcon } from '@phosphor-icons/react/dist/csr/CaretUp';
import { CheckCircleIcon } from '@phosphor-icons/react/dist/csr/CheckCircle';
import { SealWarningIcon } from '@phosphor-icons/react/dist/csr/SealWarning';
import Button from '../Button/Button';
import Chips from '../Chips/Chips';
import Text from '../Text/Text';
import ChatbotContentRenderer from '../Chatbot/ChatbotContentRenderer';
import type {
  AiAssistantMessage,
  AiAssistantThemeOption,
  AiAssistantThemeSource,
} from '../../types/aiAssistant';
import {
  formatAiAssistantDataUpdatedAt,
  formatAiAssistantList,
} from './aiAssistant.utils';

/** The adjustments offered once questions land in the preview (Figma, AE-3410) */
export const AI_ASSISTANT_ADJUSTMENT_REPLIES = [
  'Questões mais difíceis',
  'Trocar questão',
  'Questões com mais contexto',
] as const;

/** The quick reply that accepts the alternative of an answer without enough data */
export const AI_ASSISTANT_ACCEPT_REPLY = 'Sim';

/** The button that sends the topics picked among the suggested ones */
export const AI_ASSISTANT_THEMES_BUTTON = 'Crie com temas selecionados';

/**
 * The question sent for the topics picked (AE-3410): the names go along, so
 * the assistant builds on all of them at once.
 * @param {string[]} topics - The topics picked, in the order shown
 * @returns {string} The question
 */
export const buildAiAssistantThemesReply = (topics: string[]): string =>
  `${AI_ASSISTANT_THEMES_BUTTON}: ${formatAiAssistantList(topics)}.`;

/** What every quick reply of an answer shares */
export interface AiAssistantQuickReplyProps {
  /** Sends the reply as the person's next question */
  readonly onQuickReply?: (text: string) => void;
  /** What the person answered next, once they did: the replies are spent */
  readonly reply?: string;
  /** While another question is on its way, or the month's limit is reached */
  readonly disabled?: boolean;
}

/**
 * Whether the quick replies of an answer can still be used
 * @param {AiAssistantQuickReplyProps} props - The answer's reply state
 * @returns {boolean} True while unanswered and nothing is on its way
 */
const canReply = ({
  onQuickReply,
  reply,
  disabled,
}: AiAssistantQuickReplyProps): boolean =>
  Boolean(onQuickReply) && reply === undefined && !disabled;

/**
 * The suggested topics as chips of multiple choice and "Crie com temas
 * selecionados", which sends them together (AE-3410). Once answered, the
 * topics of the reply stay selected.
 */
const ThemePicker = ({
  themes,
  ...quickReply
}: AiAssistantQuickReplyProps & {
  readonly themes: AiAssistantThemeOption[];
}) => {
  const [picked, setPicked] = useState<string[]>([]);
  const { reply } = quickReply;
  const enabled = canReply(quickReply);
  const isPicked = (theme: AiAssistantThemeOption) =>
    reply === undefined
      ? picked.includes(theme.id)
      : reply.includes(theme.text);
  const toggle = (id: string) =>
    setPicked((current) =>
      current.includes(id)
        ? current.filter((value) => value !== id)
        : [...current, id]
    );
  return (
    <div className="flex flex-col gap-4" data-testid="ai-assistant-themes">
      <div className="flex flex-wrap gap-2">
        {themes.map((theme) => (
          <Chips
            key={theme.id}
            selected={isPicked(theme)}
            aria-pressed={isPicked(theme)}
            disabled={!enabled}
            onClick={() => toggle(theme.id)}
          >
            {theme.text}
          </Chips>
        ))}
      </div>
      {enabled && picked.length > 0 && (
        <Button
          variant="outline"
          size="small"
          className="self-end"
          onClick={() =>
            quickReply.onQuickReply?.(
              buildAiAssistantThemesReply(
                themes
                  .filter((theme) => picked.includes(theme.id))
                  .map((theme) => theme.text)
              )
            )
          }
        >
          {AI_ASSISTANT_THEMES_BUTTON}
        </Button>
      )}
    </div>
  );
};

/**
 * "Não encontrei dados suficientes" in "Criar atividade" (Figma, AE-3410):
 * the red seal and the title, then the assistant's own reason, which offers
 * an alternative ("Gostaria de trocar a banca?") or topics to pick from.
 */
export const AiAssistantActivityInsufficientData = ({
  message,
  className,
  ...quickReply
}: AiAssistantQuickReplyProps & {
  readonly message: AiAssistantMessage;
  /** The answer's content classes (paragraphs, lists) */
  readonly className?: string;
}) => {
  const themes = message.themeSuggestions?.themeOptions ?? [];
  // The backend marks no alternative: a reason that ends in a question
  // offers one, and "Sim" takes it
  const offersAlternative =
    themes.length === 0 && message.content.trim().endsWith('?');
  return (
    <div
      className="flex flex-col gap-4"
      data-testid="ai-assistant-insufficient-data"
    >
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-2">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-full bg-error-600 text-white"
            data-testid="ai-assistant-insufficient-data-icon"
          >
            <SealWarningIcon size={16} aria-hidden />
          </span>
          <Text size="md" weight="bold" className="text-text-950">
            Não encontrei dados suficientes
          </Text>
        </div>
        <ChatbotContentRenderer
          content={message.content}
          className={className}
        />
      </div>
      {themes.length > 0 && <ThemePicker themes={themes} {...quickReply} />}
      {offersAlternative && (
        <Button
          variant="outline"
          size="small"
          className="self-end"
          disabled={!canReply(quickReply)}
          onClick={() => quickReply.onQuickReply?.(AI_ASSISTANT_ACCEPT_REPLY)}
        >
          {AI_ASSISTANT_ACCEPT_REPLY}
        </Button>
      )}
    </div>
  );
};

/** The green check and its sentence, as the Figma draws the applied answers */
const ResultTitle = ({ children }: { children: string }) => (
  <div className="flex items-center gap-2">
    <CheckCircleIcon
      size={24}
      weight="fill"
      className="shrink-0 text-success-500"
      aria-hidden
    />
    <Text size="md" weight="bold" className="text-text-950">
      {children}
    </Text>
  </div>
);

/**
 * What an answer put into the preview (AE-3410): the questions added, with
 * the adjustments to ask for next, and the questions swapped.
 */
export const AiAssistantActivityResult = ({
  message,
  ...quickReply
}: AiAssistantQuickReplyProps & { readonly message: AiAssistantMessage }) => {
  const proposal = message.activityProposal;
  const added = proposal?.add.length ?? 0;
  const replaced = proposal?.replace.length ?? 0;
  if (added === 0 && replaced === 0) return null;
  const enabled = canReply(quickReply);
  return (
    <div className="flex flex-col gap-4">
      {added > 0 && (
        <div
          className="flex flex-col gap-4 rounded-xl border border-border-200 p-4"
          data-testid="ai-assistant-activity-added"
        >
          <ResultTitle>
            {added === 1
              ? 'A questão foi adicionada à atividade!'
              : 'As questões foram adicionadas à atividade!'}
          </ResultTitle>
          <Text size="md" className="text-text-950">
            Gostaria de fazer algum ajuste nas questões?
          </Text>
          <div className="flex flex-wrap gap-2">
            {AI_ASSISTANT_ADJUSTMENT_REPLIES.map((text) => (
              <Chips
                key={text}
                selected={quickReply.reply === text}
                aria-pressed={quickReply.reply === text}
                disabled={!enabled}
                onClick={() => quickReply.onQuickReply?.(text)}
              >
                {text}
              </Chips>
            ))}
          </div>
        </div>
      )}
      {replaced > 0 && (
        <div
          className="rounded-xl border border-border-200 p-4"
          data-testid="ai-assistant-activity-replaced"
        >
          <ResultTitle>
            {replaced === 1
              ? 'A questão foi alterada na atividade!'
              : 'As questões foram alteradas na atividade!'}
          </ResultTitle>
        </div>
      )}
    </div>
  );
};

const THEME_SOURCE_COLUMNS = ['Dado', 'Atividade', 'Dados consultados em'];

/**
 * "Fontes usadas" of the suggested topics (Figma, AE-3410): closed at first,
 * one line per topic with the data, the activities it came from and when it
 * was read.
 */
export const AiAssistantThemeSources = ({
  sources,
}: {
  readonly sources: AiAssistantThemeSource[];
}) => {
  const [open, setOpen] = useState(false);
  if (sources.length === 0) return null;
  return (
    <div className="rounded-xl border border-border-100 bg-background p-4">
      <Button
        variant="raw"
        className="flex w-full items-center justify-between"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Text size="sm" weight="bold" className="text-text-950">
          Fontes usadas
        </Text>
        {open ? (
          <CaretUpIcon size={18} aria-hidden />
        ) : (
          <CaretDownIcon size={18} aria-hidden />
        )}
      </Button>
      {open && (
        <div className="mt-3 overflow-x-auto">
          <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-xl border border-border-200 text-left">
            <thead>
              <tr>
                {THEME_SOURCE_COLUMNS.map((column) => (
                  <th
                    key={column}
                    scope="col"
                    className="bg-background-100 px-2 py-3.5"
                  >
                    <Text size="xs" weight="bold" className="text-text-800">
                      {column}
                    </Text>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sources.map((source) => (
                <tr key={`${source.themeId}-${source.className}`}>
                  {[
                    source.data,
                    source.activityTitles.join(', '),
                    formatAiAssistantDataUpdatedAt(source.consultedAt),
                  ].map((value, index) => (
                    <td
                      key={THEME_SOURCE_COLUMNS[index]}
                      className="border-t border-border-200 px-2 py-3.5 align-top"
                    >
                      <Text size="sm" className="break-words text-text-800">
                        {value || '—'}
                      </Text>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
