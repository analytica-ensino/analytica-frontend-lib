import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { CaretRightIcon } from '@phosphor-icons/react/dist/csr/CaretRight';
import { LightbulbIcon } from '@phosphor-icons/react/dist/csr/Lightbulb';
import Button from '../../Button/Button';
import Chips from '../../Chips/Chips';
import Text from '../../Text/Text';
import ChatbotInput from '../../Chatbot/ChatbotInput';
import {
  AI_ASSISTANT_SEND_BUTTON_CLASSES,
  type AiAssistantComposerState,
} from '../../AiAssistant/AiAssistantPanel';
import { getAiAssistantWeakTopicInsight } from '../../AiAssistant/aiAssistantApi';
import type { BaseApiClient } from '../../../types/api';
import type { ActivityFiltersLabels } from '../../../types/activityFilters';
import type { AiAssistantWeakTopicInsight } from '../../../types/aiAssistant';
import {
  composeActivityPrompt,
  getActivityAssistantPlaceholder,
  getActivityPromptChips,
  type ActivityPromptChip,
} from '../activityAssistant.utils';

export interface ActivityAssistantComposerProps {
  readonly apiClient: BaseApiClient;
  /** What the panel tells its input box */
  readonly state: AiAssistantComposerState;
  /** An exam instead of an activity */
  readonly isExam: boolean;
  /** What is selected in the question filter, when known */
  readonly filterLabels: ActivityFiltersLabels | null;
  /** The subjects selected, so the insight is about one of them */
  readonly subjectIds: string[];
  /** A button of the host's, shown while the prompt is empty */
  readonly voiceButton?: ReactNode;
  /**
   * Voice dictation in the prompt (AE-3411): the microphone, the recording
   * bar and the transcript into the prompt, never sent alone
   */
  readonly dictation?: boolean;
}

/**
 * The input box of the assistant in "Criar atividade" (Figma, AE-3409): the
 * insight card, the prompt and the suggestion chips. The chips, the filter
 * and the insight write the prompt of a new conversation, which stays
 * editable: once the person types, nothing overwrites it.
 */
export const ActivityAssistantComposer = ({
  apiClient,
  state,
  isExam,
  filterLabels,
  subjectIds,
  voiceButton,
  dictation = false,
}: ActivityAssistantComposerProps) => {
  const { disabled, isNewConversation, send } = state;
  const year = useMemo(() => new Date().getFullYear(), []);
  const chipOptions = useMemo(() => getActivityPromptChips(year), [year]);
  const [chips, setChips] = useState<ActivityPromptChip[]>([]);
  const [topic, setTopic] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [insight, setInsight] = useState<AiAssistantWeakTopicInsight | null>(
    null
  );

  const composed = useMemo(
    () =>
      composeActivityPrompt({
        isExam,
        labels: filterLabels,
        chips,
        year,
        topic,
      }),
    [isExam, filterLabels, chips, year, topic]
  );

  // What was already selected when the panel opened is not news: the prompt
  // starts empty, and only what the person picks from now on writes it
  const composedRef = useRef(composed);
  useEffect(() => {
    const previous = composedRef.current;
    if (previous === composed) return;
    composedRef.current = composed;
    if (!isNewConversation) return;
    setPrompt((current) =>
      current.trim() === '' || current === previous ? composed : current
    );
  }, [composed, isNewConversation]);

  const subjectsKey = subjectIds.join(',');
  useEffect(() => {
    if (!isNewConversation) return undefined;
    let current = true;
    getAiAssistantWeakTopicInsight(
      apiClient,
      subjectsKey ? subjectsKey.split(',') : []
    )
      .then((found) => {
        if (current) setInsight(found);
      })
      .catch(() => {
        // No card: the assistant works without it
        if (current) setInsight(null);
      });
    return () => {
      current = false;
    };
  }, [apiClient, isNewConversation, subjectsKey]);

  const toggleChip = (chip: ActivityPromptChip) =>
    setChips((current) =>
      current.includes(chip)
        ? current.filter((value) => value !== chip)
        : [...current, chip]
    );

  const showInsight =
    isNewConversation && insight !== null && prompt.trim() === '';

  return (
    <div className="flex flex-col gap-3 pb-3">
      {showInsight && (
        <Button
          variant="raw"
          data-testid="activity-assistant-insight"
          disabled={disabled}
          onClick={() => setTopic(insight.topicName)}
          className="flex w-full items-center gap-3 rounded-xl border border-border-100 bg-background p-4 text-left hover:bg-background-50 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <LightbulbIcon
            size={24}
            className="shrink-0 text-warning-500"
            aria-hidden
          />
          <Text size="sm" className="flex-1 text-text-950">
            {insight.text}
          </Text>
          <CaretRightIcon size={18} className="shrink-0" aria-hidden />
        </Button>
      )}
      <ChatbotInput
        value={prompt}
        onValueChange={setPrompt}
        onSend={send}
        disabled={disabled}
        placeholder={getActivityAssistantPlaceholder(isExam)}
        className="border-t-0 px-0 pb-0"
        minHeight={93}
        sendIconWeight="regular"
        sendButtonClassName={AI_ASSISTANT_SEND_BUTTON_CLASSES}
        idleAction={voiceButton}
        dictation={dictation}
        sessionKey={state.conversationKey}
      />
      {isNewConversation && (
        <div
          className="flex flex-wrap gap-2"
          role="group"
          aria-label="Sugestões para o pedido"
        >
          {chipOptions.map((chip) => (
            <Chips
              key={chip.id}
              selected={chips.includes(chip.id)}
              aria-pressed={chips.includes(chip.id)}
              disabled={disabled}
              onClick={() => toggleChip(chip.id)}
            >
              {chip.label}
            </Chips>
          ))}
        </div>
      )}
    </div>
  );
};
