import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ListIcon, SparkleIcon, XIcon } from '@phosphor-icons/react';
import { AlertDialog } from '../AlertDialog/AlertDialog';
import Button from '../Button/Button';
import IconButton from '../IconButton/IconButton';
import Search from '../Search/Search';
import Text from '../Text/Text';
import ChatbotInput from '../Chatbot/ChatbotInput';
import ChatbotConversationList from '../Chatbot/ChatbotConversationList';
import { ActionPlanFormModal } from '../ActionPlans/ActionPlanFormModal';
import { buildActionPlanOrigin } from '../ActionPlans/actionPlanOrigin';
import { cn } from '../../utils/utils';
import {
  ACTION_PLAN_ORIGIN_TYPE,
  type ActionPlan,
} from '../../types/actionPlans';
import {
  AI_ASSISTANT_CONTEXT,
  AI_ASSISTANT_LIMIT,
  AI_ASSISTANT_ROLE,
  type AiAssistantMessage,
} from '../../types/aiAssistant';
import { useAiAssistant } from './AiAssistantProvider';
import { AiAssistantAnswer } from './AiAssistantAnswer';
import {
  AiAssistantLimitAlert,
  AiAssistantLoading,
  AiAssistantQuestion,
  AiAssistantUsageCard,
  AiAssistantWelcome,
} from './AiAssistantParts';
import {
  AI_ASSISTANT_ACTIVITY_LOADING_MESSAGES,
  AI_ASSISTANT_LOADING_MESSAGES,
  AI_ASSISTANT_NEAR_LIMIT,
  AI_ASSISTANT_SUGGESTIONS,
  formatAiAssistantDate,
  formatAiAssistantLimitReached,
  formatAiAssistantRemaining,
  getAiAssistantReplies,
  getAiAssistantSourcesSchoolId,
  getFirstName,
} from './aiAssistant.utils';
import { getAiAssistantActionPlan } from './aiAssistantApi';

const HEADER_ICON_BUTTON_CLASSES =
  '!text-white hover:!bg-white/15 hover:!text-white focus-visible:!ring-white/60';

/** The send button of the panel's input, dark as the Figma draws it */
export const AI_ASSISTANT_SEND_BUTTON_CLASSES =
  'h-11 w-11 bg-primary-950 hover:bg-primary-900';

/** What a host's own input box gets from the panel */
export interface AiAssistantComposerState {
  /** Out of questions, refused by a limit or waiting for an answer */
  disabled: boolean;
  /** No question asked yet in the conversation on screen */
  isNewConversation: boolean;
  /**
   * The conversation on screen, for `ChatbotInput`'s `sessionKey`: a voice
   * send still waiting for its last words is dropped when it changes
   * (AE-3411)
   */
  conversationKey?: string;
  /** Asks a question */
  send: (question: string) => void;
}

export interface AiAssistantPanelProps {
  /** The logged-in person, for "Olá, Ana!" */
  userName?: string | null;
  /** A manager picks the plan's responsible; a teacher is the responsible */
  isManager: boolean;
  /**
   * The suggested questions of the profile (the manager's by default); none
   * leaves the welcome card alone
   */
  suggestions?: readonly string[];
  /** The text under the greeting, when the context has its own (AE-3409) */
  welcomeDescription?: string;
  /**
   * The host's own input box instead of the plain one ("Criar atividade":
   * chips, insight and microphone, AE-3409)
   */
  renderComposer?: (state: AiAssistantComposerState) => ReactNode;
  /**
   * The address "Ver origem" of a plan reopens this conversation at; left
   * out, the plan keeps no link
   */
  buildOriginLink?: (conversationId: string) => string;
  /**
   * Voice dictation in the prompt (AE-3411); off by default, so the reports'
   * assistant stays as it is until it opts in
   */
  dictation?: boolean;
  className?: string;
}

/** What the plan modal is open for */
type PlanModalState =
  | { mode: 'create'; message: AiAssistantMessage }
  | { mode: 'edit'; message: AiAssistantMessage; plan: ActionPlan };

/**
 * The AI assistant panel of teachers and managers (AE-3362): docked on the
 * right of the page, with the conversation, the optional history column
 * (☰) and the monthly limits. Reads its state from `AiAssistantProvider`.
 */
export const AiAssistantPanel = ({
  userName,
  isManager,
  suggestions = AI_ASSISTANT_SUGGESTIONS,
  welcomeDescription,
  renderComposer,
  buildOriginLink,
  dictation = false,
  className,
}: Readonly<AiAssistantPanelProps>) => {
  const assistant = useAiAssistant();
  const messages = assistant?.messages;
  const replies = useMemo(
    () => getAiAssistantReplies(messages ?? []),
    [messages]
  );
  const [planModal, setPlanModal] = useState<PlanModalState | null>(null);
  const [toDelete, setToDelete] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const messageCount = assistant?.messages.length ?? 0;
  const isSending = assistant?.isSending ?? false;

  useEffect(() => {
    bottomRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messageCount, isSending]);

  const isOpen = assistant?.isOpen ?? false;
  // Widgets outside this tree (the support bubble) read it to get out of the way
  useEffect(() => {
    if (!isOpen) return undefined;
    const root = document.documentElement;
    root.dataset.aiAssistant = 'open';
    return () => {
      delete root.dataset.aiAssistant;
    };
  }, [isOpen]);

  if (!assistant?.isOpen) return null;
  const { apiClient, usage, limitError, conversationId, showHistory } =
    assistant;
  const conversation = assistant.messages;
  // Not the conversation's id: two new ones in a row have none
  const conversationKey = String(assistant.conversationSession);
  const isActivity = assistant.context === AI_ASSISTANT_CONTEXT.ACTIVITY_CREATE;

  const outOfQuestions =
    (usage !== null && usage.questionsRemaining <= 0) ||
    limitError?.limit === AI_ASSISTANT_LIMIT.USER_QUESTIONS;
  const { blockedReason } = assistant;
  const blocked =
    outOfQuestions || limitError !== null || blockedReason !== null;
  let alert: { tone: 'warning' | 'error'; message: string } | null = null;
  if (limitError?.limit === AI_ASSISTANT_LIMIT.INSTITUTION_TOKENS) {
    alert = { tone: 'error', message: limitError.message };
  } else if (outOfQuestions) {
    alert = {
      tone: 'error',
      message: formatAiAssistantLimitReached(
        usage?.questionsLimit ?? 0,
        usage?.renewsAt ?? limitError?.renewsAt
      ),
    };
  } else if (blockedReason) {
    // The screen's own reason, such as a preview past the assistant's limit
    alert = { tone: 'warning', message: blockedReason };
  } else if (usage && usage.questionsRemaining <= AI_ASSISTANT_NEAR_LIMIT) {
    alert = {
      tone: 'warning',
      message:
        usage.questionsRemaining === 1
          ? 'Você tem mais 1 pergunta neste mês.'
          : formatAiAssistantRemaining(usage.questionsRemaining),
    };
  }

  const openPlan = async (message: AiAssistantMessage) => {
    if (!message.actionPlanId) {
      setPlanModal({ mode: 'create', message });
      return;
    }
    try {
      const plan = await getAiAssistantActionPlan(
        apiClient,
        message.actionPlanId
      );
      setPlanModal({ mode: 'edit', message, plan });
    } catch {
      setPlanModal({ mode: 'create', message });
    }
  };

  const renderPlanModal = () => {
    if (!planModal) return null;
    const common = {
      apiClient,
      isManager,
      onClose: () => setPlanModal(null),
    };
    if (planModal.mode === 'edit') {
      return (
        <ActionPlanFormModal
          {...common}
          mode="edit"
          plan={planModal.plan}
          onSaved={() => setPlanModal(null)}
        />
      );
    }
    const { message } = planModal;
    const draft = message.actionPlanDraft;
    return (
      <ActionPlanFormModal
        {...common}
        mode="create"
        origin={buildActionPlanOrigin({
          type: ACTION_PLAN_ORIGIN_TYPE.ASSISTANT,
          report:
            message.sources.map((source) => source.label).join(', ') ||
            'Assistente de IA',
          filters: message.sources.map((source) => source.filtersLabel),
          indicator: draft?.title,
          link:
            conversationId && buildOriginLink
              ? buildOriginLink(conversationId)
              : null,
        })}
        // The school its sources were read for; with none, a manager of
        // several schools or NREs picks one in the form (AE-3387)
        schoolId={getAiAssistantSourcesSchoolId(message.sources)}
        suggestedTitle={draft?.title}
        suggestedDescription={draft?.description}
        suggestedDeadline={draft?.suggestedDeadline}
        onSaved={(plan) => {
          setPlanModal(null);
          assistant.markPlanCreated(message.id, plan.id);
        }}
      />
    );
  };

  return (
    <aside
      aria-label="Assistente de IA"
      data-testid="ai-assistant-panel"
      className={cn(
        // Docked beside the page on large screens, which shrinks to make room
        // and stays usable (AE-3395); over it on small ones
        'fixed inset-0 z-40 lg:relative lg:inset-auto lg:h-full lg:shrink-0',
        // The history column widens the panel, and the page with it: 747px of
        // chat, plus 404px of history (1151px, two thirds of a 1728px screen)
        showHistory
          ? 'lg:w-[1151px] lg:max-w-[67vw]'
          : 'lg:w-[747px] lg:max-w-[55vw]',
        className
      )}
    >
      <div className="absolute inset-0 flex flex-col overflow-hidden bg-secondary-50 shadow-soft-shadow-3">
        <div className="flex items-center h-[70px] shrink-0 justify-between gap-4 bg-primary-600 px-6">
          <div className="flex items-center gap-4">
            <IconButton
              size="sm"
              aria-label={
                showHistory ? 'Ocultar histórico' : 'Mostrar histórico'
              }
              aria-expanded={showHistory}
              onClick={assistant.toggleHistory}
              icon={<ListIcon size={24} />}
              className={HEADER_ICON_BUTTON_CLASSES}
            />
            <Text size="md" weight="bold" className="text-white">
              Assistente de IA
            </Text>
          </div>
          <IconButton
            size="sm"
            aria-label="Fechar assistente"
            onClick={assistant.close}
            icon={<XIcon size={24} />}
            className={HEADER_ICON_BUTTON_CLASSES}
          />
        </div>

        <div className="flex min-h-0 flex-1">
          {/* The Figma's 24px padding once the column has room for it: on a
              phone it pushed "Nova conversa" past the button's edge */}
          {showHistory && (
            <div className="flex w-[404px] max-w-[45%] shrink-0 flex-col border-r border-border-100 bg-background p-3 sm:p-6">
              <ChatbotConversationList
                className="border-r-0"
                conversations={assistant.conversations.map((c) => ({
                  ...c,
                  createdAt: c.lastMessageAt,
                }))}
                activeConversationId={conversationId}
                isLoading={assistant.isLoadingConversations}
                onSelect={(id) => assistant.openConversation(id)}
                onDelete={setToDelete}
                onStartNew={assistant.startNewConversation}
                newConversationVariant="outline"
                revealDeleteOnHover
                listTitle="Conversas"
                formatItemDate={(value) => formatAiAssistantDate(String(value))}
                // The design system's search (AE-3401): its own clear button
                // instead of the browser's, and no suggestions to drop down
                searchSlot={
                  <Search
                    fullWidth
                    options={[]}
                    showDropdown={false}
                    placeholder="Buscar"
                    aria-label="Buscar conversas"
                    value={assistant.search}
                    onChange={(event) =>
                      assistant.setSearch(event.target.value)
                    }
                    onClear={() => assistant.setSearch('')}
                  />
                }
                footerSlot={usage && <AiAssistantUsageCard usage={usage} />}
              />
            </div>
          )}

          <div className="flex min-w-0 flex-1 flex-col">
            <div
              aria-live="polite"
              aria-relevant="additions"
              className="flex-1 overflow-y-auto p-6"
            >
              {conversation.length === 0 && !assistant.isLoadingConversation ? (
                <AiAssistantWelcome
                  firstName={getFirstName(userName)}
                  usage={usage}
                  description={welcomeDescription}
                  suggestions={suggestions}
                  disabled={blocked || isSending}
                  onSuggestion={(question) => assistant.send(question)}
                />
              ) : (
                <div className="flex flex-col gap-6">
                  {conversation.map((message) =>
                    message.role === AI_ASSISTANT_ROLE.USER ? (
                      <AiAssistantQuestion key={message.id} message={message} />
                    ) : (
                      <AiAssistantAnswer
                        key={message.id}
                        message={message}
                        context={assistant.context}
                        onQuickReply={(text, options) =>
                          assistant.send(text, options)
                        }
                        reply={replies.get(message.id)}
                        onRate={(feedback) =>
                          assistant.rate(message.id, feedback)
                        }
                        onOpenActionPlan={openPlan}
                        onRetry={() => assistant.retry(message.id)}
                        retryDisabled={blocked || isSending}
                      />
                    )
                  )}
                  {isSending && (
                    <AiAssistantLoading
                      messages={
                        isActivity
                          ? AI_ASSISTANT_ACTIVITY_LOADING_MESSAGES
                          : AI_ASSISTANT_LOADING_MESSAGES
                      }
                    />
                  )}
                </div>
              )}
              <div ref={bottomRef} />
            </div>
            <div className="flex flex-col gap-2 border-t border-border-100 bg-background px-4 pt-3">
              {alert && (
                <AiAssistantLimitAlert
                  tone={alert.tone}
                  message={alert.message}
                />
              )}
              {renderComposer ? (
                renderComposer({
                  disabled: blocked || isSending,
                  isNewConversation: conversation.length === 0,
                  conversationKey,
                  send: (text) => assistant.send(text),
                })
              ) : (
                <ChatbotInput
                  onSend={(text) => assistant.send(text)}
                  disabled={blocked || isSending}
                  placeholder="Pergunte sobre dados e resultados..."
                  className="border-t-0 px-0"
                  minHeight={93}
                  sendIconWeight="regular"
                  sendButtonClassName={AI_ASSISTANT_SEND_BUTTON_CLASSES}
                  dictation={dictation}
                  sessionKey={conversationKey}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {renderPlanModal()}
      <AlertDialog
        isOpen={toDelete !== null}
        onChangeOpen={(open) => !open && setToDelete(null)}
        title="Apagar conversa?"
        description="A conversa sai do seu histórico. As perguntas já feitas continuam contando no uso do mês."
        cancelButtonLabel="Cancelar"
        submitButtonLabel="Apagar"
        submitAction="negative"
        onCancel={() => setToDelete(null)}
        onSubmit={() => {
          if (toDelete) assistant.deleteConversation(toDelete);
          setToDelete(null);
        }}
      />
    </aside>
  );
};

export interface AiAssistantButtonProps {
  className?: string;
  /** The text; "Criar com IA" beside the title of "Criar atividade" (AE-3409) */
  label?: string;
  /** Medium (40px) beside the report's actions; small in a header */
  size?: 'small' | 'medium';
}

/**
 * "✨ Assistente": opens the panel. Hidden while the panel is open; the host
 * shows it only with `useModules().hasAiAssistant`. Solid blue (AE-3396), as
 * tall as the report's other actions (40px). The Figma's primary-500 gives
 * white 16px text 3.34:1 on Paraná; primary-700 is the lightest shade that
 * clears WCAG's 4.5:1 (4.97:1).
 */
export const AiAssistantButton = ({
  className,
  label = 'Assistente',
  size = 'medium',
}: Readonly<AiAssistantButtonProps>) => {
  const assistant = useAiAssistant();
  if (!assistant || assistant.isOpen) return null;
  return (
    <Button
      variant="solid-light"
      size={size}
      className={className}
      iconLeft={<SparkleIcon size={18} aria-hidden />}
      onClick={assistant.open}
    >
      {label}
    </Button>
  );
};
