import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AiAssistantAnswer } from './AiAssistantAnswer';
import {
  AI_ASSISTANT_CONTEXT,
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantMessage,
} from '../../types/aiAssistant';
import { AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE } from './aiAssistantApi';

const answer = (
  overrides: Partial<AiAssistantMessage> = {}
): AiAssistantMessage => ({
  id: 'm-2',
  role: AI_ASSISTANT_ROLE.ASSISTANT,
  content: 'A Escola B teve a menor média.',
  createdAt: '2026-12-08T12:00:00.000Z',
  status: AI_ASSISTANT_MESSAGE_STATUS.OK,
  feedback: null,
  sources: [],
  actionPlanDraft: {
    title: 'Retomada das atividades',
    description: 'Engajar as escolas com menor uso.',
    origin: 'Assistente de IA',
    suggestedDeadline: '2026-12-20',
  },
  insufficientData: false,
  actionPlanId: null,
  ...overrides,
});

describe('AiAssistantAnswer action plan card (AE-3400)', () => {
  it('draws the suggestion as the Figma card, with the create button', async () => {
    const onOpenActionPlan = jest.fn();
    const message = answer();
    render(
      <AiAssistantAnswer
        message={message}
        onOpenActionPlan={onOpenActionPlan}
      />
    );

    const card = screen.getByTestId('ai-assistant-plan-card');
    expect(card).toHaveClass('bg-info-900', 'gap-6', 'p-4', 'rounded-xl');
    expect(within(card).getByTestId('ai-assistant-plan-card-icon')).toHaveClass(
      'text-info-500'
    );
    expect(
      within(card).getByText('Sugestão de plano de ação')
    ).toBeInTheDocument();
    expect(
      within(card).getByText('Engajar as escolas com menor uso.')
    ).toBeInTheDocument();

    const button = within(card).getByRole('button', {
      name: 'Criar plano de ação',
    });
    expect(button).toHaveClass('!border-info-100', '!text-info-100');
    expect(
      within(button).getByTestId('ai-assistant-plan-create-icon')
    ).toBeInTheDocument();

    await userEvent.click(button);
    expect(onOpenActionPlan).toHaveBeenCalledWith(message);
  });

  it('offers to edit the plan once it was created', () => {
    render(
      <AiAssistantAnswer
        message={answer({ actionPlanId: 'plan-1' })}
        onOpenActionPlan={jest.fn()}
      />
    );

    const button = screen.getByRole('button', {
      name: 'Editar plano de ação',
    });
    expect(
      within(button).getByTestId('ai-assistant-plan-edit-icon')
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId('ai-assistant-plan-create-icon')
    ).not.toBeInTheDocument();
  });

  it('shows the card without a button when the plan cannot be opened', () => {
    render(<AiAssistantAnswer message={answer()} />);

    expect(screen.getByTestId('ai-assistant-plan-card')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /plano de ação/ })).toBeNull();
  });

  it('shows no card when the answer suggests no plan', () => {
    render(
      <AiAssistantAnswer
        message={answer({ actionPlanDraft: null })}
        onOpenActionPlan={jest.fn()}
      />
    );

    expect(
      screen.queryByTestId('ai-assistant-plan-card')
    ).not.toBeInTheDocument();
  });
});

describe('AiAssistantAnswer failed answer (AE-3398)', () => {
  const failed = (overrides: Partial<AiAssistantMessage> = {}) =>
    answer({
      content:
        'Houve uma instabilidade ao consultar os relatórios. Nenhuma pergunta foi descontada.',
      status: AI_ASSISTANT_MESSAGE_STATUS.ERROR,
      actionPlanDraft: null,
      failed: true,
      ...overrides,
    });

  it('draws the Figma card: border, red warning, reason and "Tentar novamente"', async () => {
    const onRetry = jest.fn();
    render(<AiAssistantAnswer message={failed()} onRetry={onRetry} />);

    const card = screen.getByRole('alert');
    expect(card).toHaveClass('rounded-xl', 'border', 'border-border-200');
    expect(
      within(card).getByTestId('ai-assistant-answer-error-icon')
    ).toHaveClass('text-error-700');
    expect(
      within(card).getByText('Não foi possível gerar a resposta')
    ).toBeInTheDocument();
    expect(
      within(card).getByText(/Houve uma instabilidade/)
    ).toBeInTheDocument();
    // Nothing was generated: no AI strip, no rating
    expect(screen.queryByText(/Resposta gerada por IA/)).toBeNull();
    expect(screen.queryByLabelText('Resposta útil')).toBeNull();

    await userEvent.click(
      within(card).getByRole('button', { name: 'Tentar novamente' })
    );
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('keeps the button disabled while it cannot ask', () => {
    render(
      <AiAssistantAnswer message={failed()} onRetry={jest.fn()} retryDisabled />
    );

    expect(
      screen.getByRole('button', { name: 'Tentar novamente' })
    ).toBeDisabled();
  });

  it('shows a failed answer of a reopened conversation as failed too', () => {
    render(
      <AiAssistantAnswer
        message={failed({ failed: undefined })}
        onRate={jest.fn()}
        onRetry={jest.fn()}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível gerar a resposta'
    );
    expect(screen.queryByLabelText('Resposta útil')).toBeNull();
  });

  it('falls back to the instability message when the failure has no text', () => {
    render(<AiAssistantAnswer message={failed({ content: '' })} />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Houve uma instabilidade ao consultar os relatórios. Nenhuma pergunta foi descontada.'
    );
  });
});

describe('AiAssistantAnswer without enough data (AE-3399)', () => {
  it('draws the warning seal on a red disc, with the text under the title', () => {
    render(
      <AiAssistantAnswer
        message={answer({ insufficientData: true, actionPlanDraft: null })}
      />
    );

    const notice = screen.getByTestId('ai-assistant-insufficient-data');
    expect(
      within(notice).getByTestId('ai-assistant-insufficient-data-icon')
    ).toHaveClass('rounded-full', 'bg-error-600', 'text-white');
    const title = within(notice).getByText('Não encontrei dados suficientes');
    const text = within(notice).getByText(/Ainda não há resultados/);
    // The text is not in the title's row: it starts under the icon
    expect(title.parentElement).not.toContainElement(text);
    expect(screen.getByText(/Resposta gerada por IA/)).toBeInTheDocument();
  });
});

describe('AiAssistantAnswer in "Criar atividade" (AE-3410)', () => {
  const ACTIVITY = AI_ASSISTANT_CONTEXT.ACTIVITY_CREATE;
  const activityAnswer = (overrides: Partial<AiAssistantMessage> = {}) =>
    answer({ actionPlanDraft: null, content: 'Pronto.', ...overrides });

  it('confirms the questions added and sends the adjustment picked', async () => {
    const onQuickReply = jest.fn();
    render(
      <AiAssistantAnswer
        message={activityAnswer({
          appliedActivityProposal: { add: ['q-1', 'q-2'], replace: [] },
        })}
        context={ACTIVITY}
        onQuickReply={onQuickReply}
      />
    );
    const card = screen.getByTestId('ai-assistant-activity-added');
    expect(card).toHaveTextContent(
      'As questões foram adicionadas à atividade!'
    );
    expect(card).toHaveTextContent(
      'Gostaria de fazer algum ajuste nas questões?'
    );
    await userEvent.click(
      within(card).getByRole('button', { name: 'Questões mais difíceis' })
    );
    expect(onQuickReply).toHaveBeenCalledWith('Questões mais difíceis');
    expect(
      screen.queryByTestId('ai-assistant-activity-replaced')
    ).not.toBeInTheDocument();
  });

  it('shows the adjustment answered as picked, and spent', () => {
    render(
      <AiAssistantAnswer
        message={activityAnswer({
          appliedActivityProposal: { add: ['q-1'], replace: [] },
        })}
        context={ACTIVITY}
        onQuickReply={jest.fn()}
        reply="Trocar questão"
      />
    );
    expect(
      screen.getByText('A questão foi adicionada à atividade!')
    ).toBeInTheDocument();
    const picked = screen.getByRole('button', { name: 'Trocar questão' });
    expect(picked).toHaveAttribute('aria-pressed', 'true');
    expect(picked).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Questões mais difíceis' })
    ).toHaveAttribute('aria-pressed', 'false');
  });

  it('confirms the questions swapped', () => {
    const { rerender } = render(
      <AiAssistantAnswer
        message={activityAnswer({
          appliedActivityProposal: {
            add: [],
            replace: [{ outQuestionId: 'q-3', inQuestionId: 'q-9' }],
          },
        })}
        context={ACTIVITY}
      />
    );
    expect(
      screen.getByTestId('ai-assistant-activity-replaced')
    ).toHaveTextContent('A questão foi alterada na atividade!');
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();

    rerender(
      <AiAssistantAnswer
        message={activityAnswer({
          appliedActivityProposal: {
            add: [],
            replace: [
              { outQuestionId: 'q-3', inQuestionId: 'q-9' },
              { outQuestionId: 'q-4', inQuestionId: 'q-8' },
            ],
          },
        })}
        context={ACTIVITY}
      />
    );
    expect(
      screen.getByText('As questões foram alteradas na atividade!')
    ).toBeInTheDocument();
  });

  it('shows nothing applied for an empty proposal or in the reports', () => {
    const message = activityAnswer({
      activityProposal: { add: [], replace: [] },
    });
    const { rerender } = render(
      <AiAssistantAnswer message={message} context={ACTIVITY} />
    );
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
    rerender(
      <AiAssistantAnswer
        message={{
          ...message,
          activityProposal: { add: ['q-1'], replace: [] },
        }}
      />
    );
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
  });

  it('tells a proposal reopened from the history as a suggestion', () => {
    const { rerender } = render(
      <AiAssistantAnswer
        message={activityAnswer({
          activityProposal: { add: ['q-1', 'q-2'], replace: [] },
        })}
        context={ACTIVITY}
        onQuickReply={jest.fn()}
      />
    );
    const card = screen.getByTestId('ai-assistant-activity-suggested');
    expect(card).toHaveTextContent(
      'O assistente sugeriu 2 questões para a atividade.'
    );
    expect(card).toHaveTextContent(
      'Confira na prévia as questões que estão na atividade.'
    );
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Questões mais difíceis' })
    ).not.toBeInTheDocument();

    rerender(
      <AiAssistantAnswer
        message={activityAnswer({
          activityProposal: {
            add: ['q-1'],
            replace: [{ outQuestionId: 'q-3', inQuestionId: 'q-9' }],
          },
        })}
        context={ACTIVITY}
      />
    );
    expect(
      screen.getByTestId('ai-assistant-activity-suggested')
    ).toHaveTextContent(
      'O assistente sugeriu 1 questão para a atividade. O assistente sugeriu trocar 1 questão.'
    );
  });

  it('confirms nothing when no proposed question entered the preview', () => {
    render(
      <AiAssistantAnswer
        message={activityAnswer({
          activityProposal: { add: ['q-1'], replace: [] },
          appliedActivityProposal: { add: [], replace: [] },
        })}
        context={ACTIVITY}
      />
    );
    expect(
      screen.queryByTestId('ai-assistant-activity-added')
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId('ai-assistant-activity-suggested')
    ).not.toBeInTheDocument();
  });

  it('gives the reason of missing data and takes the alternative with "Sim"', async () => {
    const onQuickReply = jest.fn();
    const message = activityAnswer({
      insufficientData: true,
      content:
        'Existem questões da banca Analytica. Gostaria de trocar a banca?',
    });
    const { rerender } = render(
      <AiAssistantAnswer
        message={message}
        context={ACTIVITY}
        onQuickReply={onQuickReply}
      />
    );
    const notice = screen.getByTestId('ai-assistant-insufficient-data');
    expect(notice).toHaveTextContent('Não encontrei dados suficientes');
    expect(notice).toHaveTextContent('Gostaria de trocar a banca?');
    expect(notice).not.toHaveTextContent('Ainda não há resultados cadastrados');
    await userEvent.click(within(notice).getByRole('button', { name: 'Sim' }));
    expect(onQuickReply).toHaveBeenCalledWith('Sim');

    rerender(
      <AiAssistantAnswer
        message={message}
        context={ACTIVITY}
        onQuickReply={onQuickReply}
        reply="Sim"
      />
    );
    expect(screen.getByRole('button', { name: 'Sim' })).toBeDisabled();
  });

  it('offers no "Sim" when the reason asks nothing', () => {
    render(
      <AiAssistantAnswer
        message={activityAnswer({
          insufficientData: true,
          content: 'Não há questões desse tema.',
        })}
        context={ACTIVITY}
        onQuickReply={jest.fn()}
      />
    );
    expect(
      screen.queryByRole('button', { name: 'Sim' })
    ).not.toBeInTheDocument();
  });

  it('sends only the names of topics that come without filters', async () => {
    const onQuickReply = jest.fn();
    render(
      <AiAssistantAnswer
        message={activityAnswer({
          insufficientData: true,
          content: 'Quais temas?',
          themeSuggestions: {
            themeOptions: [{ id: 't-1', level: 'TOPIC', text: 'Frações' }],
            sources: [],
          },
        })}
        context={ACTIVITY}
        onQuickReply={onQuickReply}
      />
    );
    await userEvent.click(screen.getByRole('button', { name: 'Frações' }));
    await userEvent.click(
      screen.getByRole('button', { name: 'Crie com temas selecionados' })
    );
    expect(onQuickReply).toHaveBeenCalledWith(
      'Crie com temas selecionados: Frações.',
      undefined
    );
  });

  it('sends the topics picked together and shows their sources', async () => {
    const onQuickReply = jest.fn();
    const message = activityAnswer({
      insufficientData: true,
      content: 'Gostaria de criar a atividade com quais desses outros temas?',
      themeSuggestions: {
        // As #1073 sends them: each option with the filters that pick it
        themeOptions: [
          {
            id: 't-1',
            level: 'TOPIC',
            text: 'Frações',
            filters: { subjectId: ['matematica'], topicId: ['t-1'] },
          },
          {
            id: 'st-2',
            level: 'SUBTOPIC',
            text: 'Razão',
            filters: {
              subjectId: ['matematica'],
              topicId: ['t-9'],
              subtopicId: ['st-2'],
            },
          },
          {
            id: 'c-3',
            level: 'CONTENT',
            text: 'Porcentagem',
            filters: {
              subjectId: ['matematica'],
              topicId: ['t-9'],
              subtopicId: ['st-2'],
              contentId: ['c-3'],
            },
          },
        ],
        sources: [
          {
            themeId: 't-1',
            className: '3º ano A',
            data: '20 estudantes erraram questões sobre Frações',
            activityTitles: ['Atividade 1', 'Atividade 2'],
            consultedAt: 'x',
          },
          {
            themeId: 'st-2',
            className: '3º ano A',
            data: '',
            activityTitles: [],
            consultedAt: '2026-12-11T03:00:00.000Z',
          },
        ],
      },
    });
    const { rerender } = render(
      <AiAssistantAnswer
        message={message}
        context={ACTIVITY}
        onQuickReply={onQuickReply}
      />
    );
    // A question, but the topics answer it: no "Sim"
    expect(
      screen.queryByRole('button', { name: 'Sim' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Crie com temas selecionados' })
    ).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Porcentagem' }));
    await userEvent.click(screen.getByRole('button', { name: 'Frações' }));
    await userEvent.click(screen.getByRole('button', { name: 'Porcentagem' }));
    await userEvent.click(screen.getByRole('button', { name: 'Razão' }));
    expect(screen.getByRole('button', { name: 'Frações' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    await userEvent.click(
      screen.getByRole('button', { name: 'Crie com temas selecionados' })
    );
    // The filters of both topics go along, each id once
    expect(onQuickReply).toHaveBeenCalledWith(
      'Crie com temas selecionados: Frações e Razão.',
      {
        activityFilters: {
          subjectId: ['matematica'],
          topicId: ['t-1', 't-9'],
          subtopicId: ['st-2'],
        },
      }
    );

    const sources = screen.getByRole('button', { name: 'Fontes usadas' });
    expect(sources).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await userEvent.click(sources);
    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows[1]).toHaveTextContent(
      '20 estudantes erraram questões sobre FraçõesAtividade 1, Atividade 2—'
    );
    expect(rows[2]).toHaveTextContent('——');
    await userEvent.click(sources);
    expect(screen.queryByRole('table')).not.toBeInTheDocument();

    rerender(
      <AiAssistantAnswer
        message={message}
        context={ACTIVITY}
        onQuickReply={onQuickReply}
        reply="Crie com temas selecionados: Frações e Razão."
      />
    );
    expect(screen.getByRole('button', { name: 'Razão' })).toHaveAttribute(
      'aria-pressed',
      'true'
    );
    expect(screen.getByRole('button', { name: 'Porcentagem' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
    expect(screen.getByRole('button', { name: 'Razão' })).toBeDisabled();
  });

  it('keeps the sources of the reports when no topic was suggested', () => {
    render(
      <AiAssistantAnswer
        message={activityAnswer({
          sources: [
            {
              tool: 'search_questions',
              label: 'Banco de questões',
              filtersLabel: 'Biologia',
              dataUpdatedAt: '2026-12-11T03:00:00.000Z',
            },
          ],
        })}
        context={ACTIVITY}
      />
    );
    expect(
      screen.getByRole('button', { name: 'Fontes e filtros usados' })
    ).toBeInTheDocument();
  });

  it('says the activity could not be generated', () => {
    render(
      <AiAssistantAnswer
        message={activityAnswer({ failed: true, content: '' })}
        context={ACTIVITY}
        onRetry={jest.fn()}
      />
    );
    const card = screen.getByTestId('ai-assistant-answer-error');
    expect(card).toHaveTextContent('Não foi possível gerar a atividade');
    expect(card).toHaveTextContent(AI_ASSISTANT_ACTIVITY_FAILED_MESSAGE);
  });
});
