import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import type { BaseApiClient } from '../../types/api';
import type { AiAssistantMessage } from '../../types/aiAssistant';
import { AiAssistantProvider } from './AiAssistantProvider';
import { AiAssistantButton, AiAssistantPanel } from './AiAssistantPanel';
import { AiAssistantLoading } from './AiAssistantParts';
import { AI_ASSISTANT_ACTIVITY_LOADING_MESSAGES } from './aiAssistant.utils';

const USAGE = {
  questionsUsed: 28,
  questionsLimit: 100,
  questionsRemaining: 72,
  renewsAt: '2026-12-01T03:00:00.000Z',
};

const ANSWER = {
  id: 'a-1',
  content: '| Turma | Nota |\n|---|---|\n| 3º A | 2.0 |',
  createdAt: '2026-11-29T12:35:00.000Z',
  aiGenerated: true,
  sources: [
    {
      tool: 'get_simulated_overview',
      label: 'Simulados',
      filtersLabel: 'Último ano',
      dataUpdatedAt: '2026-11-20T12:00:00.000Z',
    },
  ],
  actionPlanDraft: {
    title: 'Reforço',
    description: 'Revisar frações.',
    origin: 'Assistente de IA',
    suggestedDeadline: null,
  },
  insufficientData: false,
  feedback: null,
  actionPlanId: null,
};

/** An API client answering the assistant routes */
function makeApi(overrides: Partial<Record<string, jest.Mock>> = {}) {
  const api = {
    get: jest.fn(async (url: string) => {
      if (url === '/ai-assistant/usage/me') return { data: { data: USAGE } };
      if (url === '/action-plans/assignees') return { data: { data: [] } };
      if (url === '/action-plans/reach-options') {
        return {
          data: { data: { required: false, schools: [], schoolGroups: [] } },
        };
      }
      if (url === '/ai-assistant/conversations') {
        return {
          data: {
            data: {
              conversations: [
                {
                  id: 'c-9',
                  title: 'Conversa antiga',
                  lastMessageAt: '2025-05-05T12:35:00Z',
                },
              ],
            },
          },
        };
      }
      return {
        data: {
          data: {
            messages: [
              {
                id: 'q-9',
                role: 'user',
                content: 'Pergunta antiga',
                createdAt: '2025-05-05T12:35:00Z',
              },
              { ...ANSWER, id: 'a-9', role: 'model', feedback: 'helpful' },
            ],
          },
        },
      };
    }),
    post: jest.fn(async () => ({
      data: {
        data: {
          conversationId: 'c-1',
          question: {
            id: 'q-1',
            content: 'Como vai?',
            createdAt: '2026-11-29T12:35:00.000Z',
          },
          answer: ANSWER,
          usage: { ...USAGE, questionsUsed: 99, questionsRemaining: 1 },
        },
      },
    })),
    patch: jest.fn(async () => ({ data: {} })),
    put: jest.fn(async () => ({ data: {} })),
    delete: jest.fn(async () => ({ data: {} })),
    ...overrides,
  };
  return api as unknown as BaseApiClient & typeof api;
}

const renderPanel = (api = makeApi()) => {
  render(
    <AiAssistantProvider apiClient={api}>
      <AiAssistantButton />
      <AiAssistantPanel userName="Ana Souza" isManager />
    </AiAssistantProvider>
  );
  return api;
};

/** A suggested question of the reports, absent from "Criar atividade" */
const AI_SUGGESTION_SAMPLE =
  'Quais escolas tiveram desempenho mais baixo no último simulado?';

const open = async () =>
  userEvent.click(screen.getByRole('button', { name: 'Assistente' }));

describe('AiAssistantPanel (AE-3362)', () => {
  it('marks the page while open, for the support bubble to get out of the way', async () => {
    renderPanel();
    expect(document.documentElement.dataset.aiAssistant).toBeUndefined();
    await open();
    expect(document.documentElement.dataset.aiAssistant).toBe('open');

    await userEvent.click(
      screen.getByRole('button', { name: 'Fechar assistente' })
    );
    expect(document.documentElement.dataset.aiAssistant).toBeUndefined();
  });

  it('opens from the button, which hides, and greets with the balance', async () => {
    renderPanel();
    await open();

    expect(screen.queryByRole('button', { name: 'Assistente' })).toBeNull();
    expect(
      screen.getByText('Olá, Ana! Como posso ajudar?')
    ).toBeInTheDocument();
    expect(
      await screen.findByText('Você tem 72 perguntas')
    ).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('Fechar assistente'));
    // Same colors as "Criar plano com IA" (`primary-500`)
    expect(screen.getByRole('button', { name: 'Assistente' })).toHaveClass(
      'bg-primary-500'
    );
  });

  it('asks a suggestion and shows the answer with its strip, sources, rating and near-limit alert', async () => {
    const api = renderPanel();
    await open();

    await userEvent.click(
      screen.getByText(
        'Quais escolas tiveram desempenho mais baixo no último simulado?'
      )
    );

    expect(api.post).toHaveBeenCalledWith('/ai-assistant/messages', {
      question:
        'Quais escolas tiveram desempenho mais baixo no último simulado?',
    });
    expect(
      await screen.findByText(
        'Resposta gerada por IA. Revise as informações antes de usar.'
      )
    ).toBeInTheDocument();
    expect(screen.getByText('29 Novembro 2026 • 9:35')).toBeInTheDocument();
    expect(
      screen.getByText('Você tem mais 1 pergunta neste mês.')
    ).toBeInTheDocument();

    await userEvent.click(screen.getByText('Fontes e filtros usados'));
    expect(screen.getByText('Simulados')).toBeInTheDocument();
    expect(screen.getByText('Último ano')).toBeInTheDocument();

    await userEvent.click(screen.getByLabelText('Resposta útil'));
    expect(api.patch).toHaveBeenCalledWith(
      '/ai-assistant/messages/a-1/feedback',
      { feedback: 'helpful' }
    );
    await userEvent.click(screen.getByLabelText('Resposta útil'));
    expect(api.patch).toHaveBeenLastCalledWith(
      '/ai-assistant/messages/a-1/feedback',
      { feedback: null }
    );
  });

  it('drafts the plan of the one school its sources were read for, kept with its creator (AE-3387)', async () => {
    const answer = {
      ...ANSWER,
      sources: ANSWER.sources.map((source) => ({
        ...source,
        filters: { schoolIds: ['school-a'] },
      })),
    };
    const api = renderPanel(
      makeApi({
        post: jest.fn(async (url: string) => ({
          data: {
            data:
              url === '/action-plans'
                ? { id: 'plan-1' }
                : {
                    conversationId: 'c-1',
                    question: {
                      id: 'q-1',
                      content: 'Como vai?',
                      createdAt: '2026-11-29T12:35:00.000Z',
                    },
                    answer,
                    usage: USAGE,
                  },
          },
        })),
      })
    );
    await open();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Como vai?{enter}'
    );

    const card = await screen.findByTestId('ai-assistant-plan-card');
    await userEvent.click(
      within(card).getByRole('button', { name: 'Criar plano de ação' })
    );
    expect(
      screen.queryByRole('button', { name: 'Responsável' })
    ).not.toBeInTheDocument();
    fireEvent.change(screen.getByTestId('action-plan-deadline-input'), {
      target: { value: '2099-12-31' },
    });
    await userEvent.click(screen.getByRole('button', { name: 'Criar plano' }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        '/action-plans',
        expect.objectContaining({ schoolId: 'school-a' })
      )
    );
    expect(api.post).not.toHaveBeenCalledWith(
      '/action-plans',
      expect.objectContaining({
        responsibleUserInstitutionId: expect.anything(),
      })
    );
  });

  it('opens the plan form filled with the draft, without saving it', async () => {
    const api = renderPanel();
    await open();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Como vai?{enter}'
    );

    const card = await screen.findByTestId('ai-assistant-plan-card');
    await userEvent.click(
      within(card).getByRole('button', { name: 'Criar plano de ação' })
    );

    expect(screen.getByDisplayValue('Reforço')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Revisar frações.')).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledTimes(1);
  });

  it('blocks the input with the red alert when the limit is reached', async () => {
    const error = Object.assign(new Error('429'), {
      response: {
        status: 429,
        data: {
          message: 'limite',
          limit: 'USER_QUESTIONS',
          renewsAt: '2026-12-01T03:00:00.000Z',
        },
      },
    });
    renderPanel(makeApi({ post: jest.fn().mockRejectedValue(error) }));
    await open();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Oi{enter}'
    );

    expect(
      await screen.findByText(
        'Você atingiu o limite de 100 perguntas. Renova em 1º de dezembro.'
      )
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Mensagem para o assistente')).toBeDisabled();
  });

  it('shows the error state on 502, keeping the question', async () => {
    const error = Object.assign(new Error('502'), {
      response: { status: 502, data: { message: 'Instabilidade.' } },
    });
    renderPanel(makeApi({ post: jest.fn().mockRejectedValue(error) }));
    await open();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Oi{enter}'
    );

    expect(
      await screen.findByText('Não foi possível gerar a resposta')
    ).toBeInTheDocument();
    expect(screen.getByText('Oi')).toBeInTheDocument();
    expect(screen.queryByLabelText('Resposta útil')).toBeNull();
  });

  it('asks again with "Tentar novamente", in place of the failed answer (AE-3398)', async () => {
    const error = Object.assign(new Error('502'), {
      response: { status: 502, data: { message: 'Instabilidade.' } },
    });
    const api = makeApi();
    const answered = api.post.getMockImplementation();
    api.post
      .mockRejectedValueOnce(error)
      .mockImplementationOnce(answered as never);
    renderPanel(api);
    await open();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Oi{enter}'
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Tentar novamente' })
    );

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
    expect(api.post).toHaveBeenLastCalledWith('/ai-assistant/messages', {
      question: 'Oi',
    });
    expect(await screen.findByText('Como vai?')).toBeInTheDocument();
    expect(
      screen.queryByText('Não foi possível gerar a resposta')
    ).not.toBeInTheDocument();
    // The failed question left with its answer: the one asked again replaced it
    expect(screen.queryByText('Oi')).not.toBeInTheDocument();
  });

  it('keeps the failed question when the retry hits the limit', async () => {
    const failed = Object.assign(new Error('502'), {
      response: { status: 502, data: { message: 'Instabilidade.' } },
    });
    const limited = Object.assign(new Error('429'), {
      response: {
        status: 429,
        data: {
          message: 'limite',
          limit: 'INSTITUTION_TOKENS',
          renewsAt: '2026-12-01T03:00:00.000Z',
        },
      },
    });
    const api = makeApi({
      post: jest
        .fn()
        .mockRejectedValueOnce(failed)
        .mockRejectedValueOnce(limited),
    });
    renderPanel(api);
    await open();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Oi{enter}'
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Tentar novamente' })
    );

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(screen.getByLabelText('Mensagem para o assistente')).toBeDisabled()
    );
    expect(screen.getByText('Oi')).toBeInTheDocument();
    expect(screen.getByTestId('ai-assistant-answer-error')).toHaveTextContent(
      'Instabilidade.'
    );
  });

  describe('an answer that arrives after another conversation was opened', () => {
    const failedIn = (conversationId: string) =>
      Object.assign(new Error('502'), {
        response: {
          status: 502,
          data: { message: 'Instabilidade.', conversationId },
        },
      });

    /** Asks in a new conversation, holds the retry and opens "Conversa antiga" */
    const retryThenOpenOther = async (api: ReturnType<typeof makeApi>) => {
      let settle: (outcome: {
        error?: unknown;
        value?: unknown;
      }) => void = () => {};
      const held = new Promise((resolve, reject) => {
        settle = ({ error, value }) => (error ? reject(error) : resolve(value));
      });
      api.post
        .mockRejectedValueOnce(failedIn('c-a'))
        .mockImplementationOnce(() => held as never);
      renderPanel(api);
      await open();
      await userEvent.type(
        screen.getByLabelText('Mensagem para o assistente'),
        'Oi{enter}'
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Tentar novamente' })
      );
      await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));

      await userEvent.click(screen.getByLabelText('Mostrar histórico'));
      await act(async () => {
        jest.advanceTimersByTime(400);
      });
      await userEvent.click(await screen.findByText('Conversa antiga'));
      expect(await screen.findByText('Pergunta antiga')).toBeInTheDocument();
      return settle;
    };

    beforeEach(() => {
      jest.useFakeTimers({ advanceTimers: true });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('keeps a late failure out of the open conversation and its next question', async () => {
      const api = makeApi();
      const answered = api.post.getMockImplementation();
      const settle = await retryThenOpenOther(api);

      await act(async () => settle({ error: failedIn('c-a') }));

      expect(
        screen.queryByText('Não foi possível gerar a resposta')
      ).not.toBeInTheDocument();
      api.post.mockImplementationOnce(answered as never);
      await userEvent.type(
        screen.getByLabelText('Mensagem para o assistente'),
        'E agora?{enter}'
      );
      await waitFor(() => expect(api.post).toHaveBeenCalledTimes(3));
      expect(api.post).toHaveBeenLastCalledWith('/ai-assistant/messages', {
        question: 'E agora?',
        conversationId: 'c-9',
      });
    });

    it('keeps a late answer out of the open conversation, still counting it', async () => {
      const api = makeApi();
      const answered = api.post.getMockImplementation() as () => Promise<{
        data: { data: object };
      }>;
      const settle = await retryThenOpenOther(api);

      await act(async () => settle({ value: await answered() }));

      expect(screen.queryByText('Como vai?')).not.toBeInTheDocument();
      expect(screen.getByText('Pergunta antiga')).toBeInTheDocument();
      expect(screen.getByTestId('ai-assistant-usage-card')).toHaveTextContent(
        'Resta 1 pergunta neste mês.'
      );
    });
  });

  describe('a conversation that loads after leaving it', () => {
    /** "Lenta" loads only on `release()`; "Rápida" at once */
    const renderWithSlowConversation = async () => {
      let release: () => void = () => {};
      const slow = new Promise<void>((resolve) => {
        release = resolve;
      });
      const api = makeApi();
      const fallback = api.get.getMockImplementation() as (
        url: string
      ) => Promise<unknown>;
      const messagesOf = (id: string, content: string) => ({
        data: {
          data: {
            messages: [
              {
                id: `q-${id}`,
                role: 'user',
                content,
                createdAt: '2025-05-05T12:35:00Z',
              },
            ],
          },
        },
      });
      const get = async (url: string) => {
        if (url === '/ai-assistant/conversations') {
          return {
            data: {
              data: {
                conversations: [
                  { id: 'c-slow', title: 'Lenta', lastMessageAt: null },
                  { id: 'c-fast', title: 'Rápida', lastMessageAt: null },
                ],
              },
            },
          };
        }
        if (url === '/ai-assistant/conversations/c-slow') {
          await slow;
          return messagesOf('slow', 'Pergunta da lenta');
        }
        if (url === '/ai-assistant/conversations/c-fast') {
          return messagesOf('fast', 'Pergunta da rápida');
        }
        return fallback(url);
      };
      api.get.mockImplementation(get as never);
      renderPanel(api);
      await open();
      await userEvent.click(screen.getByLabelText('Mostrar histórico'));
      await act(async () => {
        jest.advanceTimersByTime(400);
      });
      await userEvent.click(await screen.findByText('Lenta'));
      return release;
    };

    beforeEach(() => {
      jest.useFakeTimers({ advanceTimers: true });
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    it('shows the conversation opened last, even when the one before loads later', async () => {
      const release = await renderWithSlowConversation();

      await userEvent.click(screen.getByText('Rápida'));
      expect(await screen.findByText('Pergunta da rápida')).toBeInTheDocument();
      await act(async () => release());

      expect(screen.getByText('Pergunta da rápida')).toBeInTheDocument();
      expect(screen.queryByText('Pergunta da lenta')).not.toBeInTheDocument();
    });

    it('welcomes a new conversation started before the load ends', async () => {
      const release = await renderWithSlowConversation();

      await userEvent.click(
        screen.getByRole('button', { name: /Nova conversa/ })
      );
      expect(
        await screen.findByText('Olá, Ana! Como posso ajudar?')
      ).toBeInTheDocument();
      await act(async () => release());

      expect(
        screen.getByText('Olá, Ana! Como posso ajudar?')
      ).toBeInTheDocument();
      expect(screen.queryByText('Pergunta da lenta')).not.toBeInTheDocument();
    });
  });

  it('asks again in the conversation the failed first question was saved in', async () => {
    const error = Object.assign(new Error('502'), {
      response: {
        status: 502,
        data: { message: 'Instabilidade.', conversationId: 'c-saved' },
      },
    });
    const api = makeApi();
    const answered = api.post.getMockImplementation();
    api.post
      .mockRejectedValueOnce(error)
      .mockImplementationOnce(answered as never);
    renderPanel(api);
    await open();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Oi{enter}'
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Tentar novamente' })
    );

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
    expect(api.post).toHaveBeenNthCalledWith(1, '/ai-assistant/messages', {
      question: 'Oi',
    });
    expect(api.post).toHaveBeenLastCalledWith('/ai-assistant/messages', {
      question: 'Oi',
      conversationId: 'c-saved',
    });
  });

  it('shows the server timeout as the instability, not its own words', async () => {
    const error = Object.assign(new Error('503'), {
      response: {
        status: 503,
        data: {
          message:
            "Request timed out after 55000 ms on route '/ai-assistant/messages'",
        },
      },
    });
    renderPanel(makeApi({ post: jest.fn().mockRejectedValue(error) }));
    await open();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Oi{enter}'
    );

    expect(
      await screen.findByText(
        'Houve uma instabilidade ao consultar os relatórios. Nenhuma pergunta foi descontada.'
      )
    ).toBeInTheDocument();
    expect(screen.queryByText(/Request timed out/)).toBeNull();
  });

  it('searches with the design system field and clears it with its own button (AE-3401)', async () => {
    jest.useFakeTimers({ advanceTimers: true });
    const api = renderPanel();
    await open();
    await userEvent.click(screen.getByLabelText('Mostrar histórico'));

    const field = screen.getByRole('searchbox', { name: 'Buscar conversas' });
    // type="search" is what drew the browser's own "×"
    expect(field).toHaveAttribute('type', 'text');
    await userEvent.type(field, 'antiga');
    await userEvent.click(screen.getByRole('button', { name: 'Limpar busca' }));
    await act(async () => {
      jest.advanceTimersByTime(400);
    });

    expect(field).toHaveValue('');
    expect(api.get).toHaveBeenLastCalledWith('/ai-assistant/conversations', {
      params: { page: 1, limit: 50 },
    });
    jest.useRealTimers();
  });

  it('lists, searches, reopens and deletes conversations from the history', async () => {
    jest.useFakeTimers({ advanceTimers: true });
    const api = renderPanel();
    await open();
    await userEvent.click(screen.getByLabelText('Mostrar histórico'));
    await act(async () => {
      jest.advanceTimersByTime(400);
    });

    expect(await screen.findByText('Conversa antiga')).toBeInTheDocument();
    expect(
      await screen.findByTestId('ai-assistant-usage-card')
    ).toHaveTextContent('Restam 72 perguntas neste mês.');

    await userEvent.type(screen.getByLabelText('Buscar conversas'), 'antiga');
    await act(async () => {
      jest.advanceTimersByTime(400);
    });
    expect(api.get).toHaveBeenCalledWith('/ai-assistant/conversations', {
      params: { page: 1, limit: 50, search: 'antiga' },
    });

    await userEvent.click(screen.getByText('Conversa antiga'));
    expect(await screen.findByText('Pergunta antiga')).toBeInTheDocument();
    expect(screen.getByLabelText('Resposta útil')).toHaveAttribute(
      'aria-pressed',
      'true'
    );

    // The trash of the row (AE-3402), no "⋮" menu in between
    expect(screen.queryByLabelText(/Opções da conversa/)).toBeNull();
    await userEvent.click(
      screen.getByRole('button', { name: 'Excluir conversa Conversa antiga' })
    );
    await userEvent.click(
      within(
        (await screen.findByText('Apagar conversa?')).closest(
          'dialog'
        ) as HTMLElement
      ).getByRole('button', { name: 'Apagar' })
    );
    await waitFor(() =>
      expect(api.delete).toHaveBeenCalledWith('/ai-assistant/conversations/c-9')
    );
    jest.useRealTimers();
  });
});

describe('AiAssistantPanel in "Criar atividade" (AE-3409)', () => {
  const ACTIVITY_STATE = {
    activityType: 'ATIVIDADE' as const,
    draftId: 'draft-1',
    questionIds: ['q-1'],
    filters: { subjectId: ['s-1'] },
  };
  const PROPOSAL_ANSWER = {
    ...ANSWER,
    content: 'Pronto.',
    actionPlanDraft: null,
    sources: [],
    activityProposal: { add: ['q-2'], replace: [] },
  };

  const renderActivityPanel = ({
    api = makeApi(),
    renderComposer,
    // The screen puts every proposed question into the preview
    onAnswer = jest.fn((answer: AiAssistantMessage) => ({
      ...answer,
      appliedActivityProposal: answer.activityProposal ?? undefined,
    })),
    blockedReason,
  }: {
    api?: ReturnType<typeof makeApi>;
    renderComposer?: Parameters<typeof AiAssistantPanel>[0]['renderComposer'];
    onAnswer?: jest.Mock;
    blockedReason?: string | null;
  } = {}) => {
    const onOpenChange = jest.fn();
    const getActivityState = jest.fn(() => ACTIVITY_STATE);
    render(
      <AiAssistantProvider
        apiClient={api}
        context="ACTIVITY_CREATE"
        getActivityState={getActivityState}
        onAnswer={onAnswer}
        onOpenChange={onOpenChange}
        blockedReason={blockedReason}
      >
        <AiAssistantButton label="Criar com IA" size="small" />
        <AiAssistantPanel
          userName="Ana Souza"
          isManager={false}
          suggestions={[]}
          welcomeDescription="Crie atividades para os estudantes."
          renderComposer={renderComposer}
        />
      </AiAssistantProvider>
    );
    return { api, onAnswer, onOpenChange, getActivityState };
  };

  const openActivity = () =>
    userEvent.click(screen.getByRole('button', { name: 'Criar com IA' }));

  it('greets with its own text and no suggested questions, and reports opening and closing', async () => {
    const { onOpenChange } = renderActivityPanel();
    expect(onOpenChange).not.toHaveBeenCalled();
    await openActivity();
    expect(onOpenChange).toHaveBeenLastCalledWith(true);
    expect(
      await screen.findByText('Crie atividades para os estudantes.')
    ).toBeInTheDocument();
    expect(screen.queryByText(AI_SUGGESTION_SAMPLE)).not.toBeInTheDocument();

    await userEvent.click(
      screen.getByRole('button', { name: 'Fechar assistente' })
    );
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('asks with the context and the activity on screen, and hands the answer over', async () => {
    let answer: (value: unknown) => void = () => undefined;
    const api = makeApi({
      post: jest.fn(
        () =>
          new Promise((resolve) => {
            answer = resolve;
          })
      ),
    });
    const { onAnswer, getActivityState } = renderActivityPanel({ api });
    await openActivity();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Crie uma atividade{Enter}'
    );
    expect(getActivityState).toHaveBeenCalledTimes(1);
    expect(api.post).toHaveBeenCalledWith('/ai-assistant/messages', {
      question: 'Crie uma atividade',
      context: 'ACTIVITY_CREATE',
      activityState: ACTIVITY_STATE,
    });
    expect(screen.getByText('Procurando questões...')).toBeInTheDocument();

    await act(async () =>
      answer({
        data: {
          data: {
            conversationId: 'c-1',
            question: {
              id: 'q-1',
              content: 'Crie uma atividade',
              createdAt: '2026-12-11T12:00:00.000Z',
            },
            answer: PROPOSAL_ANSWER,
            usage: USAGE,
          },
        },
      })
    );
    expect(onAnswer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'a-1',
        activityProposal: { add: ['q-2'], replace: [] },
      })
    );
    expect(
      await screen.findByTestId('ai-assistant-activity-added')
    ).toBeInTheDocument();

    // A quick reply is the next question, and spends the chips
    await userEvent.click(
      screen.getByRole('button', { name: 'Trocar questão' })
    );
    expect(api.post).toHaveBeenLastCalledWith('/ai-assistant/messages', {
      question: 'Trocar questão',
      conversationId: 'c-1',
      context: 'ACTIVITY_CREATE',
      activityState: ACTIVITY_STATE,
    });
    await waitFor(() =>
      expect(
        screen.getAllByRole('button', { name: 'Trocar questão' })[0]
      ).toHaveAttribute('aria-pressed', 'true')
    );
  });

  it('lists only the conversations of its context', async () => {
    const { api } = renderActivityPanel();
    await openActivity();
    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar histórico' })
    );
    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith('/ai-assistant/conversations', {
        params: { page: 1, limit: 50, context: 'ACTIVITY_CREATE' },
      })
    );
  });

  it('shows an empty history when the conversations fail to load', async () => {
    const working = makeApi();
    const api = makeApi({
      get: jest.fn(async (url: string) => {
        if (url === '/ai-assistant/conversations') throw new Error('offline');
        return working.get(url);
      }),
    });
    renderActivityPanel({ api });
    await openActivity();
    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar histórico' })
    );
    await waitFor(() =>
      expect(api.get).toHaveBeenCalledWith(
        '/ai-assistant/conversations',
        expect.anything()
      )
    );
    expect(screen.queryByText('Conversa antiga')).not.toBeInTheDocument();
  });

  /** The POST of the assistant answering with PROPOSAL_ANSWER */
  const proposalPost = () =>
    jest.fn(async () => ({
      data: {
        data: {
          conversationId: 'c-1',
          question: {
            id: 'q-1',
            content: 'Crie uma atividade',
            createdAt: '2026-12-11T12:00:00.000Z',
          },
          answer: PROPOSAL_ANSWER,
          usage: USAGE,
        },
      },
    }));

  it('waits for the preview before showing the answer and taking another question (AE-3410)', async () => {
    let landed: (value: unknown) => void = () => undefined;
    const onAnswer = jest.fn(
      () =>
        new Promise((resolve) => {
          landed = resolve;
        })
    );
    const api = makeApi({ post: proposalPost() });
    renderActivityPanel({ api, onAnswer });
    await openActivity();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Crie uma atividade{Enter}'
    );
    await waitFor(() => expect(onAnswer).toHaveBeenCalledTimes(1));

    // The questions are still on their way to the preview
    expect(screen.getByTestId('ai-assistant-loading')).toBeInTheDocument();
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
    expect(screen.getByLabelText('Mensagem para o assistente')).toBeDisabled();

    // Only the swap entered: the card says so, not the proposed addition
    await act(async () =>
      landed({
        ...PROPOSAL_ANSWER,
        appliedActivityProposal: {
          add: [],
          replace: [{ outQuestionId: 'q-1', inQuestionId: 'q-3' }],
        },
      })
    );
    expect(
      await screen.findByTestId('ai-assistant-activity-replaced')
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('ai-assistant-loading')
    ).not.toBeInTheDocument();
    expect(
      screen.getByLabelText('Mensagem para o assistente')
    ).not.toBeDisabled();
  });

  it('shows no result when nothing entered the preview', async () => {
    const onAnswer = jest.fn(async () => ({
      ...PROPOSAL_ANSWER,
      appliedActivityProposal: { add: [], replace: [] },
    }));
    renderActivityPanel({ api: makeApi({ post: proposalPost() }), onAnswer });
    await openActivity();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Crie uma atividade{Enter}'
    );

    expect(await screen.findByText('Pronto.')).toBeInTheDocument();
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
  });

  it('claims nothing entered the preview when the screen cannot apply it', async () => {
    const onAnswer = jest.fn(async () => {
      throw new Error('preview unavailable');
    });
    renderActivityPanel({ api: makeApi({ post: proposalPost() }), onAnswer });
    await openActivity();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Crie uma atividade{Enter}'
    );

    expect(await screen.findByText('Pronto.')).toBeInTheDocument();
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
    expect(
      screen.getByLabelText('Mensagem para o assistente')
    ).not.toBeDisabled();
  });

  it('says why it takes no question and sends nothing while blocked', async () => {
    const api = makeApi();
    renderActivityPanel({
      api,
      blockedReason:
        'A prévia tem 101 questões e o assistente trabalha com até 100. Remova 1 questão para continuar a conversa.',
      renderComposer: (state) => (
        <button
          type="button"
          disabled={state.disabled}
          onClick={() => state.send('Crie uma atividade')}
        >
          Pedir
        </button>
      ),
    });
    await openActivity();

    expect(
      await screen.findByTestId('ai-assistant-limit-warning')
    ).toHaveTextContent('Remova 1 questão para continuar a conversa.');
    const ask = screen.getByRole('button', { name: 'Pedir' });
    expect(ask).toBeDisabled();
    // Even a send that skips the disabled box goes nowhere
    ask.removeAttribute('disabled');
    await userEvent.click(ask);
    expect(api.post).not.toHaveBeenCalled();
    expect(screen.queryByText('Crie uma atividade')).not.toBeInTheDocument();
  });

  /** "Frações" of another subject, as #1073 suggests it */
  const THEMES_ANSWER = {
    ...ANSWER,
    id: 'a-themes',
    content: 'Gostaria de criar a atividade com quais desses outros temas?',
    actionPlanDraft: null,
    sources: [],
    insufficientData: true,
    themeSuggestions: {
      themeOptions: [
        {
          id: 't-fracoes',
          level: 'TOPIC',
          text: 'Frações',
          filters: { subjectId: ['s-mat'], topicId: ['t-fracoes'] },
        },
        {
          id: 'c-porcentagem',
          level: 'CONTENT',
          text: 'Porcentagem',
          filters: {
            subjectId: ['s-mat'],
            topicId: ['t-razao'],
            subtopicId: ['st-razao'],
            contentId: ['c-porcentagem'],
          },
        },
      ],
      sources: [],
    },
  };

  /** A POST of the assistant answering with `answer` */
  const answered = (answer: object, id: string) => ({
    data: {
      data: {
        conversationId: 'c-1',
        question: {
          id: `q-${id}`,
          content: 'Pergunta',
          createdAt: '2026-12-14T12:00:00.000Z',
        },
        answer: { ...answer, id: `a-${id}` },
        usage: USAGE,
      },
    },
  });

  /** The screen's filters of a request of topics: theirs, the rest kept */
  const SCREEN_WITH_BANK = {
    ...ACTIVITY_STATE,
    filters: {
      questionType: ['ALTERNATIVA'],
      questionBankYearId: ['enem-2026'],
      subjectId: ['s-1'],
      topicId: ['t-1'],
    },
  };

  const pickThemesAndSend = async () => {
    const themes = await screen.findByTestId('ai-assistant-themes');
    await userEvent.click(
      within(themes).getByRole('button', { name: 'Frações' })
    );
    await userEvent.click(
      within(themes).getByRole('button', { name: 'Porcentagem' })
    );
    await userEvent.click(
      within(themes).getByRole('button', {
        name: 'Crie com temas selecionados',
      })
    );
  };

  const TOPICS_FILTERS = {
    questionType: ['ALTERNATIVA'],
    questionBankYearId: ['enem-2026'],
    subjectId: ['s-mat'],
    topicId: ['t-fracoes', 't-razao'],
    subtopicId: ['st-razao'],
    contentId: ['c-porcentagem'],
  };

  it('searches the topics picked with their filters, keeping the rest of the screen (#1073)', async () => {
    const api = makeApi({
      post: jest
        .fn()
        .mockResolvedValueOnce(answered(THEMES_ANSWER, 'themes'))
        .mockResolvedValueOnce(answered(PROPOSAL_ANSWER, 'built')),
    });
    const { getActivityState } = renderActivityPanel({ api });
    getActivityState.mockReturnValue(SCREEN_WITH_BANK);
    await openActivity();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Crie uma atividade sobre evolução{Enter}'
    );
    await pickThemesAndSend();

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(2));
    expect(api.post).toHaveBeenLastCalledWith('/ai-assistant/messages', {
      question: 'Crie com temas selecionados: Frações e Porcentagem.',
      conversationId: 'c-1',
      context: 'ACTIVITY_CREATE',
      activityState: { ...SCREEN_WITH_BANK, filters: TOPICS_FILTERS },
    });
    // The screen's own filters are left as they were
    expect(SCREEN_WITH_BANK.filters.subjectId).toEqual(['s-1']);
  });

  it('asks again with the same topics from the error card', async () => {
    const api = makeApi({
      post: jest
        .fn()
        .mockResolvedValueOnce(answered(THEMES_ANSWER, 'themes'))
        .mockRejectedValueOnce({ response: { status: 502, data: {} } })
        .mockResolvedValueOnce(answered(PROPOSAL_ANSWER, 'built')),
    });
    const { getActivityState } = renderActivityPanel({ api });
    getActivityState.mockReturnValue(SCREEN_WITH_BANK);
    await openActivity();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Crie uma atividade sobre evolução{Enter}'
    );
    await pickThemesAndSend();
    const card = await screen.findByTestId('ai-assistant-answer-error');

    await userEvent.click(
      within(card).getByRole('button', { name: 'Tentar novamente' })
    );

    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(3));
    expect(api.post).toHaveBeenLastCalledWith(
      '/ai-assistant/messages',
      expect.objectContaining({
        question: 'Crie com temas selecionados: Frações e Porcentagem.',
        activityState: { ...SCREEN_WITH_BANK, filters: TOPICS_FILTERS },
      })
    );
  });

  it('tells a proposal reopened from the history as a suggestion, not as added', async () => {
    const working = makeApi();
    const api = makeApi({
      get: jest.fn(async (url: string) => {
        if (url === '/ai-assistant/conversations/c-9') {
          return {
            data: {
              data: {
                messages: [
                  {
                    id: 'q-9',
                    role: 'user',
                    content: 'Crie uma atividade',
                    createdAt: '2026-12-14T12:00:00Z',
                  },
                  { ...PROPOSAL_ANSWER, id: 'a-9', role: 'model' },
                ],
              },
            },
          };
        }
        return working.get(url);
      }),
    });
    renderActivityPanel({ api });
    await openActivity();
    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar histórico' })
    );
    await userEvent.click(await screen.findByText('Conversa antiga'));

    expect(
      await screen.findByTestId('ai-assistant-activity-suggested')
    ).toHaveTextContent('O assistente sugeriu 1 questão para a atividade.');
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
  });

  it('says the activity could not be generated when the bank fails', async () => {
    const api = makeApi({
      post: jest.fn(async () => {
        throw { response: { status: 502, data: {} } };
      }),
    });
    renderActivityPanel({ api });
    await openActivity();
    await userEvent.type(
      screen.getByLabelText('Mensagem para o assistente'),
      'Crie uma atividade{Enter}'
    );
    const card = await screen.findByTestId('ai-assistant-answer-error');
    expect(card).toHaveTextContent('Não foi possível gerar a atividade');
    expect(card).toHaveTextContent(
      'Houve uma instabilidade ao consultar o banco de questões. Nenhuma pergunta foi descontada.'
    );
  });

  it('draws the host input box with what the panel knows', async () => {
    const renderComposer = jest.fn(({ disabled, isNewConversation, send }) => (
      <button
        type="button"
        data-disabled={String(disabled)}
        data-new={String(isNewConversation)}
        onClick={() => send('Do compositor')}
      >
        Compositor
      </button>
    ));
    const { api } = renderActivityPanel({ renderComposer });
    await openActivity();
    expect(
      screen.queryByLabelText('Mensagem para o assistente')
    ).not.toBeInTheDocument();
    const composer = screen.getByRole('button', { name: 'Compositor' });
    expect(composer).toHaveAttribute('data-new', 'true');
    await waitFor(() =>
      expect(composer).toHaveAttribute('data-disabled', 'false')
    );

    await userEvent.click(composer);
    expect(api.post).toHaveBeenCalledWith(
      '/ai-assistant/messages',
      expect.objectContaining({ question: 'Do compositor' })
    );
    await waitFor(() =>
      expect(
        screen.getByRole('button', { name: 'Compositor' })
      ).toHaveAttribute('data-new', 'false')
    );
  });
});

describe('AiAssistantLoading', () => {
  afterEach(() => {
    jest.useRealTimers();
  });

  it('takes turns between the sentences of its context', () => {
    jest.useFakeTimers();
    render(
      <AiAssistantLoading
        intervalMs={1000}
        messages={AI_ASSISTANT_ACTIVITY_LOADING_MESSAGES}
      />
    );
    const loading = screen.getByTestId('ai-assistant-loading');

    expect(loading).toHaveTextContent('Procurando questões...');
    act(() => {
      jest.advanceTimersByTime(1000);
    });
    expect(loading).toHaveTextContent('Montando a atividade...');
    act(() => {
      jest.advanceTimersByTime(2000);
    });
    expect(loading).toHaveTextContent('Procurando questões...');
  });
});

describe('AiAssistantPanel conversation key (AE-3411)', () => {
  /** The panel with a composer that shows the key it gets */
  const renderKey = async (api = makeApi()) => {
    render(
      <AiAssistantProvider apiClient={api}>
        <AiAssistantButton />
        <AiAssistantPanel
          userName="Ana Souza"
          isManager
          renderComposer={({ conversationKey, send }) => (
            <button
              data-testid="composer"
              data-key={conversationKey}
              onClick={() => send('Como vai?')}
            >
              Perguntar
            </button>
          )}
        />
      </AiAssistantProvider>
    );
    await open();
    await userEvent.click(
      screen.getByRole('button', { name: 'Mostrar histórico' })
    );
    return api;
  };
  const key = () => screen.getByTestId('composer').dataset.key;

  it('changes from an empty conversation to another, without an id', async () => {
    await renderKey();
    const before = key();
    await userEvent.click(
      screen.getByRole('button', { name: 'Nova conversa' })
    );
    expect(key()).not.toBe(before);
  });

  it('stays the same when the first answer brings the id', async () => {
    const api = await renderKey();
    const before = key();
    await userEvent.click(screen.getByTestId('composer'));
    await waitFor(() => expect(api.post).toHaveBeenCalled());
    // The answer is on screen, so its conversation's id has landed
    expect(
      await screen.findByTestId('ai-assistant-plan-card')
    ).toBeInTheDocument();
    expect(key()).toBe(before);
  });

  it('changes again when the conversation opened fails to load', async () => {
    const base = makeApi();
    let failLoad: (error: Error) => void = () => undefined;
    const api = makeApi({
      get: jest.fn((url: string) =>
        url.startsWith('/ai-assistant/conversations/')
          ? new Promise((_, reject) => {
              failLoad = reject;
            })
          : base.get(url)
      ),
    });
    await renderKey(api);
    const empty = key();
    await userEvent.click(await screen.findByText('Conversa antiga'));
    const opened = key();
    expect(opened).not.toBe(empty);

    await act(async () => failLoad(new Error('offline')));
    expect(key()).not.toBe(opened);
  });
});
