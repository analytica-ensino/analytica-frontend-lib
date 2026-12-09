import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AiAssistantAnswer } from './AiAssistantAnswer';
import {
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantMessage,
} from '../../types/aiAssistant';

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
