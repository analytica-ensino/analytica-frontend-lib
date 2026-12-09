import type { ComponentProps } from 'react';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import userEvent from '@testing-library/user-event';
import ChatbotConversationList from './ChatbotConversationList';
import type { ChatbotConversation } from '../../types/chatbot';

const CONVERSATIONS: ChatbotConversation[] = [
  {
    id: 'c-1',
    title: 'Como resolver frações',
    lastMessageAt: new Date('2026-04-17T08:00:00Z'),
    createdAt: new Date('2026-04-16T10:00:00Z'),
  },
  {
    id: 'c-2',
    title: null,
    lastMessageAt: new Date('2026-04-15T12:00:00Z'),
    createdAt: new Date('2026-04-14T10:00:00Z'),
  },
];

function renderList(
  overrides: Partial<ComponentProps<typeof ChatbotConversationList>> = {}
) {
  const props = {
    conversations: CONVERSATIONS,
    activeConversationId: null,
    onSelect: jest.fn(),
    onDelete: jest.fn(),
    onStartNew: jest.fn(),
    ...overrides,
  };
  render(<ChatbotConversationList {...props} />);
  return props;
}

describe('ChatbotConversationList', () => {
  it('renders each conversation with title (falling back when null)', () => {
    renderList();
    expect(screen.getByText('Como resolver frações')).toBeInTheDocument();
    expect(screen.getByText('Conversa sem título')).toBeInTheDocument();
  });

  it('shows the empty state when there are no conversations', () => {
    renderList({ conversations: [] });
    expect(screen.getByText(/sem conversas ainda/i)).toBeInTheDocument();
  });

  it('shows skeletons while loading', () => {
    // The component renders exactly 3 SkeletonText placeholders during
    // the loading state (see renderBody in ChatbotConversationList.tsx).
    // Asserting the exact count catches regressions where skeletons are
    // dropped or accidentally multiplied.
    const EXPECTED_SKELETON_COUNT = 3;
    const { container } = render(
      <ChatbotConversationList
        conversations={[]}
        activeConversationId={null}
        isLoading
        onSelect={jest.fn()}
        onDelete={jest.fn()}
        onStartNew={jest.fn()}
      />
    );
    expect(container.querySelectorAll('.animate-pulse').length).toBe(
      EXPECTED_SKELETON_COUNT
    );
  });

  it('calls onSelect with the conversation id when a row is clicked', async () => {
    const props = renderList();
    await userEvent.click(screen.getByText('Como resolver frações'));
    expect(props.onSelect).toHaveBeenCalledWith('c-1');
  });

  it('calls onDelete when trash icon is clicked', async () => {
    const props = renderList();
    await userEvent.click(
      screen.getByRole('button', {
        name: /excluir conversa como resolver frações/i,
      })
    );
    expect(props.onDelete).toHaveBeenCalledWith('c-1');
  });

  it('calls onStartNew when the new-conversation button is clicked', async () => {
    const props = renderList();
    await userEvent.click(
      screen.getByRole('button', { name: /nova conversa/i })
    );
    expect(props.onStartNew).toHaveBeenCalledTimes(1);
  });
});

describe('ChatbotConversationList revealDeleteOnHover (AE-3402)', () => {
  const trash = () =>
    screen.getByRole('button', {
      name: 'Excluir conversa Como resolver frações',
    });

  it('keeps the trash visible by default', () => {
    renderList();
    expect(trash()).not.toHaveClass('opacity-0');
  });

  it('shows the trash on hover or focus, and always without hover', () => {
    renderList({ revealDeleteOnHover: true });
    expect(trash()).toHaveClass(
      'opacity-0',
      'group-hover:opacity-100',
      'group-focus-within:opacity-100',
      '[@media(hover:none)]:opacity-100'
    );
  });

  it('marks the hover with the trash alone, and the open conversation still', () => {
    renderList({ revealDeleteOnHover: true, activeConversationId: 'c-2' });
    const row = (name: string) =>
      screen.getByText(name).closest('.group') as HTMLElement;

    expect(row('Como resolver frações')).not.toHaveClass(
      'hover:bg-background-100'
    );
    expect(row('Conversa sem título')).toHaveClass('bg-primary-50');
  });

  it('still deletes from the hidden trash, which keyboard focus reaches', async () => {
    const props = renderList({ revealDeleteOnHover: true });
    await userEvent.click(trash());
    expect(props.onDelete).toHaveBeenCalledWith('c-1');
  });
});
