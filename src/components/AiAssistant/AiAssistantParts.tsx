import { useEffect, useState } from 'react';
import {
  BookOpenIcon,
  CaretRightIcon,
  ExamIcon,
  FileTextIcon,
  InfoIcon,
} from '@phosphor-icons/react';
import { AiAssistantIllustration } from '../../assets/icons/AiAssistantIllustration';
import Badge from '../Badge/Badge';
import Button from '../Button/Button';
import ProgressBar from '../ProgressBar/ProgressBar';
import Text from '../Text/Text';
import ChatbotTypingIndicator from '../Chatbot/ChatbotTypingIndicator';
import { cn } from '../../utils/utils';
import type {
  AiAssistantMessage,
  AiAssistantUsage,
} from '../../types/aiAssistant';
import {
  AI_ASSISTANT_LOADING_MESSAGES,
  formatAiAssistantBadge,
  formatAiAssistantDate,
  formatAiAssistantLimitReached,
  formatAiAssistantRemaining,
  getAiAssistantUsageTone,
} from './aiAssistant.utils';

const TONE_BADGE = {
  positive: 'success',
  warning: 'warning',
  error: 'error',
} as const;

const TONE_BAR = {
  positive: 'green',
  warning: 'orange',
  error: 'red',
} as const;

const TONE_TEXT = {
  positive: 'text-success-500',
  warning: 'text-warning-500',
  error: 'text-error-500',
} as const;

/** The person's question, on the right, with its date */
export const AiAssistantQuestion = ({
  message,
}: {
  message: AiAssistantMessage;
}) => (
  <div className="flex flex-col items-end gap-1">
    <div className="max-w-[85%] rounded-2xl rounded-br-none bg-background-100 p-3">
      <Text size="md" className="whitespace-pre-wrap break-words text-text-950">
        {message.content}
      </Text>
    </div>
    <Text size="2xs" className="text-text-600">
      {formatAiAssistantDate(message.createdAt)}
    </Text>
  </div>
);

/** Waiting for the answer: the typing dots and sentences that take turns */
export const AiAssistantLoading = ({
  intervalMs = 2500,
  messages = AI_ASSISTANT_LOADING_MESSAGES,
}: {
  intervalMs?: number;
  /** The sentences, by context ("Procurando questões..." in "Criar atividade") */
  messages?: readonly string[];
}) => {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const timer = setInterval(
      () => setIndex((i) => (i + 1) % messages.length),
      intervalMs
    );
    return () => clearInterval(timer);
  }, [intervalMs, messages.length]);
  return (
    <div className="flex items-center gap-3" data-testid="ai-assistant-loading">
      <ChatbotTypingIndicator />
      <Text size="sm" className="text-text-600">
        {messages[index % messages.length]}
      </Text>
    </div>
  );
};

/** The month's balance on the welcome card */
export const AiAssistantUsageBadge = ({
  usage,
}: {
  usage: AiAssistantUsage;
}) => (
  <Badge
    variant="solid"
    action={TONE_BADGE[getAiAssistantUsageTone(usage)]}
    size="small"
    data-testid="ai-assistant-usage-badge"
  >
    {formatAiAssistantBadge(usage)}
  </Badge>
);

const SUGGESTION_ICONS = [ExamIcon, BookOpenIcon, FileTextIcon];

/** What the assistant is for, under the greeting of the reports */
export const AI_ASSISTANT_WELCOME_DESCRIPTION =
  'Consulte dados, identifique oportunidades e transforme necessidades em ações.';

/** A new conversation: greeting, balance and suggested questions */
export const AiAssistantWelcome = ({
  firstName,
  usage,
  description = AI_ASSISTANT_WELCOME_DESCRIPTION,
  suggestions,
  disabled,
  onSuggestion,
}: {
  firstName: string;
  usage: AiAssistantUsage | null;
  /** The text under the greeting */
  description?: string;
  /** None leaves the card alone ("Criar atividade") */
  suggestions: readonly string[];
  disabled: boolean;
  onSuggestion: (question: string) => void;
}) => (
  <div className="flex h-full flex-col justify-between gap-6">
    <div className="relative flex flex-col gap-4 rounded-xl bg-info-50 p-6">
      <div className="flex items-start justify-between gap-2">
        <AiAssistantIllustration />
        {usage && <AiAssistantUsageBadge usage={usage} />}
      </div>
      <Text as="h2" size="2xl" weight="bold" className="text-text-950">
        {firstName
          ? `Olá, ${firstName}! Como posso ajudar?`
          : 'Como posso ajudar?'}
      </Text>
      <Text size="md" className="text-text-700">
        {description}
      </Text>
    </div>
    {suggestions.length > 0 && (
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:grid-rows-2">
        {suggestions.map((question, index) => {
          const Icon = SUGGESTION_ICONS[index % SUGGESTION_ICONS.length];
          return (
            <Button
              key={question}
              variant="raw"
              disabled={disabled}
              onClick={() => onSuggestion(question)}
              className={cn(
                'flex flex-col items-start gap-3 rounded-xl bg-background-50 p-4 text-left',
                'hover:bg-background-100 disabled:cursor-not-allowed disabled:opacity-60',
                index === 0 && 'sm:row-span-2'
              )}
            >
              <Icon size={20} className="text-primary-600" aria-hidden />
              <span
                className={cn(
                  'flex w-full flex-1 justify-between gap-2',
                  index === 0 ? 'flex-col' : 'items-end'
                )}
              >
                <Text size="sm" weight="bold" className="text-text-950">
                  {question}
                </Text>
                <CaretRightIcon
                  size={18}
                  className="shrink-0 self-end"
                  aria-hidden
                />
              </span>
            </Button>
          );
        })}
      </div>
    )}
  </div>
);

/** The alert above the input: near the limit (orange) or out of it (red) */
export const AiAssistantLimitAlert = ({
  tone,
  message,
}: {
  tone: 'warning' | 'error';
  message: string;
}) => (
  <div
    role="alert"
    data-testid={`ai-assistant-limit-${tone}`}
    className={cn(
      'flex items-center gap-2 rounded-lg px-3 py-2',
      tone === 'warning' ? 'bg-warning-background' : 'bg-error-background'
    )}
  >
    <InfoIcon
      size={18}
      aria-hidden
      className={tone === 'warning' ? 'text-warning-700' : 'text-error-700'}
    />
    <Text
      size="sm"
      className={tone === 'warning' ? 'text-warning-800' : 'text-error-800'}
    >
      {message}
    </Text>
  </div>
);

/** "Uso mensal" at the foot of the history */
export const AiAssistantUsageCard = ({
  usage,
}: {
  usage: AiAssistantUsage;
}) => {
  const tone = getAiAssistantUsageTone(usage);
  return (
    <div
      className="m-3 flex flex-col gap-3 rounded-xl border border-border-100 bg-background p-4"
      data-testid="ai-assistant-usage-card"
    >
      <div className="flex items-center justify-between">
        <Text size="md" weight="medium" className="text-text-950">
          Uso mensal
        </Text>
        <Text size="xs" className="text-text-600">
          <Text as="span" size="xs" color={TONE_TEXT[tone]}>
            {usage.questionsUsed}
          </Text>{' '}
          de {usage.questionsLimit}
        </Text>
      </div>
      <ProgressBar
        value={usage.questionsUsed}
        max={usage.questionsLimit}
        variant={TONE_BAR[tone]}
        size="small"
        decorative
      />
      <Text size="xs" className="text-text-700">
        {usage.questionsRemaining <= 0
          ? formatAiAssistantLimitReached(usage.questionsLimit, usage.renewsAt)
          : formatAiAssistantRemaining(usage.questionsRemaining)}
      </Text>
    </div>
  );
};
