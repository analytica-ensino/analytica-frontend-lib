import type { Story } from '@ladle/react';
import { useMemo } from 'react';
import type { BaseApiClient } from '../../types/api';
import {
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantMessage,
  type AiAssistantUsage,
} from '../../types/aiAssistant';
import { AiAssistantProvider } from './AiAssistantProvider';
import { AiAssistantAnswer } from './AiAssistantAnswer';
import { AiAssistantButton, AiAssistantPanel } from './AiAssistantPanel';
import { AiAssistantUsageCard } from './AiAssistantParts';

const RENEWS_AT = '2026-12-01T03:00:00.000Z';

const usageOf = (used: number, limit = 100): AiAssistantUsage => ({
  questionsUsed: used,
  questionsLimit: limit,
  questionsRemaining: Math.max(limit - used, 0),
  renewsAt: RENEWS_AT,
});

const ANSWER = {
  content:
    'As turmas com menor desempenho no último simulado foram:\n\n| Turma | Nota |\n|---|---|\n| 3º A | 4,2 |\n| 2º B | 5,1 |\n\nVale reforçar **frações** e **porcentagem** com essas turmas.',
  aiGenerated: true,
  sources: [
    {
      tool: 'get_simulated_overview',
      label: 'Simulados',
      filtersLabel: 'Último ano, 2 turmas',
      dataUpdatedAt: '2026-11-20T12:00:00.000Z',
    },
  ],
  actionPlanDraft: {
    title: 'Reforço de frações no 3º A',
    description: 'Revisar frações e porcentagem com exercícios guiados.',
    origin: 'Assistente de IA',
    suggestedDeadline: null,
  },
  insufficientData: false,
  feedback: null,
  actionPlanId: null,
};

const CONVERSATIONS = [
  {
    id: 'c-1',
    title: 'Desempenho do 3º A',
    lastMessageAt: '2026-11-29T12:35:00Z',
  },
  {
    id: 'c-2',
    title: 'Alunos com baixa frequência',
    lastMessageAt: '2026-11-20T09:10:00Z',
  },
  {
    id: 'c-3',
    title: 'Comparativo entre escolas',
    lastMessageAt: '2026-10-02T15:00:00Z',
  },
];

type SendMode = 'ok' | 'limit' | 'failed' | 'insufficient';

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * In-memory API client answering the assistant routes, so the stories run
 * the whole flow without a backend.
 */
function buildFakeApi(usage: AiAssistantUsage, mode: SendMode): BaseApiClient {
  let current = usage;
  let counter = 0;
  const conversations = [...CONVERSATIONS];

  const api = {
    get: async (url: string, config?: { params?: Record<string, unknown> }) => {
      await wait(300);
      if (url === '/ai-assistant/usage/me') return { data: { data: current } };
      if (url === '/action-plans/assignees') return { data: { data: [] } };
      if (url === '/ai-assistant/conversations') {
        const search = String(config?.params?.search ?? '').toLowerCase();
        return {
          data: {
            data: {
              conversations: conversations.filter((c) =>
                c.title.toLowerCase().includes(search)
              ),
            },
          },
        };
      }
      return {
        data: {
          data: {
            messages: [
              {
                id: 'q-old',
                role: 'user',
                content: 'Como está o desempenho do 3º A?',
                createdAt: '2026-11-29T12:35:00Z',
              },
              {
                ...ANSWER,
                id: 'a-old',
                role: 'model',
                createdAt: '2026-11-29T12:35:01Z',
                feedback: 'helpful',
              },
            ],
          },
        },
      };
    },
    post: async (url: string, body?: object) => {
      await wait(1500);
      if (mode === 'limit') {
        throw {
          response: {
            status: 429,
            data: {
              message: 'Você atingiu o limite de perguntas deste mês.',
              limit: 'user',
              renewsAt: RENEWS_AT,
            },
          },
        };
      }
      if (mode === 'failed') {
        throw {
          response: {
            status: 502,
            data: { message: 'Não consegui responder agora. Tente de novo.' },
          },
        };
      }
      counter += 1;
      current = usageOf(current.questionsUsed + 1, current.questionsLimit);
      const question = (body as { question?: string })?.question ?? '';
      const now = new Date().toISOString();
      return {
        data: {
          data: {
            conversationId: 'c-new',
            question: { id: `q-${counter}`, content: question, createdAt: now },
            answer: {
              ...ANSWER,
              id: `a-${counter}`,
              createdAt: now,
              ...(mode === 'insufficient' && {
                content:
                  'Não encontrei dados suficientes para responder com segurança.',
                sources: [],
                actionPlanDraft: null,
                insufficientData: true,
              }),
            },
            usage: current,
          },
        },
      };
    },
    patch: async () => ({ data: {} }),
    put: async () => ({ data: {} }),
    delete: async (url: string) => {
      const id = url.split('/').pop();
      const index = conversations.findIndex((c) => c.id === id);
      if (index >= 0) conversations.splice(index, 1);
      return { data: {} };
    },
  };
  return api as unknown as BaseApiClient;
}

const Playground = ({
  usage,
  mode = 'ok',
  isManager = true,
  dictation = false,
}: {
  usage: AiAssistantUsage;
  mode?: SendMode;
  isManager?: boolean;
  dictation?: boolean;
}) => {
  const api = useMemo(() => buildFakeApi(usage, mode), [usage, mode]);
  return (
    <AiAssistantProvider apiClient={api}>
      <div className="flex h-[90vh] w-full bg-background-50">
        <div className="flex flex-1 items-start justify-end p-6">
          <AiAssistantButton />
        </div>
        <AiAssistantPanel
          userName="Ana Souza"
          isManager={isManager}
          dictation={dictation}
        />
      </div>
    </AiAssistantProvider>
  );
};

/** Clique em "Assistente" e faça uma pergunta */
export const Gestor: Story = () => <Playground usage={usageOf(28)} />;

export const Professor: Story = () => (
  <Playground usage={usageOf(10)} isManager={false} />
);

/** Ditado por voz no campo (AE-3411): toque no microfone e fale */
export const ComDitado: Story = () => (
  <Playground usage={usageOf(28)} dictation />
);

export const PertoDoLimite: Story = () => <Playground usage={usageOf(96)} />;

export const LimiteAtingido: Story = () => (
  <Playground usage={usageOf(100)} mode="limit" />
);

export const FalhaNaResposta: Story = () => (
  <Playground usage={usageOf(28)} mode="failed" />
);

export const DadosInsuficientes: Story = () => (
  <Playground usage={usageOf(28)} mode="insufficient" />
);

export const CardUsoMensal: Story = () => (
  <div className="flex w-80 flex-col gap-2">
    <AiAssistantUsageCard usage={usageOf(28)} />
    <AiAssistantUsageCard usage={usageOf(80)} />
    <AiAssistantUsageCard usage={usageOf(97)} />
    <AiAssistantUsageCard usage={usageOf(100)} />
  </div>
);

const PLAN_ANSWER: AiAssistantMessage = {
  id: 'a-plan',
  role: AI_ASSISTANT_ROLE.ASSISTANT,
  content: ANSWER.content,
  createdAt: '2026-12-08T12:00:00.000Z',
  status: AI_ASSISTANT_MESSAGE_STATUS.OK,
  feedback: null,
  sources: ANSWER.sources,
  actionPlanDraft: ANSWER.actionPlanDraft,
  insufficientData: false,
  actionPlanId: null,
};

/** The "Sugestão de plano de ação" card (AE-3400): to create, then to edit once created */
export const CardPlanoDeAcao: Story = () => (
  <div className="flex max-w-[715px] flex-col gap-10 bg-background p-2">
    <AiAssistantAnswer message={PLAN_ANSWER} onOpenActionPlan={() => {}} />
    <AiAssistantAnswer
      message={{ ...PLAN_ANSWER, id: 'a-plan-created', actionPlanId: 'p-1' }}
      onOpenActionPlan={() => {}}
    />
  </div>
);
