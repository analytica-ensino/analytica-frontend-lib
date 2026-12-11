import { QUESTION_TYPE } from '../Quiz/useQuizStore';
import type {
  ActivityFiltersData,
  ActivityFiltersLabels,
} from '../../types/activityFilters';
import type { Question } from '../../types/questions';
import type {
  AiAssistantActivityFilters,
  AiAssistantActivityProposal,
  AiAssistantActivityState,
} from '../../types/aiAssistant';
import type { PreviewQuestion } from '../ActivityPreview/ActivityPreview';
import { convertActivityFiltersToQuestionsFilter } from '../../utils/questionFiltersConverter';
import { formatAiAssistantList } from '../AiAssistant/aiAssistant.utils';

/** The text under the greeting of the assistant in "Criar atividade" (Figma, AE-3409) */
export const ACTIVITY_ASSISTANT_WELCOME =
  'Crie atividades para os estudantes. Especifique que tipo de atividade quer e o assistente irá criar a atividade para você.';

/** The empty preview's hint once the assistant can add questions too */
export const ACTIVITY_PREVIEW_EMPTY_WITH_AI =
  'Utilize o filtro de questões ou o assistente de IA para adicionar questões à atividade.';

/**
 * The prompt's placeholder, with the example of the Figma
 * @param {boolean} isExam - An exam instead of an activity
 * @returns {string} The placeholder
 */
export const getActivityAssistantPlaceholder = (isExam: boolean): string => {
  const noun = isExam ? 'prova' : 'atividade';
  return `Descreva a ${noun} que quer criar. Exemplo: Crie uma ${noun} sobre seleção natural para o 3º ano, com 10 questões e exemplos do cotidiano.`;
};

/** The suggestion chips under the prompt (Figma, AE-3409) */
export const ACTIVITY_PROMPT_CHIP = {
  QUESTION_COUNT: 'questionCount',
  BANK: 'bank',
  YEAR: 'year',
} as const;

export type ActivityPromptChip =
  (typeof ACTIVITY_PROMPT_CHIP)[keyof typeof ACTIVITY_PROMPT_CHIP];

/** How many questions the "10 questões" chip asks for */
export const ACTIVITY_PROMPT_QUESTION_COUNT = 10;

/** The bank of the "Enem" chip, as the question banks name it */
export const ACTIVITY_PROMPT_BANK = 'ENEM';

/** One suggestion chip and its label */
export interface ActivityPromptChipOption {
  id: ActivityPromptChip;
  label: string;
}

/**
 * The suggestion chips: "10 questões", "Enem" and the current year
 * @param {number} year - The current year
 * @returns {ActivityPromptChipOption[]} The chips, in order
 */
export const getActivityPromptChips = (
  year: number
): ActivityPromptChipOption[] => [
  {
    id: ACTIVITY_PROMPT_CHIP.QUESTION_COUNT,
    label: `${ACTIVITY_PROMPT_QUESTION_COUNT} questões`,
  },
  { id: ACTIVITY_PROMPT_CHIP.BANK, label: 'Enem' },
  { id: ACTIVITY_PROMPT_CHIP.YEAR, label: String(year) },
];

/** Question types as the sentence says them after "questões" */
const QUESTION_TYPE_IN_PROMPT: Record<QUESTION_TYPE, string> = {
  [QUESTION_TYPE.ALTERNATIVA]: 'alternativas',
  [QUESTION_TYPE.DISSERTATIVA]: 'dissertativas',
  [QUESTION_TYPE.MULTIPLA_ESCOLHA]: 'de múltipla escolha',
  [QUESTION_TYPE.VERDADEIRO_FALSO]: 'de verdadeiro ou falso',
  [QUESTION_TYPE.RELACIONAR]: 'de relacionar',
  [QUESTION_TYPE.PREENCHER_LACUNAS]: 'de preencher lacunas',
  [QUESTION_TYPE.IMAGEM]: 'de imagem',
};

/** Everything the prompt is written from */
export interface ActivityPromptInput {
  /** An exam instead of an activity */
  isExam: boolean;
  /** What is selected in the question filter, when known */
  labels: ActivityFiltersLabels | null;
  /** The suggestion chips selected */
  chips: ActivityPromptChip[];
  /** The year of the year chip */
  year: number;
  /** The topic of the insight card, once clicked: it wins over the filter's */
  topic?: string | null;
}

/**
 * Items without repeats, the first spelling kept
 * @param {string[]} items - The items
 * @returns {string[]} The items, each once regardless of case
 */
const uniqueIgnoringCase = (items: string[]): string[] => {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
};

/**
 * What the activity is about: the most specific level selected in the
 * filter (content, subtopic, topic, then subject), or the insight's topic
 * @param {ActivityPromptInput} input - The prompt's input
 * @returns {string[]} The names
 */
const getPromptTopics = ({ labels, topic }: ActivityPromptInput): string[] => {
  if (topic) return [topic];
  if (!labels) return [];
  const levels = [
    labels.contents,
    labels.subtopics,
    labels.topics,
    labels.subjects,
  ];
  return levels.find((names) => names.length > 0) ?? [];
};

/**
 * "com 10 questões alternativas da banca ENEM de 2026", or empty
 * @param {ActivityPromptInput} input - The prompt's input
 * @returns {string} The part about the questions
 */
const getPromptQuestions = ({
  labels,
  chips,
  year,
}: ActivityPromptInput): string => {
  const count = chips.includes(ACTIVITY_PROMPT_CHIP.QUESTION_COUNT)
    ? `${ACTIVITY_PROMPT_QUESTION_COUNT} `
    : '';
  const types = (labels?.types ?? []).map(
    (type) => QUESTION_TYPE_IN_PROMPT[type] ?? type.toLowerCase()
  );
  const banks = uniqueIgnoringCase([
    ...(chips.includes(ACTIVITY_PROMPT_CHIP.BANK)
      ? [ACTIVITY_PROMPT_BANK]
      : []),
    ...(labels?.banks ?? []),
  ]);
  const years = uniqueIgnoringCase([
    ...(chips.includes(ACTIVITY_PROMPT_CHIP.YEAR) ? [String(year)] : []),
    ...(labels?.years ?? []),
  ]).sort((a, b) => a.localeCompare(b));
  if (
    !count &&
    types.length === 0 &&
    banks.length === 0 &&
    years.length === 0
  ) {
    return '';
  }
  const parts = [`com ${count}questões`];
  if (types.length > 0) parts.push(formatAiAssistantList(types));
  if (banks.length === 1) parts.push(`da banca ${banks[0]}`);
  if (banks.length > 1)
    parts.push(`das bancas ${formatAiAssistantList(banks)}`);
  if (years.length > 0) parts.push(`de ${formatAiAssistantList(years)}`);
  return parts.join(' ');
};

/**
 * The prompt the chips, the filter and the insight write (AE-3409): "Crie uma
 * atividade sobre Seleção natural, com 10 questões alternativas da banca
 * ENEM de 2026." The person can still edit it.
 * @param {ActivityPromptInput} input - What is selected
 * @returns {string} The prompt; empty when nothing is selected
 */
export const composeActivityPrompt = (input: ActivityPromptInput): string => {
  const topics = getPromptTopics(input);
  const questions = getPromptQuestions(input);
  if (topics.length === 0 && !questions) return '';
  const noun = input.isExam ? 'uma prova' : 'uma atividade';
  const about =
    topics.length > 0 ? ` sobre ${formatAiAssistantList(topics)}` : '';
  let withQuestions = '';
  if (questions) {
    withQuestions = topics.length > 0 ? `, ${questions}` : ` ${questions}`;
  }
  return `Crie ${noun}${about}${withQuestions}.`;
};

/** What the activity on screen is made of */
export interface ActivityAssistantStateInput {
  activityType: 'ATIVIDADE' | 'PROVA';
  draftId: string | null;
  questions: PreviewQuestion[];
  filters: ActivityFiltersData | null;
}

/**
 * The activity on screen as every question of the assistant sends it
 * (AE-3409): type, draft, the preview's questions in order and the filters,
 * named as POST /questions/list reads them
 * @param {ActivityAssistantStateInput} input - The screen's state
 * @returns {AiAssistantActivityState} The `activityState` of the request
 */
export const buildActivityAssistantState = ({
  activityType,
  draftId,
  questions,
  filters,
}: ActivityAssistantStateInput): AiAssistantActivityState => {
  const listFilters = filters
    ? convertActivityFiltersToQuestionsFilter(filters)
    : {};
  // Empty lists say nothing: only what is selected goes
  const selected = Object.fromEntries(
    Object.entries(listFilters).filter(
      ([, value]) => Array.isArray(value) && value.length > 0
    )
  );
  return {
    activityType,
    ...(draftId && { draftId }),
    questionIds: questions.map((question) => question.id),
    filters: selected,
  };
};

/**
 * The most ids the assistant takes in each list of the activity: the
 * preview's questions and every filter (`ASSISTANT_ACTIVITY_MAX_QUESTIONS`
 * of the backend). Past it the question is refused with a 400.
 */
export const ACTIVITY_ASSISTANT_MAX_IDS = 100;

/** How the panel names each filter of the activity, already in the plural */
const FILTER_SELECTION_LABEL: Record<keyof AiAssistantActivityFilters, string> =
  {
    questionType: 'tipos de questão selecionados',
    questionBankYearId: 'anos de banca selecionados',
    areaKnowledgeId: 'áreas de conhecimento selecionadas',
    subjectId: 'componentes curriculares selecionados',
    topicId: 'temas selecionados',
    subtopicId: 'subtemas selecionados',
    contentId: 'assuntos selecionados',
  };

/**
 * Why the assistant cannot take a question over this activity (AE-3410): a
 * preview or a filter past its limit. The person is told before anything is
 * sent and the activity stays as it is: trimming the lists would make the
 * assistant work over an activity that is not the one on screen.
 * @param {AiAssistantActivityState} state - The activity as it would be sent
 * @returns {string | null} The reason, or null when the question can go
 */
export const getActivityAssistantBlockedReason = (
  state: AiAssistantActivityState
): string | null => {
  const count = state.questionIds.length;
  if (count > ACTIVITY_ASSISTANT_MAX_IDS) {
    const excess = count - ACTIVITY_ASSISTANT_MAX_IDS;
    const removal = excess === 1 ? '1 questão' : `${excess} questões`;
    return `A prévia tem ${count} questões e o assistente trabalha com até ${ACTIVITY_ASSISTANT_MAX_IDS}. Remova ${removal} para continuar a conversa.`;
  }
  const filter = (
    Object.keys(FILTER_SELECTION_LABEL) as (keyof AiAssistantActivityFilters)[]
  ).find(
    (key) => (state.filters[key]?.length ?? 0) > ACTIVITY_ASSISTANT_MAX_IDS
  );
  if (!filter) return null;
  return `O filtro tem ${state.filters[filter]?.length} ${FILTER_SELECTION_LABEL[filter]} e o assistente trabalha com até ${ACTIVITY_ASSISTANT_MAX_IDS}. Selecione menos para continuar a conversa.`;
};

/** What a proposal did to the preview */
export interface AppliedActivityProposal {
  /** The preview afterwards, in order */
  questions: PreviewQuestion[];
  /** Only the additions and swaps that really happened */
  applied: AiAssistantActivityProposal;
}

/**
 * Puts a proposal of the assistant into the preview (AE-3410). Each swap
 * takes the place of the question it replaces; the additions go at the end,
 * as "Adicionar automaticamente" does. A question that could not be loaded,
 * one already in the preview, and a swap whose question left it are skipped,
 * and only what happened is reported, so the answer's card tells the truth.
 * @param {PreviewQuestion[]} questions - The preview, in order
 * @param {AiAssistantActivityProposal} proposal - What the assistant proposed
 * @param {Map<string, PreviewQuestion>} incoming - The loaded questions by id
 * @returns {AppliedActivityProposal} The new preview and what entered it
 */
export const applyActivityProposal = (
  questions: PreviewQuestion[],
  proposal: AiAssistantActivityProposal,
  incoming: Map<string, PreviewQuestion>
): AppliedActivityProposal => {
  const applied: AiAssistantActivityProposal = { add: [], replace: [] };
  let next = questions;
  const has = (id: string) => next.some((question) => question.id === id);
  proposal.replace.forEach((swap) => {
    const question = incoming.get(swap.inQuestionId);
    if (!question || !has(swap.outQuestionId) || has(swap.inQuestionId)) {
      return;
    }
    next = next.map((current) =>
      current.id === swap.outQuestionId ? question : current
    );
    applied.replace.push(swap);
  });
  proposal.add.forEach((id) => {
    const question = incoming.get(id);
    if (!question || has(id)) return;
    next = [...next, question];
    applied.add.push(id);
  });
  return { questions: next, applied };
};

/**
 * The subjects of some questions, each once, for a filter that has none yet:
 * the draft only saves with a subject selected
 * @param {Question[]} questions - The questions
 * @returns {string[]} Their subject ids
 */
export const getQuestionSubjectIds = (questions: Question[]): string[] => [
  ...new Set(
    questions.flatMap((question) =>
      (question.knowledgeMatrix ?? [])
        .map((item) => item.subject?.id)
        .filter((id): id is string => Boolean(id))
    )
  ),
];
