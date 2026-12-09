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
