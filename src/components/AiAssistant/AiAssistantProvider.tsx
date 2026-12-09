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
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantConversation,
  type AiAssistantFeedback,
  type AiAssistantMessage,
  type AiAssistantSendError,
  type AiAssistantUsage,
} from '../../types/aiAssistant';
import {
  deleteAiAssistantConversation,
  getAiAssistantConversation,
  getAiAssistantUsage,
  linkAiAssistantActionPlan,
  listAiAssistantConversations,
  rateAiAssistantAnswer,
  sendAiAssistantQuestion,
  toAiAssistantSendError,
} from './aiAssistantApi';

/** Everything the panel reads and does */
export interface AiAssistantContextValue {
  apiClient: BaseApiClient;
  isOpen: boolean;
  showHistory: boolean;
  conversationId: string | null;
  messages: AiAssistantMessage[];
  isSending: boolean;
  isLoadingConversation: boolean;
  usage: AiAssistantUsage | null;
  /** The last refusal of a question by a monthly limit */
  limitError: AiAssistantSendError | null;
  conversations: AiAssistantConversation[];
  isLoadingConversations: boolean;
  search: string;
  open: () => void;
  close: () => void;
  toggleHistory: () => void;
  startNewConversation: () => void;
  openConversation: (conversationId: string) => Promise<void>;
  send: (question: string) => Promise<void>;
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
  children,
}: Readonly<AiAssistantProviderProps>) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [conversationId, setConversationId] = useState<string | null>(null);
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

  const refreshConversations = useCallback(async (text: string) => {
    setIsLoadingConversations(true);
    try {
      setConversations(
        await listAiAssistantConversations(apiRef.current, text)
      );
    } catch {
      setConversations([]);
    } finally {
      setIsLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) refreshUsage();
  }, [isOpen, refreshUsage]);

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
    setIsOpen(true);
    setConversationId(id);
    setMessages([]);
    setIsLoadingConversation(true);
    try {
      const loaded = await getAiAssistantConversation(apiRef.current, id);
      if (view === viewRef.current) setMessages(loaded);
    } catch {
      if (view === viewRef.current) setConversationId(null);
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
    setConversationId(null);
    setMessages([]);
    // A load still on its way no longer ends the spinner: this does
    setIsLoadingConversation(false);
  }, []);

  /**
   * Ask a question. `restore` is what the pending question stands for (the
   * failed pair a retry took off the screen): it comes back when the question
   * is refused by a limit, so the person keeps what they tried to send.
   */
  const submit = useCallback(
    async (question: string, restore: AiAssistantMessage[] = []) => {
      const text = question.trim();
      if (!text || isSending) return;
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
      };
      const view = viewRef.current;
      setMessages((current) => [...current, pending]);
      setIsSending(true);
      try {
        const exchange = await sendAiAssistantQuestion(
          apiRef.current,
          text,
          conversationId
        );
        setUsage(exchange.usage);
        setLimitError(null);
        if (showHistory) refreshConversations(search);
        // The person left for another conversation: the answer stays saved
        // in its own, and only the month's usage is news here
        if (view !== viewRef.current) return;
        setConversationId(exchange.conversationId);
        setMessages((current) => [
          ...current.filter((message) => message.id !== pending.id),
          exchange.question,
          exchange.answer,
        ]);
      } catch (error) {
        const refusal = toAiAssistantSendError(error);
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
    [conversationId, isSending, refreshConversations, search, showHistory]
  );

  const send = useCallback((question: string) => submit(question), [submit]);

  const retry = useCallback(
    async (answerId: string) => {
      const index = messages.findIndex((m) => m.id === answerId);
      const question = messages
        .slice(0, Math.max(index, 0))
        .reverse()
        .find((m) => m.role === AI_ASSISTANT_ROLE.USER);
      if (index < 0 || !question || isSending) return;
      // The failed pair leaves the screen and the question comes back at the
      // end, so the conversation reads as one question and its answer. A
      // reopened conversation still lists the failed pair: the backend keeps it
      const dropped = new Set([answerId, question.id]);
      setMessages((current) => current.filter((m) => !dropped.has(m.id)));
      await submit(question.content, [question, messages[index]]);
    },
    [isSending, messages, submit]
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
      isOpen,
      showHistory,
      conversationId,
      messages,
      isSending,
      isLoadingConversation,
      usage,
      limitError,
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
      isOpen,
      showHistory,
      conversationId,
      messages,
      isSending,
      isLoadingConversation,
      usage,
      limitError,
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
