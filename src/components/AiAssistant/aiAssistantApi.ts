import type { BaseApiClient } from '../../types/api';
import type { ActionPlan } from '../../types/actionPlans';
import {
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantConversation,
  type AiAssistantExchange,
  type AiAssistantFeedback,
  type AiAssistantMessage,
  type AiAssistantSendError,
  type AiAssistantUsage,
} from '../../types/aiAssistant';

/** What the panel shows when the backend gives no reason */
export const AI_ASSISTANT_FAILED_MESSAGE =
  'Houve uma instabilidade ao consultar os relatórios. Nenhuma pergunta foi descontada.';

interface Envelope<T> {
  message?: string;
  data: T;
}

/** A message as the backend sends it (`model` for the assistant) */
type ApiMessage = Omit<Partial<AiAssistantMessage>, 'role'> & {
  id: string;
  role: string;
  content: string;
  createdAt: string;
};

/**
 * A backend message as the panel reads it: `model` becomes `assistant` (the
 * role the chatbot components know) and missing fields get their defaults.
 * @param {ApiMessage} message - The message from the API
 * @returns {AiAssistantMessage} The message for the panel
 */
export const toAiAssistantMessage = (
  message: ApiMessage
): AiAssistantMessage => ({
  id: message.id,
  role:
    message.role === 'user'
      ? AI_ASSISTANT_ROLE.USER
      : AI_ASSISTANT_ROLE.ASSISTANT,
  content: message.content,
  createdAt: message.createdAt,
  status: message.status ?? AI_ASSISTANT_MESSAGE_STATUS.OK,
  feedback: message.feedback ?? null,
  sources: message.sources ?? [],
  actionPlanDraft: message.actionPlanDraft ?? null,
  insufficientData: message.insufficientData ?? false,
  actionPlanId: message.actionPlanId ?? null,
});

/**
 * Why a question was refused, from what the request threw
 * @param {unknown} error - The Axios-like error
 * @returns {AiAssistantSendError} What the panel shows
 */
export const toAiAssistantSendError = (
  error: unknown
): AiAssistantSendError => {
  const response = (
    error as {
      response?: {
        status?: number;
        data?: {
          message?: string;
          limit?: string;
          renewsAt?: string;
          conversationId?: string;
        };
      };
    } | null
  )?.response;
  const data = response?.data;
  if (response?.status === 429) {
    return {
      kind: 'limit',
      message: data?.message ?? '',
      limit: data?.limit as AiAssistantSendError['limit'],
      renewsAt: data?.renewsAt,
      ...(data?.conversationId && { conversationId: data.conversationId }),
    };
  }
  if (response?.status === 502) {
    return {
      kind: 'failed',
      message: data?.message ?? AI_ASSISTANT_FAILED_MESSAGE,
      ...(data?.conversationId && { conversationId: data.conversationId }),
    };
  }
  // A 4xx explains itself to the person (assistant off, question too long); a
  // 5xx or a dropped request carries the server's words ("Request timed out
  // after 55000 ms on route…"), which mean nothing to them (AE-3398)
  const status = response?.status ?? 0;
  const explained = status >= 400 && status < 500 ? data?.message : undefined;
  return {
    kind: 'unexpected',
    message: explained || AI_ASSISTANT_FAILED_MESSAGE,
  };
};

/**
 * Ask the assistant; without `conversationId` a new conversation starts.
 * @param {BaseApiClient} api - The host's API client
 * @param {string} question - The question (1 to 2000 characters)
 * @param {string | null} conversationId - The conversation it continues
 * @returns {Promise<AiAssistantExchange>} The question, the answer and the usage
 */
export const sendAiAssistantQuestion = async (
  api: BaseApiClient,
  question: string,
  conversationId: string | null
): Promise<AiAssistantExchange> => {
  const response = await api.post<
    Envelope<{
      conversationId: string;
      question: ApiMessage;
      answer: ApiMessage;
      usage: AiAssistantUsage;
    }>
  >('/ai-assistant/messages', {
    question,
    ...(conversationId && { conversationId }),
  });
  const { data } = response.data;
  return {
    conversationId: data.conversationId,
    question: toAiAssistantMessage({ ...data.question, role: 'user' }),
    answer: toAiAssistantMessage({ ...data.answer, role: 'model' }),
    usage: data.usage,
  };
};

/**
 * The person's conversations, most recent first.
 * @param {BaseApiClient} api - The host's API client
 * @param {string} search - Text searched in the titles
 * @returns {Promise<AiAssistantConversation[]>} The first page
 */
export const listAiAssistantConversations = async (
  api: BaseApiClient,
  search: string
): Promise<AiAssistantConversation[]> => {
  const response = await api.get<
    Envelope<{ conversations: AiAssistantConversation[] }>
  >('/ai-assistant/conversations', {
    params: {
      page: 1,
      limit: 50,
      ...(search.trim() && { search: search.trim() }),
    },
  });
  return response.data.data.conversations;
};

/**
 * A conversation's questions and answers, in order.
 * @param {BaseApiClient} api - The host's API client
 * @param {string} conversationId - The conversation
 * @returns {Promise<AiAssistantMessage[]>} Its messages
 */
export const getAiAssistantConversation = async (
  api: BaseApiClient,
  conversationId: string
): Promise<AiAssistantMessage[]> => {
  const response = await api.get<Envelope<{ messages: ApiMessage[] }>>(
    `/ai-assistant/conversations/${conversationId}`
  );
  return response.data.data.messages.map(toAiAssistantMessage);
};

/**
 * Delete a conversation (its questions still count towards the month).
 * @param {BaseApiClient} api - The host's API client
 * @param {string} conversationId - The conversation
 * @returns {Promise<void>} Nothing
 */
export const deleteAiAssistantConversation = async (
  api: BaseApiClient,
  conversationId: string
): Promise<void> => {
  await api.delete(`/ai-assistant/conversations/${conversationId}`);
};

/**
 * Rate an answer; null clears the rating.
 * @param {BaseApiClient} api - The host's API client
 * @param {string} messageId - The answer
 * @param {AiAssistantFeedback | null} feedback - The rating
 * @returns {Promise<void>} Nothing
 */
export const rateAiAssistantAnswer = async (
  api: BaseApiClient,
  messageId: string,
  feedback: AiAssistantFeedback | null
): Promise<void> => {
  await api.patch(`/ai-assistant/messages/${messageId}/feedback`, { feedback });
};

/**
 * Record the plan created from an answer's draft.
 * @param {BaseApiClient} api - The host's API client
 * @param {string} messageId - The answer
 * @param {string} actionPlanId - The plan
 * @returns {Promise<void>} Nothing
 */
export const linkAiAssistantActionPlan = async (
  api: BaseApiClient,
  messageId: string,
  actionPlanId: string
): Promise<void> => {
  if (!api.put) return;
  await api.put(`/ai-assistant/messages/${messageId}/action-plan`, {
    actionPlanId,
  });
};

/**
 * The person's questions this month.
 * @param {BaseApiClient} api - The host's API client
 * @returns {Promise<AiAssistantUsage>} Used, limit, remaining and renewal
 */
export const getAiAssistantUsage = async (
  api: BaseApiClient
): Promise<AiAssistantUsage> => {
  const response = await api.get<Envelope<AiAssistantUsage>>(
    '/ai-assistant/usage/me'
  );
  return response.data.data;
};

/**
 * A plan, to edit the one created from an answer.
 * @param {BaseApiClient} api - The host's API client
 * @param {string} planId - The plan
 * @returns {Promise<ActionPlan>} The plan
 */
export const getAiAssistantActionPlan = async (
  api: BaseApiClient,
  planId: string
): Promise<ActionPlan> => {
  const response = await api.get<Envelope<ActionPlan>>(
    `/action-plans/${planId}`
  );
  return response.data.data;
};
