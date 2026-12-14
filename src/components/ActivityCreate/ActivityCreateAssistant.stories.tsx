import type { Story } from '@ladle/react';
import { useEffect, useMemo, useState } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { MicrophoneIcon } from '@phosphor-icons/react/dist/csr/Microphone';
import { CreateActivity } from './ActivityCreate';
import { ActivityAssistantComposer } from './components/ActivityAssistantComposer';
import IconButton from '../IconButton/IconButton';
import { Toaster } from '../..';
import { QUESTION_TYPE } from '../Quiz/useQuizStore';
import type { BaseApiClient } from '../../types/api';
import type { Question } from '../../types/questions';
import {
  DIFFICULTY_LEVEL_ENUM,
  QUESTION_STATUS_ENUM,
} from '../../types/questions';
import type {
  AiAssistantActivityProposal,
  AiAssistantActivityState,
  AiAssistantThemeSuggestions,
} from '../../types/aiAssistant';
import { useModulesStore } from '../../store/modulesStore';
import { useAuthStore } from '../../store/authStore';
import { DEFAULT_MODULES } from '../../types/modulesConfig';

/**
 * "Criar atividade" with the AI assistant (AE-3409, AE-3410), over an
 * in-memory backend whose model follows the flows of the Figma:
 *
 * - any request adds 3 questions;
 * - "Trocar questão", then "Questão 3", swaps the third one;
 * - a request about "fungos" has no data and offers another bank ("Sim");
 * - a request about "evolução" has no data and suggests topics, one of them
 *   of another subject and one inside another;
 * - in "Falha na primeira pergunta" the first question fails.
 *
 * Every request is logged in `window.__activityAssistantLog` for the browser
 * tests (`e2e/activityCreateAssistant.spec.ts`), and
 * `window.__activityAssistantBank` lets them hold, fail or trim the search of
 * the proposed questions (`/questions/by-ids`).
 */

/** What the browser tests read back */
interface ActivityAssistantLog {
  messages: {
    question: string;
    context?: string;
    activityState?: AiAssistantActivityState;
  }[];
  conversationQueries: Record<string, unknown>[];
  drafts: { method: string; questionIds?: string[] }[];
  activities: string[];
  feedback: unknown[];
  /** The ids of each search of proposed questions (`/questions/by-ids`) */
  bankSearches: string[][];
}

/** How the fake `/questions/by-ids` answers, set by the browser tests */
interface ActivityAssistantBankControl {
  /** Answers only once this settles */
  hold?: Promise<unknown>;
  /** Answers with an error */
  fail?: boolean;
  /** Ids it does not find */
  missing?: string[];
}

declare global {
  interface Window {
    __activityAssistantLog?: ActivityAssistantLog;
    __activityAssistantBank?: ActivityAssistantBankControl;
  }
}

const BIOLOGY = {
  id: 'biologia',
  name: 'Biologia',
  color: '#16a34a',
  icon: 'BookOpen',
};

/**
 * A question of the fake bank
 * @param {number} index - Its number
 * @param {string} statement - Its statement
 * @returns {Question} The question
 */
const bankQuestion = (index: number, statement: string): Question => ({
  id: `q-${index}`,
  statement,
  description: null,
  questionType: QUESTION_TYPE.ALTERNATIVA,
  status: QUESTION_STATUS_ENUM.APROVADO,
  difficultyLevel: DIFFICULTY_LEVEL_ENUM.MEDIO,
  questionBankYearId: 'enem-2026',
  solutionExplanation: null,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  knowledgeMatrix: [
    {
      subject: BIOLOGY,
      topic: { id: 'tema-evolucao', name: 'Evolução' },
    },
  ],
  options: [
    { id: `q-${index}-a`, option: 'Alternativa A', isCorrect: true },
    { id: `q-${index}-b`, option: 'Alternativa B' },
  ],
});

const BANK: Question[] = [
  bankQuestion(1, 'Seleção natural: por que as bactérias ficam resistentes?'),
  bankQuestion(2, 'Darwin e as aves de Galápagos: o que os bicos mostram?'),
  bankQuestion(3, 'Mariposas de Manchester: o que mudou na população?'),
  bankQuestion(4, 'Camuflagem: vantagem individual ou da população?'),
  bankQuestion(5, 'Mutação e variabilidade genética nas populações.'),
  bankQuestion(6, 'Especiação: como surgem novas espécies?'),
  bankQuestion(7, 'Deriva genética em populações pequenas.'),
  bankQuestion(8, 'Evidências fósseis da evolução.'),
];

const CONVERSATIONS = [
  {
    id: 'c-reports',
    title: 'Desempenho do 3º A',
    lastMessageAt: '2026-12-01T12:00:00Z',
    context: 'REPORTS',
  },
  {
    id: 'c-activity',
    title: 'Atividade sobre seleção natural',
    lastMessageAt: '2026-12-02T12:00:00Z',
    context: 'ACTIVITY_CREATE',
  },
];

const THEMES: AiAssistantThemeSuggestions = {
  // As #1073 sends them: each option with the filters that pick it, down
  // to its own level; "Frações" is of another subject
  themeOptions: [
    {
      id: 'tema-selecao',
      level: 'TOPIC',
      text: 'Seleção natural',
      filters: { subjectId: ['biologia'], topicId: ['tema-selecao'] },
    },
    {
      id: 'tema-genetica',
      level: 'SUBTOPIC',
      text: 'Genética de populações',
      filters: {
        subjectId: ['biologia'],
        topicId: ['tema-evolucao'],
        subtopicId: ['tema-genetica'],
      },
    },
    {
      id: 'tema-fracoes',
      level: 'TOPIC',
      text: 'Frações',
      filters: { subjectId: ['matematica'], topicId: ['tema-fracoes'] },
    },
    // A content inside "Frações": picked with it, the whole topic stays
    {
      id: 'assunto-soma',
      level: 'CONTENT',
      text: 'Soma de frações',
      filters: {
        subjectId: ['matematica'],
        topicId: ['tema-fracoes'],
        subtopicId: ['subtema-operacoes'],
        contentId: ['assunto-soma'],
      },
    },
  ],
  sources: [
    {
      themeId: 'tema-selecao',
      className: '3º ano A',
      data: '20 estudantes erraram questões sobre Seleção natural',
      activityTitles: ['Atividade de evolução', 'Simulado de dezembro'],
      consultedAt: '2026-12-11T03:00:00.000Z',
    },
    {
      themeId: 'tema-genetica',
      className: '3º ano A',
      data: '14 estudantes erraram questões sobre Genética de populações',
      activityTitles: ['Atividade de genética'],
      consultedAt: '2026-12-11T03:00:00.000Z',
    },
  ],
};

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Which flow the fake backend takes */
type FakeMode = 'ok' | 'failOnce';

/**
 * The fake model: what it answers to a question over the activity on screen
 * @param {string} question - The question
 * @param {AiAssistantActivityState | undefined} state - The activity
 * @returns {object} The answer's content and what it proposes
 */
const answerFor = (
  question: string,
  state: AiAssistantActivityState | undefined
): {
  content: string;
  insufficientData?: boolean;
  activityProposal?: AiAssistantActivityProposal;
  themeSuggestions?: AiAssistantThemeSuggestions;
} => {
  const inPreview = new Set(state?.questionIds ?? []);
  const unused = BANK.map((q) => q.id).filter((id) => !inPreview.has(id));
  const add = (count: number) => ({ add: unused.slice(0, count), replace: [] });
  const position = /quest[aã]o\s*(\d+)/i.exec(question);

  if (/^trocar questão$/i.test(question)) {
    return { content: 'Qual questão gostaria de trocar?' };
  }
  if (position) {
    const outQuestionId = state?.questionIds[Number(position[1]) - 1];
    if (!outQuestionId || unused.length === 0) {
      return { content: 'Não encontrei essa questão na prévia.' };
    }
    return {
      content: `Troquei a questão ${position[1]} por outra do mesmo tema.`,
      activityProposal: {
        add: [],
        replace: [{ outQuestionId, inQuestionId: unused[0] }],
      },
    };
  }
  if (/fungos/i.test(question)) {
    return {
      content:
        'Não encontrei questões sobre fungos da banca ENEM. Existem questões nesse tema da banca Analytica. Gostaria de trocar a banca?',
      insufficientData: true,
    };
  }
  if (/^sim$/i.test(question)) {
    return {
      content: 'Certo, criei a atividade com questões da Analytica.',
      activityProposal: add(3),
    };
  }
  if (/evolução/i.test(question)) {
    return {
      content:
        'Não encontrei resultados de atividades sobre evolução. Porém, existem outros temas que seus estudantes precisam praticar nesse momento. Gostaria de criar a atividade com quais desses outros temas?',
      insufficientData: true,
      themeSuggestions: THEMES,
    };
  }
  if (/mais difíceis|mais contexto/i.test(question)) {
    return {
      content: 'Adicionei uma questão mais difícil sobre o mesmo tema.',
      activityProposal: add(1),
    };
  }
  return {
    content: 'Montei a atividade com 3 questões sobre o tema pedido.',
    activityProposal: add(3),
  };
};

/**
 * In-memory backend of "Criar atividade" and of the assistant
 * @param {FakeMode} mode - The flow
 * @returns {BaseApiClient} The client
 */
const buildFakeApi = (mode: FakeMode): BaseApiClient => {
  const log: ActivityAssistantLog = {
    messages: [],
    conversationQueries: [],
    drafts: [],
    activities: [],
    feedback: [],
    bankSearches: [],
  };
  window.__activityAssistantLog = log;
  let used = 3;
  let failed = false;
  let counter = 0;
  /** The conversation of the story, saved as the backend keeps it */
  const saved: Record<string, unknown>[] = [];

  const api = {
    get: async (url: string, config?: { params?: Record<string, unknown> }) => {
      if (url === '/ai-assistant/usage/me') {
        return {
          data: {
            data: {
              questionsUsed: used,
              questionsLimit: 100,
              questionsRemaining: 100 - used,
              renewsAt: '2027-01-01T03:00:00.000Z',
            },
          },
        };
      }
      if (url === '/ai-assistant/conversations') {
        log.conversationQueries.push(config?.params ?? {});
        const context = config?.params?.context ?? 'REPORTS';
        return {
          data: {
            data: {
              conversations: [
                ...(saved.length > 0 && context === 'ACTIVITY_CREATE'
                  ? [
                      {
                        id: 'c-new',
                        title: 'Conversa desta prévia',
                        lastMessageAt: saved.at(-1)?.createdAt,
                        context,
                      },
                    ]
                  : []),
                ...CONVERSATIONS.filter((c) => c.context === context),
              ],
            },
          },
        };
      }
      if (url === '/ai-assistant/conversations/c-new') {
        return { data: { data: { messages: saved } } };
      }
      if (url.startsWith('/ai-assistant/conversations/')) {
        return { data: { data: { messages: [] } } };
      }
      if (url === '/performance/weak-topics') {
        return {
          data: {
            data: {
              topics: [
                {
                  name: 'adaptação individual e evolução populacional',
                  class: { name: 'A' },
                  schoolYear: { name: '3º ano' },
                },
              ],
              consultedAt: '2026-12-11T03:00:00.000Z',
            },
          },
        };
      }
      if (url === '/knowledge/subjects') {
        return { data: { data: [BIOLOGY] } };
      }
      if (url === '/questions/exam-institutions') {
        return {
          data: {
            data: [
              {
                questionBankName: 'ENEM',
                questionBankYearId: 'enem-2026',
                year: '2026',
                questionsCount: 8,
              },
              {
                questionBankName: 'ANALYTICA',
                questionBankYearId: 'analytica-2026',
                year: '2026',
                questionsCount: 8,
              },
            ],
          },
        };
      }
      if (url.startsWith('/institutions/') && url.endsWith('/question-types')) {
        return { data: { data: { questionTypes: ['ALTERNATIVA'] } } };
      }
      if (url === '/knowledge/topics') {
        return { data: { data: [{ id: 'tema-evolucao', name: 'Evolução' }] } };
      }
      return { data: { data: [] } };
    },
    post: async (url: string, body?: Record<string, unknown>) => {
      if (url === '/ai-assistant/messages') {
        const question = String(body?.question ?? '');
        const activityState = body?.activityState as
          | AiAssistantActivityState
          | undefined;
        log.messages.push({
          question,
          context: body?.context as string | undefined,
          activityState,
        });
        await wait(600);
        if (mode === 'failOnce' && !failed) {
          failed = true;
          throw {
            response: {
              status: 502,
              data: {
                message:
                  'Houve uma instabilidade ao consultar o banco de questões. Nenhuma pergunta foi descontada.',
                conversationId: 'c-new',
              },
            },
          };
        }
        counter += 1;
        used += 1;
        const now = new Date().toISOString();
        const answer = answerFor(question, activityState);
        const asked = {
          id: `q-msg-${counter}`,
          content: question,
          createdAt: now,
        };
        const answered = {
          id: `a-msg-${counter}`,
          content: answer.content,
          createdAt: now,
          status: 'ok',
          feedback: null,
          sources: [],
          actionPlanDraft: null,
          insufficientData: answer.insufficientData ?? false,
          actionPlanId: null,
          activityProposal: answer.activityProposal ?? null,
          themeSuggestions: answer.themeSuggestions ?? null,
        };
        // The backend keeps the proposal as the model made it, whatever the
        // screen managed to put into the preview
        saved.push({ ...asked, role: 'user' }, { ...answered, role: 'model' });
        return {
          data: {
            data: {
              conversationId: 'c-new',
              question: asked,
              answer: answered,
              usage: {
                questionsUsed: used,
                questionsLimit: 100,
                questionsRemaining: 100 - used,
                renewsAt: '2027-01-01T03:00:00.000Z',
              },
            },
          },
        };
      }
      if (url === '/questions/list') {
        return {
          data: {
            message: 'ok',
            data: {
              questions: BANK,
              pagination: {
                page: 1,
                pageSize: 20,
                total: BANK.length,
                totalPages: 1,
                hasNext: false,
                hasPrev: false,
              },
            },
          },
        };
      }
      if (url === '/questions/by-ids') {
        log.bankSearches.push((body?.questionsIds as string[]) ?? []);
        const control = window.__activityAssistantBank;
        await control?.hold;
        if (control?.fail) {
          throw Object.assign(
            new Error('Request failed with status code 500'),
            {
              response: { status: 500, data: {} },
            }
          );
        }
        const ids = ((body?.questionsIds as string[]) ?? []).filter(
          (id) => !control?.missing?.includes(id)
        );
        return {
          data: {
            message: 'ok',
            data: { questions: BANK.filter((q) => ids.includes(q.id)) },
          },
        };
      }
      if (url === '/activity-drafts') {
        log.drafts.push({
          method: 'POST',
          questionIds: body?.questionIds as string[] | undefined,
        });
        return {
          data: {
            message: 'ok',
            data: {
              draft: {
                id: 'draft-1',
                type: body?.type ?? 'RASCUNHO',
                title: body?.title ?? '',
                creatorUserInstitutionId: 'institution-1',
                subjectId: body?.subjectId ?? '',
                filters: body?.filters ?? {},
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            },
          },
        };
      }
      if (url.startsWith('/activities')) {
        log.activities.push(url);
        return { data: { message: 'ok', data: { id: 'activity-1' } } };
      }
      return { data: { data: [] } };
    },
    patch: async (url: string, body?: Record<string, unknown>) => {
      if (url.startsWith('/activity-drafts/')) {
        log.drafts.push({
          method: 'PATCH',
          questionIds: body?.questionIds as string[] | undefined,
        });
        return {
          data: {
            message: 'ok',
            data: {
              draft: {
                id: url.split('/').pop(),
                type: body?.type ?? 'RASCUNHO',
                title: body?.title ?? '',
                creatorUserInstitutionId: 'institution-1',
                subjectId: body?.subjectId ?? '',
                filters: body?.filters ?? {},
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            },
          },
        };
      }
      log.feedback.push({ url, body });
      return { data: {} };
    },
    put: async () => ({ data: {} }),
    delete: async () => ({ data: {} }),
  };
  return api as unknown as BaseApiClient;
};

/**
 * Turns the assistant's flags on (or off) and signs a teacher in while the
 * story is open
 * @param {boolean} enabled - "Criação de atividade com IA" on
 * @returns {boolean} Whether the stores are ready
 */
const useAssistantModules = (enabled: boolean): boolean => {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    useModulesStore.setState({
      modules: {
        ...DEFAULT_MODULES,
        aiAssistant: {
          ...DEFAULT_MODULES.aiAssistant,
          enabled,
          activityCreation: enabled,
        },
      },
    });
    useAuthStore.setState({ user: { id: 'user-1', name: 'Ana Souza' } });
    setReady(true);
    return () => {
      useModulesStore.setState({ modules: DEFAULT_MODULES });
      useAuthStore.setState({ user: null });
    };
  }, [enabled]);
  return ready;
};

const Playground = ({
  enabled = true,
  mode = 'ok',
}: {
  enabled?: boolean;
  mode?: FakeMode;
}) => {
  const ready = useAssistantModules(enabled);
  const api = useMemo(() => buildFakeApi(mode), [mode]);
  if (!ready) return null;
  return (
    <MemoryRouter>
      <div className="h-screen w-full">
        <CreateActivity
          apiClient={api}
          institutionId="institution-1"
          isDark={false}
        />
      </div>
      <Toaster />
    </MemoryRouter>
  );
};

/** "Criar com IA" ao lado do título: abra o painel e peça uma atividade */
export const Assistente: Story = () => <Playground />;

/** A instituição sem a flag: a tela é a de antes, sem "Criar com IA" */
export const Desligado: Story = () => <Playground enabled={false} />;

/** A primeira pergunta falha; "Tentar novamente" a reenvia */
export const FalhaNaPrimeiraPergunta: Story = () => (
  <Playground mode="failOnce" />
);

/**
 * A caixa do pedido sozinha, com um microfone de exemplo: o da AE-3411 entra
 * no mesmo lugar e dá vez ao enviar quando há texto
 */
export const CaixaComMicrofone: Story = () => {
  const api = useMemo(() => buildFakeApi('ok'), []);
  const [sent, setSent] = useState<string[]>([]);
  return (
    <div className="flex w-[680px] flex-col gap-4 p-6">
      <ActivityAssistantComposer
        apiClient={api}
        state={{
          disabled: false,
          isNewConversation: true,
          send: (text) => setSent((current) => [...current, text]),
        }}
        isExam={false}
        filterLabels={null}
        subjectIds={[]}
        voiceButton={
          <IconButton
            aria-label="Falar o pedido"
            icon={<MicrophoneIcon size={22} />}
          />
        }
      />
      <ul data-testid="sent-prompts">
        {sent.map((text) => (
          <li key={text}>{text}</li>
        ))}
      </ul>
    </div>
  );
};
