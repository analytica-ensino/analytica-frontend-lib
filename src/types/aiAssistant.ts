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

/**
 * Where the assistant is used (AE-3406). A conversation belongs to one
 * context for good: the reports assistant and the one in "Criar atividade"
 * have their own history and share the monthly questions.
 */
export const AI_ASSISTANT_CONTEXT = {
  REPORTS: 'REPORTS',
  ACTIVITY_CREATE: 'ACTIVITY_CREATE',
} as const;

export type AiAssistantContextType =
  (typeof AI_ASSISTANT_CONTEXT)[keyof typeof AI_ASSISTANT_CONTEXT];

/** The question filters on "Criar atividade", named as POST /questions/list reads them */
export interface AiAssistantActivityFilters {
  questionType?: string[];
  questionBankYearId?: string[];
  areaKnowledgeId?: string[];
  subjectId?: string[];
  topicId?: string[];
  subtopicId?: string[];
  contentId?: string[];
}

/** The activity on screen, sent with every question of "Criar atividade" */
export interface AiAssistantActivityState {
  /** Activity or exam */
  activityType: 'ATIVIDADE' | 'PROVA';
  /** The draft on screen; missing before its first save */
  draftId?: string;
  /** The questions in the preview, in order */
  questionIds: string[];
  filters: AiAssistantActivityFilters;
}

/** One question of the preview swapped for another (AE-3407) */
export interface AiAssistantActivityReplacement {
  /** In the preview now */
  outQuestionId: string;
  /** Takes its place */
  inQuestionId: string;
}

/**
 * The questions an answer puts into the preview of "Criar atividade"
 * (AE-3407). Nothing is saved by the assistant: the screen adds them as a
 * manual addition would.
 */
export interface AiAssistantActivityProposal {
  /** Questions to add after the preview's, in order */
  add: string[];
  /** Questions to swap, each keeping the position of the one it replaces */
  replace: AiAssistantActivityReplacement[];
}

/**
 * The question filters that pick a suggested topic (AE-3408), in the names of
 * POST /questions/list. Each level only narrows the one above it, so the
 * option carries the whole chain down to its own level.
 */
export interface AiAssistantThemeFilters {
  subjectId: string[];
  topicId: string[];
  subtopicId?: string[];
  contentId?: string[];
}

/** A topic the person can pick to build the activity on (AE-3408) */
export interface AiAssistantThemeOption {
  /** Id of the topic, subtopic or content */
  id: string;
  /** TOPIC, SUBTOPIC or CONTENT */
  level: string;
  text: string;
  /** What the request of the topics picked searches with */
  filters?: AiAssistantThemeFilters;
}

/** One line of "Fontes usadas" of a suggested topic (AE-3408) */
export interface AiAssistantThemeSource {
  /** The option this line backs */
  themeId: string;
  /** The class the numbers are from */
  className: string;
  /** "20 estudantes erraram questões sobre Frações" */
  data: string;
  /** The activities the wrong answers came from */
  activityTitles: string[];
  /** "Dados consultados em" (ISO) */
  consultedAt: string;
}

/** Topics the students need to practise, suggested when the data asked for is not enough (AE-3408) */
export interface AiAssistantThemeSuggestions {
  themeOptions: AiAssistantThemeOption[];
  sources: AiAssistantThemeSource[];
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
  /** Questions for the preview of "Criar atividade" (AE-3407) */
  activityProposal?: AiAssistantActivityProposal | null;
  /** Topics to pick from in "Criar atividade" (AE-3408) */
  themeSuggestions?: AiAssistantThemeSuggestions | null;
  /** Front only: the answer could not be generated (502) */
  failed?: boolean;
  /**
   * Front only: what of `activityProposal` entered the preview when the
   * answer arrived (AE-3410). Missing in a conversation reopened from the
   * history, where the proposal is only a suggestion.
   */
  appliedActivityProposal?: AiAssistantActivityProposal;
  /**
   * Front only, on a question: the subject and topic levels it searched with
   * in place of the screen's (topics picked), so a retry sends them again
   */
  activityFilters?: AiAssistantActivityFilters;
}

/** What a question carries besides its text */
export interface AiAssistantSendOptions {
  /**
   * The subject and topic levels to search with in place of the screen's
   * (the topics picked, AE-3410); the screen's other filters stay
   */
  activityFilters?: AiAssistantActivityFilters;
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

/**
 * The most critical topic of the students in the caller's scope, for the
 * insight card of "Criar atividade" (AE-3408)
 */
export interface AiAssistantWeakTopicInsight {
  /** "A turma A do 3º ano está com mais dificuldade em Frações." */
  text: string;
  /** The topic, subtopic or content name, for the prompt it fills */
  topicName: string;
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
