import {
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantActivityFilters,
  type AiAssistantMessage,
  type AiAssistantThemeFilters,
  type AiAssistantThemeOption,
  type AiAssistantSource,
  type AiAssistantUsage,
} from '../../types/aiAssistant';

/**
 * From how many questions left the "perto do limite" alert shows. The Figma
 * only draws the case of 1 (to confirm with design).
 */
export const AI_ASSISTANT_NEAR_LIMIT = 1;

/** Questions the welcome card suggests (manager texts, from the Figma) */
export const AI_ASSISTANT_SUGGESTIONS = [
  'Quais escolas tiveram desempenho mais baixo no último simulado?',
  'Quais escolas tiveram menor taxa de leitura?',
  'Quais escolas tiveram desempenho mais baixo na última atividade?',
] as const;

/**
 * Sentences that take turns while the answer is on its way. Placeholder
 * texts: the Figma frames with the real ones (7019:20629, 7019:20639,
 * 7019:20649) could not be read.
 */
export const AI_ASSISTANT_LOADING_MESSAGES = [
  'Consultando os relatórios...',
  'Analisando os dados...',
  'Organizando a resposta...',
] as const;

/** The same while "Criar atividade" builds the activity (Figma, AE-3409) */
export const AI_ASSISTANT_ACTIVITY_LOADING_MESSAGES = [
  'Procurando questões...',
  'Montando a atividade...',
  'Verificando informações...',
] as const;

const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const TIME_ZONE = 'America/Sao_Paulo';

/**
 * The parts of a date in São Paulo.
 * @param {Date} date - The instant
 * @returns {{day: number, month: number, year: number, hour: string, minute: string}} Its parts
 */
const saoPauloParts = (date: Date) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: TIME_ZONE,
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(date)
      .map((part) => [part.type, part.value])
  );
  return {
    day: Number(parts.day),
    month: Number(parts.month) - 1,
    year: Number(parts.year),
    hour: String(Number(parts.hour)),
    minute: parts.minute,
  };
};

/**
 * A message's date as the panel shows it: "5 Maio 2025 • 9:35".
 * @param {string} value - ISO date
 * @returns {string} The date, or an empty string when invalid
 */
export const formatAiAssistantDate = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const { day, month, year, hour, minute } = saoPauloParts(date);
  return `${day} ${MONTHS[month]} ${year} • ${hour}:${minute}`;
};

/**
 * When the questions renew: "1º de junho".
 * @param {string} value - ISO date (`renewsAt`)
 * @returns {string} The day and month, or an empty string when invalid
 */
export const formatAiAssistantRenewal = (value: string): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const { day, month } = saoPauloParts(date);
  return `${day === 1 ? '1º' : day} de ${MONTHS[month].toLowerCase()}`;
};

/**
 * "Dados atualizados" of a source: "Hoje, às 00:00" or "5 Maio 2025 • 9:35".
 * @param {string} value - ISO date
 * @param {Date} now - The current instant
 * @returns {string} The text
 */
export const formatAiAssistantDataUpdatedAt = (
  value: string,
  now: Date = new Date()
): string => {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  const at = saoPauloParts(date);
  const today = saoPauloParts(now);
  if (
    at.day === today.day &&
    at.month === today.month &&
    at.year === today.year
  ) {
    return `Hoje, às ${at.hour.padStart(2, '0')}:${at.minute}`;
  }
  return formatAiAssistantDate(value);
};

/** How full the month is, for the badge and the usage bar */
export type AiAssistantUsageTone = 'positive' | 'warning' | 'error';

/**
 * The colour of the usage: green below half, orange from half, red when
 * every question was used (cut points to confirm with design).
 * @param {AiAssistantUsage} usage - The month's usage
 * @returns {AiAssistantUsageTone} The tone
 */
export const getAiAssistantUsageTone = (
  usage: AiAssistantUsage
): AiAssistantUsageTone => {
  if (usage.questionsRemaining <= 0) return 'error';
  if (usage.questionsUsed * 2 >= usage.questionsLimit) return 'warning';
  return 'positive';
};

/**
 * "Você atingiu o limite de 100 perguntas. Renova em 1º de junho."
 * @param {number} limit - The monthly limit
 * @param {string | undefined} renewsAt - ISO date of renewal
 * @returns {string} The sentence
 */
export const formatAiAssistantLimitReached = (
  limit: number,
  renewsAt?: string
): string => {
  const renewal = renewsAt ? formatAiAssistantRenewal(renewsAt) : '';
  const base = `Você atingiu o limite de ${limit} perguntas.`;
  return renewal ? `${base} Renova em ${renewal}.` : base;
};

/**
 * "Restam 72 perguntas neste mês." / "Resta 1 pergunta neste mês."
 * @param {number} remaining - Questions left
 * @returns {string} The sentence
 */
export const formatAiAssistantRemaining = (remaining: number): string =>
  remaining === 1
    ? 'Resta 1 pergunta neste mês.'
    : `Restam ${remaining} perguntas neste mês.`;

/**
 * The welcome card's badge: "Você tem 99 perguntas" or the limit reached.
 * @param {AiAssistantUsage} usage - The month's usage
 * @returns {string} The text
 */
export const formatAiAssistantBadge = (usage: AiAssistantUsage): string => {
  if (usage.questionsRemaining <= 0) {
    return `Você atingiu o limite de ${usage.questionsLimit} perguntas`;
  }
  return usage.questionsRemaining === 1
    ? 'Você tem 1 pergunta'
    : `Você tem ${usage.questionsRemaining} perguntas`;
};

/**
 * The first name of a person, for "Olá, Ana!".
 * @param {string | null | undefined} name - The full name
 * @returns {string} The first name, or an empty string
 */
export const getFirstName = (name?: string | null): string =>
  name?.trim().split(/\s+/)[0] ?? '';

/**
 * The one school every source of an answer was read for, if there is one:
 * a plan drafted from it is of that school, and its unit managers see its
 * data too (AE-3387).
 * @param {AiAssistantSource[]} sources - The answer's sources
 * @returns {string | undefined} The school id; undefined when a source covers
 * no school, several or another one, or there are no sources
 */
export const getAiAssistantSourcesSchoolId = (
  sources: AiAssistantSource[]
): string | undefined => {
  const schoolIdsOf = (source: AiAssistantSource): unknown[] => {
    const schoolIds = source.filters?.schoolIds;
    return Array.isArray(schoolIds) ? schoolIds : [];
  };
  const [first, ...rest] = sources.map(schoolIdsOf);
  const schoolId = first?.length === 1 ? first[0] : undefined;
  if (typeof schoolId !== 'string') return undefined;
  return rest.every((ids) => ids.length === 1 && ids[0] === schoolId)
    ? schoolId
    : undefined;
};

/**
 * Whether an answer could not be generated: refused just now (`failed`) or
 * saved as an error by the backend, as a reopened conversation brings it
 * (AE-3398)
 * @param {AiAssistantMessage} message - A message of the conversation
 * @returns {boolean} True for an answer that failed
 */
export const isAiAssistantAnswerFailed = (
  message: AiAssistantMessage
): boolean =>
  message.role === AI_ASSISTANT_ROLE.ASSISTANT &&
  (message.failed === true ||
    message.status === AI_ASSISTANT_MESSAGE_STATUS.ERROR);

/**
 * The insight card's sentence (AE-3408): "A turma A do 3º ano está com mais
 * dificuldade em Frações."
 * @param {string} className - The class ("A")
 * @param {string} schoolYearName - Its school year ("3º ano")
 * @param {string} topicName - The topic, subtopic or content
 * @returns {string} The sentence
 */
export const formatWeakTopicInsight = (
  className: string,
  schoolYearName: string,
  topicName: string
): string =>
  `A turma ${className} do ${schoolYearName} está com mais dificuldade em ${topicName}.`;

/**
 * What the person answered to each answer: the question that came right
 * after it. A quick reply of an answer already answered is spent, and the
 * one picked shows selected (AE-3410).
 * @param {AiAssistantMessage[]} messages - The conversation, in order
 * @returns {Map<string, string>} The reply's text by the answer's id
 */
export const getAiAssistantReplies = (
  messages: AiAssistantMessage[]
): Map<string, string> => {
  const replies = new Map<string, string>();
  messages.forEach((message, index) => {
    const next = messages[index + 1];
    if (
      message.role === AI_ASSISTANT_ROLE.ASSISTANT &&
      next?.role === AI_ASSISTANT_ROLE.USER
    ) {
      replies.set(message.id, next.content);
    }
  });
  return replies;
};

/**
 * A list as a sentence says it: "Frações", "Frações e Porcentagem",
 * "Frações, Porcentagem e Razão".
 * @param {string[]} items - The items, in order
 * @returns {string} The list
 */
export const formatAiAssistantList = (items: string[]): string => {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} e ${items[items.length - 1]}`;
};

/**
 * The filters of the subject and topic levels (POST /questions/list): a
 * topic picked replaces them all, since each one only narrows the one above
 */
const AI_ASSISTANT_KNOWLEDGE_FILTERS = [
  'areaKnowledgeId',
  'subjectId',
  'topicId',
  'subtopicId',
  'contentId',
] as const satisfies readonly (keyof AiAssistantActivityFilters)[];

/** The chain of a suggested topic, from its subject down to its own level */
const AI_ASSISTANT_THEME_CHAIN = [
  'subjectId',
  'topicId',
  'subtopicId',
  'contentId',
] as const satisfies readonly (keyof AiAssistantThemeFilters)[];

/**
 * How deep a topic's chain goes: 0 for a subject, 3 for a content
 * @param {AiAssistantThemeFilters} filters - The topic's filters
 * @returns {number} The index of its deepest level with ids
 */
const themeDepth = (filters: AiAssistantThemeFilters): number =>
  AI_ASSISTANT_THEME_CHAIN.reduce(
    (depth, key, index) => ((filters[key]?.length ?? 0) > 0 ? index : depth),
    -1
  );

/**
 * Whether a topic picked already holds another one: "Números" holds "Soma de
 * frações", a content inside it, and a subtopic holds its contents
 * @param {AiAssistantThemeFilters} parent - The broader topic
 * @param {AiAssistantThemeFilters} child - The narrower one
 * @returns {boolean} True when the child is inside the parent's branch
 */
const themeCovers = (
  parent: AiAssistantThemeFilters,
  child: AiAssistantThemeFilters
): boolean => {
  const depth = themeDepth(parent);
  if (depth < 0 || depth >= themeDepth(child)) return false;
  return AI_ASSISTANT_THEME_CHAIN.slice(0, depth + 1).every((key) =>
    (parent[key] ?? []).every((id) => child[key]?.includes(id))
  );
};

/**
 * The filters a request of the topics picked searches with (AE-3410): each
 * level gathers the ids of every topic, each once. A topic inside another
 * one picked is left out first: its subtopic or content would narrow the
 * whole topic down to its own branch (the sibling subtopics would be lost).
 * Narrowings of other branches stay. A topic without filters (an older
 * backend) adds nothing.
 * @param {AiAssistantThemeOption[]} themes - The topics picked
 * @returns {AiAssistantActivityFilters | null} The filters, or null when no topic has any
 */
export const combineAiAssistantThemeFilters = (
  themes: AiAssistantThemeOption[]
): AiAssistantActivityFilters | null => {
  const chains = themes.flatMap(({ filters }) => (filters ? [filters] : []));
  const broadest = chains.filter(
    (child) => !chains.some((parent) => themeCovers(parent, child))
  );
  const combined: AiAssistantActivityFilters = {};
  broadest.forEach((levels) => {
    AI_ASSISTANT_THEME_CHAIN.forEach((key) => {
      const ids = levels[key];
      if (!ids?.length) return;
      combined[key] = [...new Set([...(combined[key] ?? []), ...ids])];
    });
  });
  return Object.keys(combined).length > 0 ? combined : null;
};

/**
 * The screen's filters with the subject and topic levels of a request in
 * their place (AE-3410): type, bank and year stay as the person left them
 * @param {AiAssistantActivityFilters} screen - The filters on screen
 * @param {AiAssistantActivityFilters} knowledge - The levels of the request
 * @returns {AiAssistantActivityFilters} The filters to send
 */
export const withAiAssistantKnowledgeFilters = (
  screen: AiAssistantActivityFilters,
  knowledge: AiAssistantActivityFilters
): AiAssistantActivityFilters => {
  const kept = Object.fromEntries(
    Object.entries(screen).filter(
      ([key]) =>
        !(AI_ASSISTANT_KNOWLEDGE_FILTERS as readonly string[]).includes(key)
    )
  );
  const levels = Object.fromEntries(
    Object.entries(knowledge).filter(
      ([key, ids]) =>
        (AI_ASSISTANT_KNOWLEDGE_FILTERS as readonly string[]).includes(key) &&
        Array.isArray(ids) &&
        ids.length > 0
    )
  );
  return { ...kept, ...levels };
};
