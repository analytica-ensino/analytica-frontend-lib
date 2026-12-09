/**
 * Types of the AI assistant of teachers and managers (AE-3362), over the
 * backend's `/ai-assistant/*` routes (AE-3360).
 */

/** Who wrote a message, as the panel shows it */
export const AI_ASSISTANT_ROLE = {
  USER: 'user',
  ASSISTANT: 'assistant',
} as const;

export type AiAssistantRole =
  (typeof AI_ASSISTANT_ROLE)[keyof typeof AI_ASSISTANT_ROLE];

/** The person's rating of an answer */
export const AI_ASSISTANT_FEEDBACK = {
  HELPFUL: 'helpful',
  NOT_HELPFUL: 'not_helpful',
} as const;

export type AiAssistantFeedback =
  (typeof AI_ASSISTANT_FEEDBACK)[keyof typeof AI_ASSISTANT_FEEDBACK];

/** Which monthly limit refused a question */
export const AI_ASSISTANT_LIMIT = {
  USER_QUESTIONS: 'USER_QUESTIONS',
  INSTITUTION_TOKENS: 'INSTITUTION_TOKENS',
} as const;

export type AiAssistantLimit =
  (typeof AI_ASSISTANT_LIMIT)[keyof typeof AI_ASSISTANT_LIMIT];

/** How a question ended on the backend */
export const AI_ASSISTANT_MESSAGE_STATUS = {
  OK: 'ok',
  ERROR: 'error',
  BLOCKED: 'blocked',
} as const;

export type AiAssistantMessageStatus =
  (typeof AI_ASSISTANT_MESSAGE_STATUS)[keyof typeof AI_ASSISTANT_MESSAGE_STATUS];

/** A source of an answer ("Fontes e filtros usados") */
export interface AiAssistantSource {
  tool: string;
  /** "Relatório" */
  label: string;
  /**
   * The filters the report was read with, as the tool sent them (school ids
   * under `schoolIds`)
   */
  filters?: Record<string, unknown>;
  /** "Filtros aplicados" */
  filtersLabel: string;
  /** "Dados atualizados" (ISO) */
  dataUpdatedAt: string;
}

/** The action plan an answer suggests; nothing is saved until the person creates it */
export interface AiAssistantActionPlanDraft {
  title: string;
  description: string;
  origin: string;
  /** YYYY-MM-DD */
  suggestedDeadline: string | null;
}

/** A message on the panel */
export interface AiAssistantMessage {
  id: string;
  role: AiAssistantRole;
  content: string;
  createdAt: string;
  status: AiAssistantMessageStatus;
  feedback: AiAssistantFeedback | null;
  sources: AiAssistantSource[];
  actionPlanDraft: AiAssistantActionPlanDraft | null;
  insufficientData: boolean;
  actionPlanId: string | null;
  /** Front only: the answer could not be generated (502) */
  failed?: boolean;
}

/** The person's questions this month */
export interface AiAssistantUsage {
  questionsUsed: number;
  questionsLimit: number;
  questionsRemaining: number;
  /** ISO: the first instant of next month (São Paulo) */
  renewsAt: string;
}

/** A conversation of the history */
export interface AiAssistantConversation {
  id: string;
  title: string | null;
  lastMessageAt: string;
}

/** What POST /ai-assistant/messages answers */
export interface AiAssistantExchange {
  conversationId: string;
  question: AiAssistantMessage;
  answer: AiAssistantMessage;
  usage: AiAssistantUsage;
}

/** A refusal of POST /ai-assistant/messages the panel shows */
export interface AiAssistantSendError {
  /** 429: a monthly limit; 502: the model failed; anything else: unexpected */
  kind: 'limit' | 'failed' | 'unexpected';
  message: string;
  limit?: AiAssistantLimit;
  renewsAt?: string;
  /** The conversation the refused attempt was saved in, when it started one */
  conversationId?: string;
}
