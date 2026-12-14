import { useState } from 'react';
import { ArrowCounterClockwiseIcon } from '@phosphor-icons/react/dist/csr/ArrowCounterClockwise';
import { CaretDownIcon } from '@phosphor-icons/react/dist/csr/CaretDown';
import { CaretUpIcon } from '@phosphor-icons/react/dist/csr/CaretUp';
import { PencilSimpleIcon } from '@phosphor-icons/react/dist/csr/PencilSimple';
import { SealWarningIcon } from '@phosphor-icons/react/dist/csr/SealWarning';
import { SparkleIcon } from '@phosphor-icons/react/dist/csr/Sparkle';
import { StrategyIcon } from '@phosphor-icons/react/dist/csr/Strategy';
import { TargetIcon } from '@phosphor-icons/react/dist/csr/Target';
import { ThumbsDownIcon } from '@phosphor-icons/react/dist/csr/ThumbsDown';
import { ThumbsUpIcon } from '@phosphor-icons/react/dist/csr/ThumbsUp';
import { WarningCircleIcon } from '@phosphor-icons/react/dist/csr/WarningCircle';
import Button from '../Button/Button';
import IconButton from '../IconButton/IconButton';
import Text from '../Text/Text';
import { cn } from '../../utils/utils';
import ChatbotContentRenderer from '../Chatbot/ChatbotContentRenderer';
import {
  AI_ASSISTANT_CONTEXT,
  AI_ASSISTANT_FEEDBACK,
  type AiAssistantContextType,
  type AiAssistantFeedback,
  type AiAssistantSendOptions,
  type AiAssistantMessage,
} from '../../types/aiAssistant';
import {
  formatAiAssistantDataUpdatedAt,
  isAiAssistantAnswerFailed,
} from './aiAssistant.utils';
import {
  AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE,
  AI_ASSISTANT_FAILED_MESSAGE,
} from './aiAssistantApi';
import {
  AiAssistantActivityInsufficientData,
  AiAssistantActivityResult,
  AiAssistantThemeSources,
} from './AiAssistantActivityParts';

export interface AiAssistantAnswerProps {
  message: AiAssistantMessage;
  /**
   * Where it was asked: "Criar atividade" draws what the answer put into the
   * preview and its quick replies (AE-3410). The reports by default.
   */
  context?: AiAssistantContextType;
  /** Sends a quick reply ("Sim", a topic, an adjustment) as the next question */
  onQuickReply?: (text: string, options?: AiAssistantSendOptions) => void;
  /** What the person answered next, once they did: the quick replies are spent */
  reply?: string;
  onRate?: (feedback: AiAssistantFeedback | null) => void;
  /** "Criar plano de ação" / "Editar plano de ação" of the draft card */
  onOpenActionPlan?: (message: AiAssistantMessage) => void;
  /** "Tentar novamente" of an answer that failed */
  onRetry?: () => void;
  /** While another question is on its way, or the month's limit is reached */
  retryDisabled?: boolean;
}

/**
 * Paragraphs, lists and tables of an answer as the Figma draws them: tables
 * with a grey header, white rows, light borders and rounded corners. The
 * renderer's `prose` has no typography plugin behind it, so this is spelled out.
 */
const ANSWER_CONTENT_CLASSES = cn(
  'overflow-x-auto text-md text-text-950',
  '[&_p]:my-3 [&_ul]:my-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-3 [&_ol]:list-decimal [&_ol]:pl-5',
  '[&_table]:my-3 [&_table]:w-full [&_table]:border-separate [&_table]:border-spacing-0',
  '[&_table]:overflow-hidden [&_table]:rounded-xl [&_table]:border [&_table]:border-border-200',
  '[&_th]:bg-background-100 [&_th]:px-2 [&_th]:py-3.5 [&_th]:text-left [&_th]:font-bold [&_th]:text-text-800',
  '[&_td]:border-t [&_td]:border-border-200 [&_td]:bg-background [&_td]:px-2 [&_td]:py-3.5 [&_td]:text-text-800',
  '[&_hr]:my-4 [&_hr]:border-border-200'
);

/** The fixed strip of every answer */
export const AiGeneratedBanner = () => (
  <div className="flex items-center gap-2 rounded-xl bg-info-50 p-2">
    <SparkleIcon size={24} className="shrink-0 text-primary-600" aria-hidden />
    <Text size="sm" className="text-text-900">
      Resposta gerada por IA. Revise as informações antes de usar.
    </Text>
  </div>
);

/**
 * "Não encontrei dados suficientes" as the Figma draws it (Chatbot IA,
 * AE-3399): the warning seal on a red disc beside the title, the explanation
 * under both.
 */
const InsufficientDataNotice = () => (
  <div
    className="flex flex-col gap-2"
    data-testid="ai-assistant-insufficient-data"
  >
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
    <Text size="md" className="text-text-950">
      Ainda não há resultados cadastrados. Tente alterar o período ou verificar
      se as informações já foram publicadas.
    </Text>
  </div>
);

/**
 * An answer that could not be generated, as the Figma draws it (Chatbot IA,
 * AE-3398): a bordered card with the red warning, the reason and "Tentar
 * novamente". No AI strip: nothing here was generated.
 */
const FailedAnswer = ({
  message,
  isActivity,
  onRetry,
  retryDisabled,
}: {
  message: AiAssistantMessage;
  /** "Criar atividade": the activity is what could not be generated */
  isActivity: boolean;
  onRetry?: () => void;
  retryDisabled?: boolean;
}) => (
  <div
    className="flex flex-col gap-6 rounded-xl border border-border-200 p-4"
    role="alert"
    data-testid="ai-assistant-answer-error"
  >
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <WarningCircleIcon
          size={24}
          className="shrink-0 text-error-700"
          aria-hidden
          data-testid="ai-assistant-answer-error-icon"
        />
        <Text size="md" weight="bold" className="text-text-950">
          {isActivity
            ? 'Não foi possível gerar a atividade'
            : 'Não foi possível gerar a resposta'}
        </Text>
      </div>
      <Text size="md" className="text-text-950">
        {message.content ||
          (isActivity
            ? AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE
            : AI_ASSISTANT_FAILED_MESSAGE)}
      </Text>
    </div>
    {onRetry && (
      <Button
        variant="outline"
        size="small"
        className="self-start"
        iconLeft={<ArrowCounterClockwiseIcon size={16} aria-hidden />}
        disabled={retryDisabled}
        onClick={onRetry}
      >
        Tentar novamente
      </Button>
    )}
  </div>
);

/**
 * The draft of an action plan the answer suggests, as the Figma draws it
 * (Chatbot IA, AE-3400): an `info-900` card, the target in `info-500`, the
 * description under the title and an outlined extra-small button with the
 * action plan icon (the pencil once the plan exists). The button uses
 * `info-100` instead of the Figma's `primary-100`: `primary-100` stays light in
 * the dark themes, where `info-900` turns light too (1.1:1), while `info-100`
 * keeps above 5:1 in both.
 */
const ActionPlanCard = ({
  message,
  onOpen,
}: {
  message: AiAssistantMessage;
  onOpen?: (message: AiAssistantMessage) => void;
}) => {
  const draft = message.actionPlanDraft;
  if (!draft) return null;
  const created = Boolean(message.actionPlanId);
  return (
    <div
      className="flex flex-col gap-6 rounded-xl border border-border-100 bg-info-900 p-4"
      data-testid="ai-assistant-plan-card"
    >
      <div className="flex gap-2">
        <TargetIcon
          size={20}
          className="shrink-0 text-info-500"
          aria-hidden
          data-testid="ai-assistant-plan-card-icon"
        />
        <div className="flex min-w-0 flex-col gap-1">
          <Text size="md" weight="bold" className="text-text-50">
            Sugestão de plano de ação
          </Text>
          <Text size="sm" className="whitespace-pre-wrap text-text-50">
            {draft.description}
          </Text>
        </div>
      </div>
      {onOpen && (
        <Button
          variant="outline"
          size="extra-small"
          className="self-end !border-info-100 !text-info-100 hover:!bg-info-800"
          iconLeft={
            created ? (
              <PencilSimpleIcon
                size={12}
                aria-hidden
                data-testid="ai-assistant-plan-edit-icon"
              />
            ) : (
              <StrategyIcon
                size={12}
                aria-hidden
                data-testid="ai-assistant-plan-create-icon"
              />
            )
          }
          onClick={() => onOpen(message)}
        >
          {created ? 'Editar plano de ação' : 'Criar plano de ação'}
        </Button>
      )}
    </div>
  );
};

/** "Fontes e filtros usados" */
const SourcesAccordion = ({ message }: { message: AiAssistantMessage }) => {
  const [open, setOpen] = useState(false);
  if (message.sources.length === 0) return null;
  return (
    <div className="rounded-xl border border-border-100 bg-background p-4">
      <Button
        variant="raw"
        className="flex w-full items-center justify-between"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <Text size="sm" weight="bold" className="text-text-950">
          Fontes e filtros usados
        </Text>
        {open ? (
          <CaretUpIcon size={18} aria-hidden />
        ) : (
          <CaretDownIcon size={18} aria-hidden />
        )}
      </Button>
      {open && (
        <div className="mt-3 flex flex-col gap-3 rounded-lg bg-background-100 p-3">
          {message.sources.map((source, index) => (
            <dl
              key={`${source.tool}-${index}`}
              className="grid grid-cols-1 gap-3 sm:grid-cols-3"
            >
              {[
                ['Relatório', source.label],
                ['Filtros aplicados', source.filtersLabel],
                [
                  'Dados atualizados',
                  formatAiAssistantDataUpdatedAt(source.dataUpdatedAt),
                ],
              ].map(([label, value]) => (
                <div key={label} className="flex min-w-0 flex-col gap-1">
                  <Text as="dt" size="xs" className="text-text-600">
                    {label}
                  </Text>
                  <Text
                    as="dd"
                    size="sm"
                    weight="bold"
                    className="break-words text-text-950"
                  >
                    {value || '—'}
                  </Text>
                </div>
              ))}
            </dl>
          ))}
        </div>
      )}
    </div>
  );
};

/** "Essa resposta foi útil?" */
const Feedback = ({
  value,
  onRate,
}: {
  value: AiAssistantFeedback | null;
  onRate: (feedback: AiAssistantFeedback | null) => void;
}) => {
  const toggle = (feedback: AiAssistantFeedback) =>
    onRate(value === feedback ? null : feedback);
  const helpful = value === AI_ASSISTANT_FEEDBACK.HELPFUL;
  const notHelpful = value === AI_ASSISTANT_FEEDBACK.NOT_HELPFUL;
  return (
    <div className="flex items-center gap-2">
      <Text size="xs" className="text-text-700">
        Essa resposta foi útil?
      </Text>
      <IconButton
        size="sm"
        aria-label="Resposta útil"
        aria-pressed={helpful}
        onClick={() => toggle(AI_ASSISTANT_FEEDBACK.HELPFUL)}
        icon={<ThumbsUpIcon size={18} weight={helpful ? 'fill' : 'regular'} />}
      />
      <IconButton
        size="sm"
        aria-label="Resposta não útil"
        aria-pressed={notHelpful}
        onClick={() => toggle(AI_ASSISTANT_FEEDBACK.NOT_HELPFUL)}
        icon={
          <ThumbsDownIcon size={18} weight={notHelpful ? 'fill' : 'regular'} />
        }
      />
    </div>
  );
};

/**
 * One answer of the assistant: the AI strip, the markdown (tables included),
 * the plan draft, the sources and the rating. A failed answer, live or saved,
 * shows only the error card; one without enough data, its notice. In "Criar
 * atividade" it also shows what it put into the preview and the quick
 * replies, which stay usable until the person answers (AE-3410).
 */
export const AiAssistantAnswer = ({
  message,
  context = AI_ASSISTANT_CONTEXT.REPORTS,
  onQuickReply,
  reply,
  onRate,
  onOpenActionPlan,
  onRetry,
  retryDisabled,
}: Readonly<AiAssistantAnswerProps>) => {
  const isActivity = context === AI_ASSISTANT_CONTEXT.ACTIVITY_CREATE;
  if (isAiAssistantAnswerFailed(message)) {
    return (
      <FailedAnswer
        message={message}
        isActivity={isActivity}
        onRetry={onRetry}
        retryDisabled={retryDisabled}
      />
    );
  }

  const quickReply = { onQuickReply, reply, disabled: retryDisabled };
  const themeSources = message.themeSuggestions?.sources ?? [];
  const renderContent = () => {
    if (!message.insufficientData) {
      return (
        <ChatbotContentRenderer
          content={message.content}
          className={ANSWER_CONTENT_CLASSES}
        />
      );
    }
    if (!isActivity) return <InsufficientDataNotice />;
    return (
      <AiAssistantActivityInsufficientData
        message={message}
        className={ANSWER_CONTENT_CLASSES}
        {...quickReply}
      />
    );
  };

  return (
    <div className="flex flex-col gap-6" data-testid="ai-assistant-answer">
      <AiGeneratedBanner />
      {renderContent()}
      {isActivity && (
        <AiAssistantActivityResult message={message} {...quickReply} />
      )}
      <ActionPlanCard message={message} onOpen={onOpenActionPlan} />
      <hr className="border-border-200" />
      {isActivity && themeSources.length > 0 ? (
        <AiAssistantThemeSources sources={themeSources} />
      ) : (
        <SourcesAccordion message={message} />
      )}
      {onRate && <Feedback value={message.feedback} onRate={onRate} />}
    </div>
  );
};
