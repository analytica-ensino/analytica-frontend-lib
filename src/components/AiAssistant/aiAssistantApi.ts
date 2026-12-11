import type { BaseApiClient } from '../../types/api';
import type { ActionPlan } from '../../types/actionPlans';
import {
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantActivityState,
  type AiAssistantContextType,
  type AiAssistantConversation,
  type AiAssistantExchange,
  type AiAssistantFeedback,
  type AiAssistantMessage,
  type AiAssistantSendError,
  type AiAssistantUsage,
  type AiAssistantWeakTopicInsight,
} from '../../types/aiAssistant';
import { formatWeakTopicInsight } from './aiAssistant.utils';

/** What the panel shows when the backend gives no reason */
export const AI_ASSISTANT_FAILED_MESSAGE =
  'Houve uma instabilidade ao consultar os relatórios. Nenhuma pergunta foi descontada.';

/** The same in "Criar atividade", where the question bank is what failed */
export const AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE =
  'Houve uma instabilidade ao consultar o banco de questões. Nenhuma pergunta foi descontada.';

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
  // Only the answers of "Criar atividade" carry them (AE-3407, AE-3408)
  ...(message.activityProposal && {
    activityProposal: message.activityProposal,
  }),
  ...(message.themeSuggestions && {
    themeSuggestions: message.themeSuggestions,
  }),
});

/**
 * Why a question was refused, from what the request threw
 * @param {unknown} error - The Axios-like error
 * @param {string} fallbackMessage - Shown when the backend gives no reason
 * @returns {AiAssistantSendError} What the panel shows
 */
export const toAiAssistantSendError = (
  error: unknown,
  fallbackMessage: string = AI_ASSISTANT_FAILED_MESSAGE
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
      message: data?.message ?? fallbackMessage,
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
    message: explained || fallbackMessage,
  };
};

/** Where a question is asked, when it is not the reports */
export interface AiAssistantQuestionScope {
  context: AiAssistantContextType;
  /** The activity on screen, in "Criar atividade" */
  activityState?: AiAssistantActivityState;
}

/**
 * Ask the assistant; without `conversationId` a new conversation starts.
 * @param {BaseApiClient} api - The host's API client
 * @param {string} question - The question (1 to 2000 characters)
 * @param {string | null} conversationId - The conversation it continues
 * @param {AiAssistantQuestionScope} scope - The context and the activity on
 * screen; left out, the reports (as the apps asked before AE-3406)
 * @returns {Promise<AiAssistantExchange>} The question, the answer and the usage
 */
export const sendAiAssistantQuestion = async (
  api: BaseApiClient,
  question: string,
  conversationId: string | null,
  scope?: AiAssistantQuestionScope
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
    ...(scope && { context: scope.context }),
    ...(scope?.activityState && { activityState: scope.activityState }),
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
 * @param {AiAssistantContextType} context - Only the conversations of this
 * context; left out, the reports' (the backend's default)
 * @returns {Promise<AiAssistantConversation[]>} The first page
 */
export const listAiAssistantConversations = async (
  api: BaseApiClient,
  search: string,
  context?: AiAssistantContextType
): Promise<AiAssistantConversation[]> => {
  const response = await api.get<
    Envelope<{ conversations: AiAssistantConversation[] }>
  >('/ai-assistant/conversations', {
    params: {
      page: 1,
      limit: 50,
      ...(search.trim() && { search: search.trim() }),
      ...(context && { context }),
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

/** A topic of GET /performance/weak-topics, as the insight card reads it */
interface ApiWeakTopic {
  name: string;
  class: { name: string };
  schoolYear: { name: string };
}

/**
 * The topic the students in the caller's scope get most wrong, for the
 * insight card of "Criar atividade" (AE-3408). Costs no question of the
 * month: no model is called.
 * @param {BaseApiClient} api - The host's API client
 * @param {string[]} subjectIds - The subjects the activity is about, if any
 * @returns {Promise<AiAssistantWeakTopicInsight | null>} The card, or null
 * when there is no relevant data
 */
export const getAiAssistantWeakTopicInsight = async (
  api: BaseApiClient,
  subjectIds: string[] = []
): Promise<AiAssistantWeakTopicInsight | null> => {
  const response = await api.get<Envelope<{ topics: ApiWeakTopic[] }>>(
    '/performance/weak-topics',
    {
      params: {
        ...(subjectIds.length > 0 && { subjectIds: subjectIds.join(',') }),
      },
    }
  );
  const [topic] = response.data.data?.topics ?? [];
  if (!topic) return null;
  return {
    text: formatWeakTopicInsight(
      topic.class.name,
      topic.schoolYear.name,
      topic.name
    ),
    topicName: topic.name,
  };
};
