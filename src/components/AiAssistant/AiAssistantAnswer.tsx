import { useState } from 'react';
import {
  CaretDownIcon,
  CaretUpIcon,
  PencilSimpleIcon,
  PlusCircleIcon,
  SparkleIcon,
  TargetIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  WarningCircleIcon,
} from '@phosphor-icons/react';
import Button from '../Button/Button';
import IconButton from '../IconButton/IconButton';
import Text from '../Text/Text';
import { cn } from '../../utils/utils';
import ChatbotContentRenderer from '../Chatbot/ChatbotContentRenderer';
import {
  AI_ASSISTANT_FEEDBACK,
  type AiAssistantFeedback,
  type AiAssistantMessage,
} from '../../types/aiAssistant';
import { formatAiAssistantDataUpdatedAt } from './aiAssistant.utils';

export interface AiAssistantAnswerProps {
  message: AiAssistantMessage;
  onRate?: (feedback: AiAssistantFeedback | null) => void;
  /** "Criar plano de ação" / "Editar plano de ação" of the draft card */
  onOpenActionPlan?: (message: AiAssistantMessage) => void;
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

/** A state of an answer that is a title and an explanation */
const StateNotice = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <div className="flex gap-3">
    <WarningCircleIcon
      size={24}
      className="shrink-0 text-text-700"
      aria-hidden
    />
    <div className="flex flex-col gap-1">
      <Text size="md" weight="bold" className="text-text-950">
        {title}
      </Text>
      <Text size="sm" className="text-text-700">
        {description}
      </Text>
    </div>
  </div>
);

/** The draft of an action plan the answer suggests */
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
      className="flex flex-col gap-3 rounded-xl bg-primary-950 p-4"
      data-testid="ai-assistant-plan-card"
    >
      <div className="flex items-center gap-2">
        <TargetIcon size={20} className="text-text-50" aria-hidden />
        <Text size="md" weight="bold" className="text-text-50">
          Sugestão de plano de ação
        </Text>
      </div>
      <Text size="sm" className="whitespace-pre-wrap text-text-50">
        {draft.description}
      </Text>
      {onOpen && (
        <Button
          variant="outline"
          size="small"
          className="self-end !border-text-50 !text-text-50 hover:!bg-primary-900"
          iconLeft={
            created ? (
              <PencilSimpleIcon size={16} aria-hidden />
            ) : (
              <PlusCircleIcon size={16} aria-hidden />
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
 * the plan draft, the sources and the rating. A failed answer shows only the
 * error; one without enough data, its notice.
 */
export const AiAssistantAnswer = ({
  message,
  onRate,
  onOpenActionPlan,
}: Readonly<AiAssistantAnswerProps>) => {
  if (message.failed) {
    return (
      <div
        className="flex flex-col gap-3"
        role="alert"
        data-testid="ai-assistant-answer-error"
      >
        <StateNotice
          title="Não foi possível gerar a resposta"
          description={message.content}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6" data-testid="ai-assistant-answer">
      <AiGeneratedBanner />
      {message.insufficientData ? (
        <StateNotice
          title="Não encontrei dados suficientes"
          description="Ainda não há resultados cadastrados. Tente alterar o período ou verificar se as informações já foram publicadas."
        />
      ) : (
        <ChatbotContentRenderer
          content={message.content}
          className={ANSWER_CONTENT_CLASSES}
        />
      )}
      <ActionPlanCard message={message} onOpen={onOpenActionPlan} />
      <hr className="border-border-200" />
      <SourcesAccordion message={message} />
      {onRate && <Feedback value={message.feedback} onRate={onRate} />}
    </div>
  );
};
