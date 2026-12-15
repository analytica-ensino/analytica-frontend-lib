import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type { BaseApiClient } from '../../types/api';
import {
  AI_ASSISTANT_CONTEXT,
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantActivityState,
  type AiAssistantContextType,
  type AiAssistantConversation,
  type AiAssistantFeedback,
  type AiAssistantMessage,
  type AiAssistantSendError,
  type AiAssistantSendOptions,
  type AiAssistantUsage,
} from '../../types/aiAssistant';
import {
  AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE,
  AI_ASSISTANT_FAILED_MESSAGE,
  deleteAiAssistantConversation,
  getAiAssistantConversation,
  getAiAssistantUsage,
  linkAiAssistantActionPlan,
  listAiAssistantConversations,
  rateAiAssistantAnswer,
  sendAiAssistantQuestion,
  toAiAssistantSendError,
} from './aiAssistantApi';
import { withAiAssistantKnowledgeFilters } from './aiAssistant.utils';

/** Everything the panel reads and does */
export interface AiAssistantContextValue {
  apiClient: BaseApiClient;
  /** Where the assistant is used: the reports or "Criar atividade" */
  context: AiAssistantContextType;
  isOpen: boolean;
  showHistory: boolean;
  conversationId: string | null;
  /**
   * Advances whenever another conversation takes the screen, even from an
   * empty one to another, when neither has an id yet (AE-3411)
   */
  conversationSession: number;
  messages: AiAssistantMessage[];
  isSending: boolean;
  isLoadingConversation: boolean;
  usage: AiAssistantUsage | null;
  /** The last refusal of a question by a monthly limit */
  limitError: AiAssistantSendError | null;
  /** Why the screen takes no question now; nothing is sent while it is set */
  blockedReason: string | null;
  conversations: AiAssistantConversation[];
  isLoadingConversations: boolean;
  search: string;
  open: () => void;
  close: () => void;
  toggleHistory: () => void;
  startNewConversation: () => void;
  openConversation: (conversationId: string) => Promise<void>;
  /** Asks a question; `options` carries what goes besides its text */
  send: (question: string, options?: AiAssistantSendOptions) => Promise<void>;
  /** Asks again the question of an answer that failed, in its place */
  retry: (answerId: string) => Promise<void>;
  rate: (
    messageId: string,
    feedback: AiAssistantFeedback | null
  ) => Promise<void>;
  deleteConversation: (conversationId: string) => Promise<void>;
  setSearch: (search: string) => void;
  markPlanCreated: (messageId: string, actionPlanId: string) => Promise<void>;
}

const AiAssistantContext = createContext<AiAssistantContextValue | null>(null);

export interface AiAssistantProviderProps {
  /** The host's API client */
  apiClient: BaseApiClient;
  /** Opens the panel on this conversation ("Ver origem" of a plan) */
  initialConversationId?: string | null;
  /**
   * Where the assistant is used (AE-3409): every question and the history
   * stay in it. Left out, the reports, as the apps asked before AE-3406.
   */
  context?: AiAssistantContextType;
  /**
   * The activity on screen, read when each question of "Criar atividade" is
   * sent: the backend proposes questions over it
   */
  getActivityState?: () => AiAssistantActivityState;
  /**
   * Each answer that arrives, for the screen to apply what it proposes. The
   * answer shows, and the next question can go, only once this settles; it
   * resolves with the answer as it should show (only the questions that
   * really entered the preview), or with nothing to keep it as it came. When
   * it fails, the answer shows without its proposal.
   */
  onAnswer?: (
    answer: AiAssistantMessage
  ) => Promise<AiAssistantMessage | void> | AiAssistantMessage | void;
  /**
   * Why the screen takes no question now (a preview past the assistant's
   * limit): nothing is sent and the panel says so, the screen stays as it is
   */
  blockedReason?: string | null;
  /** The panel opened or closed, for a screen that makes room for it */
  onOpenChange?: (isOpen: boolean) => void;
  children: ReactNode;
}

/** How long the history search waits for the person to stop typing */
const SEARCH_DEBOUNCE_MS = 300;

/**
 * State of the AI assistant panel (AE-3362). Mounted in the app's layout, so
 * the panel, its conversation and the history stay as they are while the
 * person moves between pages.
 */
export const AiAssistantProvider = ({
  apiClient,
  initialConversationId,
  context,
  getActivityState,
  onAnswer,
  onOpenChange,
  blockedReason = null,
  children,
}: Readonly<AiAssistantProviderProps>) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [conversationSession, setConversationSession] = useState(0);
  const [messages, setMessages] = useState<AiAssistantMessage[]>([]);
  const [isSending, setIsSending] = useState(false);
  const [isLoadingConversation, setIsLoadingConversation] = useState(false);
  const [usage, setUsage] = useState<AiAssistantUsage | null>(null);
  const [limitError, setLimitError] = useState<AiAssistantSendError | null>(
    null
  );
  const [conversations, setConversations] = useState<AiAssistantConversation[]>(
    []
  );
  const [isLoadingConversations, setIsLoadingConversations] = useState(false);
  const [search, setSearch] = useState('');
  const apiRef = useRef(apiClient);
  apiRef.current = apiClient;
  const getActivityStateRef = useRef(getActivityState);
  getActivityStateRef.current = getActivityState;
  const onAnswerRef = useRef(onAnswer);
  onAnswerRef.current = onAnswer;
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;
  const failedMessage =
    context === AI_ASSISTANT_CONTEXT.ACTIVITY_CREATE
      ? AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE
      : AI_ASSISTANT_FAILED_MESSAGE;
  // Changes whenever another conversation takes the screen, so an answer that
  // arrives late lands nowhere instead of in the conversation now open
  const viewRef = useRef(0);

  const refreshUsage = useCallback(async () => {
    try {
      setUsage(await getAiAssistantUsage(apiRef.current));
    } catch {
      // The panel works without the counter; the next answer brings it
    }
  }, []);

  const refreshConversations = useCallback(
    async (text: string) => {
      setIsLoadingConversations(true);
      try {
        setConversations(
          await listAiAssistantConversations(apiRef.current, text, context)
        );
      } catch {
        setConversations([]);
      } finally {
        setIsLoadingConversations(false);
      }
    },
    [context]
  );

  useEffect(() => {
    if (isOpen) refreshUsage();
  }, [isOpen, refreshUsage]);

  // Skips the first run: the panel starts closed, nothing changed yet
  const reportedOpenRef = useRef(isOpen);
  useEffect(() => {
    if (reportedOpenRef.current === isOpen) return;
    reportedOpenRef.current = isOpen;
    onOpenChangeRef.current?.(isOpen);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen || !showHistory) return undefined;
    const timer = setTimeout(
      () => refreshConversations(search),
      SEARCH_DEBOUNCE_MS
    );
    return () => clearTimeout(timer);
  }, [isOpen, showHistory, search, refreshConversations]);

  const openConversation = useCallback(async (id: string) => {
    viewRef.current += 1;
    const view = viewRef.current;
    setConversationSession((current) => current + 1);
    setIsOpen(true);
    setConversationId(id);
    setMessages([]);
    setIsLoadingConversation(true);
    try {
      const loaded = await getAiAssistantConversation(apiRef.current, id);
      if (view === viewRef.current) setMessages(loaded);
    } catch {
      if (view === viewRef.current) {
        // It falls back to an empty conversation: another one on screen
        setConversationSession((current) => current + 1);
        setConversationId(null);
      }
    } finally {
      // Another conversation opened meanwhile: its own load ends the spinner
      if (view === viewRef.current) setIsLoadingConversation(false);
    }
  }, []);

  useEffect(() => {
    if (initialConversationId) openConversation(initialConversationId);
  }, [initialConversationId, openConversation]);

  const startNewConversation = useCallback(() => {
    viewRef.current += 1;
    setConversationSession((current) => current + 1);
    setConversationId(null);
    setMessages([]);
    // A load still on its way no longer ends the spinner: this does
    setIsLoadingConversation(false);
  }, []);

  /**
   * The activity on screen for a question; the topics picked replace the
   * subject and topic levels of its filters (AE-3410)
   */
  const readActivityState = useCallback((options: AiAssistantSendOptions) => {
    const state = getActivityStateRef.current?.();
    if (!state || !options.activityFilters) return state;
    return {
      ...state,
      filters: withAiAssistantKnowledgeFilters(
        state.filters,
        options.activityFilters
      ),
    };
  }, []);

  /**
   * Ask a question. `restore` is what the pending question stands for (the
   * failed pair a retry took off the screen): it comes back when the question
   * is refused by a limit, so the person keeps what they tried to send.
   * `options` go with the question, and with a retry of it.
   */
  const submit = useCallback(
    async (
      question: string,
      restore: AiAssistantMessage[] = [],
      options: AiAssistantSendOptions = {}
    ) => {
      const text = question.trim();
      if (!text || isSending || blockedReason) return;
      const pending: AiAssistantMessage = {
        id: `pending-${Date.now()}`,
        role: AI_ASSISTANT_ROLE.USER,
        content: text,
        createdAt: new Date().toISOString(),
        status: AI_ASSISTANT_MESSAGE_STATUS.OK,
        feedback: null,
        sources: [],
        actionPlanDraft: null,
        insufficientData: false,
        actionPlanId: null,
        ...(options.activityFilters && {
          activityFilters: options.activityFilters,
        }),
      };
      const view = viewRef.current;
      setMessages((current) => [...current, pending]);
      setIsSending(true);
      try {
        const exchange = await sendAiAssistantQuestion(
          apiRef.current,
          text,
          conversationId,
          context && {
            context,
            activityState: readActivityState(options),
          }
        );
        setUsage(exchange.usage);
        setLimitError(null);
        if (showHistory) refreshConversations(search);
        // What the person asked for lands on the screen even when they went
        // to another conversation meanwhile: it is saved in its own. Until it
        // has landed, the answer waits and nothing else can be asked, so the
        // next question carries the activity with it (AE-3410)
        let answer = exchange.answer;
        try {
          answer = (await onAnswerRef.current?.(exchange.answer)) ?? answer;
        } catch {
          // The screen could not apply it: nothing is claimed to be in it
          answer = {
            ...exchange.answer,
            appliedActivityProposal: { add: [], replace: [] },
          };
        }
        // The person left for another conversation: the answer stays saved
        // in its own, and only the month's usage is news here
        if (view !== viewRef.current) return;
        setConversationId(exchange.conversationId);
        setMessages((current) => [
          ...current.filter((message) => message.id !== pending.id),
          exchange.question,
          answer,
        ]);
      } catch (error) {
        const refusal = toAiAssistantSendError(error, failedMessage);
        // A monthly limit holds whatever conversation is open
        if (refusal.kind === 'limit') setLimitError(refusal);
        if (view !== viewRef.current) return;
        // The backend saves the attempt before refusing it; the next question
        // (a retry included) goes to that conversation, not to a new one
        if (refusal.conversationId) setConversationId(refusal.conversationId);
        if (refusal.kind === 'limit') {
          setMessages((current) =>
            current.flatMap((message) =>
              message.id === pending.id ? restore : [message]
            )
          );
          return;
        }
        setMessages((current) => [
          ...current,
          {
            ...pending,
            id: `failed-${pending.id}`,
            role: AI_ASSISTANT_ROLE.ASSISTANT,
            content: refusal.message,
            status: AI_ASSISTANT_MESSAGE_STATUS.ERROR,
            failed: true,
          },
        ]);
      } finally {
        setIsSending(false);
      }
    },
    [
      blockedReason,
      context,
      conversationId,
      failedMessage,
      isSending,
      readActivityState,
      refreshConversations,
      search,
      showHistory,
    ]
  );

  const send = useCallback(
    (question: string, options?: AiAssistantSendOptions) =>
      submit(question, [], options),
    [submit]
  );

  const retry = useCallback(
    async (answerId: string) => {
      const index = messages.findIndex((m) => m.id === answerId);
      const question = messages
        .slice(0, Math.max(index, 0))
        .reverse()
        .find((m) => m.role === AI_ASSISTANT_ROLE.USER);
      if (index < 0 || !question || isSending || blockedReason) return;
      // The failed pair leaves the screen and the question comes back at the
      // end, so the conversation reads as one question and its answer. A
      // reopened conversation still lists the failed pair: the backend keeps it
      const dropped = new Set([answerId, question.id]);
      setMessages((current) => current.filter((m) => !dropped.has(m.id)));
      await submit(question.content, [question, messages[index]], {
        activityFilters: question.activityFilters,
      });
    },
    [blockedReason, isSending, messages, submit]
  );

  const rate = useCallback(
    async (messageId: string, feedback: AiAssistantFeedback | null) => {
      const previous =
        messages.find((m) => m.id === messageId)?.feedback ?? null;
      const apply = (value: AiAssistantFeedback | null) =>
        setMessages((current) =>
          current.map((m) =>
            m.id === messageId ? { ...m, feedback: value } : m
          )
        );
      apply(feedback);
      try {
        await rateAiAssistantAnswer(apiRef.current, messageId, feedback);
      } catch {
        apply(previous);
      }
    },
    [messages]
  );

  const deleteConversation = useCallback(
    async (id: string) => {
      await deleteAiAssistantConversation(apiRef.current, id);
      setConversations((current) => current.filter((c) => c.id !== id));
      if (id === conversationId) startNewConversation();
    },
    [conversationId, startNewConversation]
  );

  const markPlanCreated = useCallback(
    async (messageId: string, actionPlanId: string) => {
      setMessages((current) =>
        current.map((m) => (m.id === messageId ? { ...m, actionPlanId } : m))
      );
      try {
        await linkAiAssistantActionPlan(
          apiRef.current,
          messageId,
          actionPlanId
        );
      } catch {
        // The plan exists; only the "Editar" on a reopened conversation is lost
      }
    },
    []
  );

  const value = useMemo<AiAssistantContextValue>(
    () => ({
      apiClient,
      context: context ?? AI_ASSISTANT_CONTEXT.REPORTS,
      isOpen,
      showHistory,
      conversationId,
      conversationSession,
      messages,
      isSending,
      isLoadingConversation,
      usage,
      limitError,
      blockedReason,
      conversations,
      isLoadingConversations,
      search,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      toggleHistory: () => setShowHistory((v) => !v),
      startNewConversation,
      openConversation,
      send,
      retry,
      rate,
      deleteConversation,
      setSearch,
      markPlanCreated,
    }),
    [
      apiClient,
      context,
      isOpen,
      showHistory,
      conversationId,
      conversationSession,
      messages,
      isSending,
      isLoadingConversation,
      usage,
      limitError,
      blockedReason,
      conversations,
      isLoadingConversations,
      search,
      startNewConversation,
      openConversation,
      send,
      retry,
      rate,
      deleteConversation,
      markPlanCreated,
    ]
  );

  return (
    <AiAssistantContext.Provider value={value}>
      {children}
    </AiAssistantContext.Provider>
  );
};

/**
 * The assistant panel's state, from the nearest `AiAssistantProvider`.
 * @returns {AiAssistantContextValue | null} The state, or null outside a provider
 */
export const useAiAssistant = (): AiAssistantContextValue | null =>
  useContext(AiAssistantContext);
