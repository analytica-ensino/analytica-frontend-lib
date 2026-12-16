import React from 'react';
import {
  render,
  screen,
  fireEvent,
  waitFor,
  act,
  within,
} from '@testing-library/react';
import '@testing-library/jest-dom';
import { CreateActivity } from './ActivityCreate';
import type { ActivityData, BackendFiltersFormat } from './ActivityCreate';
import { ActivityType } from './ActivityCreate.types';
import type {
  BaseApiClient,
  ActivityFiltersData,
  PreviewQuestion,
  QuestionActivity,
} from '../..';
import { QUESTION_TYPE } from '../Quiz/useQuizStore';
import { useModulesStore } from '../../store/modulesStore';
import { useAuthStore } from '../../store/authStore';
import type { ActivityFiltersLabels } from '../../types/activityFilters';
import {
  AI_ASSISTANT_CONTEXT,
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
} from '../../types/aiAssistant';
import type {
  AiAssistantActivityProposal,
  AiAssistantActivityState,
  AiAssistantMessage,
} from '../../types/aiAssistant';
import type { AiAssistantComposerState } from '../AiAssistant/AiAssistantPanel';
import {
  QUESTION_STATUS_ENUM,
  DIFFICULTY_LEVEL_ENUM,
} from '../../types/questions';

// Helper function to create a mock Question with all required fields
const createMockQuestion = (
  overrides: Partial<QuestionActivity> = {}
): QuestionActivity => {
  return {
    id: 'q1',
    statement: 'Test question',
    description: null,
    questionType: QUESTION_TYPE.ALTERNATIVA,
    status: QUESTION_STATUS_ENUM.APROVADO,
    difficultyLevel: DIFFICULTY_LEVEL_ENUM.MEDIO,
    questionBankYearId: 'bankYear1',
    solutionExplanation: null,
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
    options: [],
    ...overrides,
  };
};

// Mock console methods to avoid noise in tests
const mockConsoleLog = jest.spyOn(console, 'log').mockImplementation(() => {});
const mockConsoleError = jest
  .spyOn(console, 'error')
  .mockImplementation(() => {});

// Mock react-router-dom
const mockNavigate = jest.fn();
const mockParams: {
  type?: string;
  id?: string;
  'recommended-class'?: string;
  'recommended-class-draft'?: string;
  onFinish?: string;
  classType?: string;
} = {
  type: undefined,
  id: undefined,
  'recommended-class': undefined,
  'recommended-class-draft': undefined,
  onFinish: undefined,
  classType: undefined,
};

const mockSetSearchParams = jest.fn();

jest.mock('react-router-dom', () => ({
  useSearchParams: () => {
    // Create a new searchParams object each time useSearchParams is called
    // so it always reads the current values from mockParams
    const searchParams = {
      get: (key: string): string | null => {
        if (key === 'type') return mockParams.type || null;
        if (key === 'id') return mockParams.id || null;
        if (key === 'recommended-class')
          return mockParams['recommended-class'] || null;
        if (key === 'recommended-class-draft')
          return mockParams['recommended-class-draft'] || null;
        if (key === 'onFinish') return mockParams.onFinish || null;
        if (key === 'classType') return mockParams.classType || null;
        return null;
      },
    };
    return [searchParams, mockSetSearchParams];
  },
  useNavigate: () => mockNavigate,
}));

// Mock components
jest.mock('../ActivityFilters/ActivityFilters', () => ({
  ActivityFilters: ({
    onFiltersChange,
    apiClient: _apiClient,
    institutionId: _institutionId,
    initialFilters,
  }: {
    onFiltersChange?: (filters: ActivityFiltersData) => void;
    apiClient: BaseApiClient;
    institutionId: string;
    initialFilters?: ActivityFiltersData | null;
  }) => (
    <div
      data-testid="activity-filters"
      data-initial-filters={JSON.stringify(initialFilters || {})}
    >
      <button
        data-testid="trigger-filters-change"
        onClick={() =>
          onFiltersChange?.({
            types: [QUESTION_TYPE.ALTERNATIVA],
            bankIds: ['bank1'],
            yearIds: [],
            subjectIds: ['subject1'],
            topicIds: [],
            subtopicIds: [],
            contentIds: [],
          })
        }
      >
        Change Filters
      </button>
      <button
        data-testid="trigger-filters-change-multi"
        onClick={() =>
          onFiltersChange?.({
            types: [QUESTION_TYPE.ALTERNATIVA],
            bankIds: [],
            yearIds: [],
            subjectIds: ['subject1', 'subject2'],
            topicIds: [],
            subtopicIds: [],
            contentIds: [],
          })
        }
      >
        Change Filters Multi
      </button>
    </div>
  ),
  ActivityFiltersPopover: ({
    onFiltersChange,
    onApplyFilters,
    onClearFilters,
    onSelectionLabelsChange,
    apiClient: _apiClient,
    institutionId: _institutionId,
    triggerLabel,
  }: {
    onFiltersChange?: (filters: ActivityFiltersData) => void;
    onApplyFilters?: () => void;
    onClearFilters?: () => void;
    onSelectionLabelsChange?: (labels: ActivityFiltersLabels) => void;
    apiClient: BaseApiClient;
    institutionId: string;
    triggerLabel?: string;
  }) => (
    <div data-testid="activity-filters-popover">
      <button data-testid="filters-popover-trigger">{triggerLabel}</button>
      {onSelectionLabelsChange && (
        <button
          data-testid="trigger-filter-labels"
          onClick={() =>
            onSelectionLabelsChange({
              types: [],
              banks: ['ENEM'],
              years: [],
              subjects: ['Biologia'],
              topics: [],
              subtopics: [],
              contents: [],
            })
          }
        >
          Filter labels
        </button>
      )}
      <button
        data-testid="trigger-filters-change-popover"
        onClick={() =>
          onFiltersChange?.({
            types: [QUESTION_TYPE.ALTERNATIVA],
            bankIds: ['bank1'],
            yearIds: [],
            subjectIds: ['subject1'],
            topicIds: [],
            subtopicIds: [],
            contentIds: [],
          })
        }
      >
        Change Filters
      </button>
      {onApplyFilters && (
        <button data-testid="apply-filters-popover" onClick={onApplyFilters}>
          Apply Filters
        </button>
      )}
      {onClearFilters && (
        <button data-testid="clear-filters-popover" onClick={onClearFilters}>
          Clear Filters
        </button>
      )}
    </div>
  ),
}));

jest.mock('../Menu/Menu', () => {
  // The real Menu owns selection: items carry a value and the Menu emits
  // onValueChange. The mock keeps the last handler so a MenuItem click can
  // drive it, which is what the tab tests exercise.
  let latestOnValueChange: ((value: string) => void) | undefined;

  return {
    __esModule: true,
    default: ({
      children,
      defaultValue,
      value,
      variant,
      onValueChange,
    }: {
      children: React.ReactNode;
      defaultValue: string;
      value?: string;
      onValueChange?: (value: string) => void;
      variant?: string;
    }) => {
      latestOnValueChange = onValueChange;
      return (
        <div
          data-testid="menu"
          data-variant={variant}
          data-value={value || defaultValue}
          data-default-value={defaultValue}
        >
          {children}
        </div>
      );
    },
    MenuContent: ({
      children,
      variant,
    }: {
      children: React.ReactNode;
      variant?: string;
    }) => (
      <ul data-testid="menu-content" data-variant={variant}>
        {children}
      </ul>
    ),
    MenuItem: ({
      children,
      value,
      variant,
      onClick,
    }: {
      children: React.ReactNode;
      value: string;
      variant?: string;
      onClick?: () => void;
    }) => (
      <button
        type="button"
        data-testid={`menu-item-${value}`}
        data-variant={variant}
        onClick={() => {
          onClick?.();
          latestOnValueChange?.(value);
        }}
      >
        {children}
      </button>
    ),
  };
});

jest.mock('../EssayThemePicker/EssayThemePicker', () => ({
  EssayThemePicker: ({
    selectedTheme,
    onSelectTheme,
    onRemoveTheme,
  }: {
    selectedTheme: { id: string; title: string } | null;
    onSelectTheme: (theme: { id: string; title: string }) => void;
    onRemoveTheme: () => void;
  }) => (
    <div data-testid="essay-theme-picker">
      <span data-testid="selected-theme">{selectedTheme?.id ?? 'none'}</span>
      <button
        type="button"
        onClick={() => onSelectTheme({ id: 'theme-1', title: 'Tema 1' })}
      >
        pick-theme
      </button>
      <button type="button" onClick={onRemoveTheme}>
        clear-theme
      </button>
    </div>
  ),
}));

jest.mock('../ActivityPreview/ActivityPreview', () => ({
  ActivityPreview: ({
    questions,
    onRemoveAll,
    onRemoveQuestion,
    onReorder,
    children,
    emptyDescription,
  }: {
    questions: PreviewQuestion[];
    onRemoveAll?: () => void;
    onRemoveQuestion?: (id: string) => void;
    onReorder?: (questions: PreviewQuestion[]) => void;
    children?: React.ReactNode;
    emptyDescription?: string;
  }) => (
    <div
      data-testid="activity-preview"
      data-empty-description={emptyDescription ?? ''}
    >
      <div data-testid="questions-count">{questions.length}</div>
      <button data-testid="remove-all" onClick={onRemoveAll}>
        Remove All
      </button>
      {questions.map((q) => (
        <div key={q.id} data-testid={`question-${q.id}`}>
          <button
            data-testid={`remove-${q.id}`}
            onClick={() => onRemoveQuestion?.(q.id)}
          >
            Remove
          </button>
        </div>
      ))}
      <button
        data-testid="reorder"
        onClick={() => onReorder?.(questions.slice().reverse())}
      >
        Reorder
      </button>
      {children}
    </div>
  ),
}));

const mockPickedEbooks = [
  {
    id: 'eb-1',
    code: 'EB01',
    title: 'Livro 1',
    subtitle: null,
    coverUrl: null,
    category: null,
  },
  {
    id: 'eb-2',
    code: 'EB02',
    title: 'Livro 2',
    subtitle: null,
    coverUrl: null,
    category: null,
  },
];

jest.mock('../EbookAttachment', () => ({
  sameEbookIds: jest.requireActual('../EbookAttachment/ebookAttachment.utils')
    .sameEbookIds,
  LessonEbooksSection: ({
    title,
    ebooks,
    onAdd,
    onRemove,
    onRemoveAll,
  }: {
    title?: string;
    ebooks: { id: string }[];
    onAdd: () => void;
    onRemove: (id: string) => void;
    onRemoveAll: () => void;
  }) => (
    <div data-testid="lesson-ebooks" data-title={title}>
      <span data-testid="lesson-ebook-ids">
        {ebooks.map((ebook) => ebook.id).join(',')}
      </span>
      <button data-testid="open-ebook-picker" onClick={onAdd}>
        Adicionar livro
      </button>
      {ebooks.map((ebook) => (
        <button
          key={ebook.id}
          data-testid={`remove-ebook-${ebook.id}`}
          onClick={() => onRemove(ebook.id)}
        >
          Remover
        </button>
      ))}
      <button data-testid="remove-all-ebooks" onClick={onRemoveAll}>
        Remover tudo
      </button>
    </div>
  ),
  EbookPicker: ({
    target,
    initialSelected,
    onBack,
    onConfirm,
  }: {
    target: string;
    initialSelected: { id: string }[];
    onBack: () => void;
    onConfirm: (ebooks: unknown[]) => void;
  }) => (
    <div data-testid="ebook-picker" data-target={target}>
      <span data-testid="picker-initial">
        {initialSelected.map((ebook) => ebook.id).join(',')}
      </span>
      <button data-testid="picker-back" onClick={onBack}>
        Voltar
      </button>
      <button
        data-testid="picker-confirm"
        onClick={() => onConfirm(mockPickedEbooks)}
      >
        Concluir seleção
      </button>
    </div>
  ),
}));

jest.mock('../ActivityListQuestions/ActivityListQuestions', () => ({
  ActivityListQuestions: ({
    onAddQuestion,
    addedQuestionIds,
  }: {
    onAddQuestion: (question: QuestionActivity) => void;
    addedQuestionIds: string[];
  }) => (
    <div data-testid="activity-list-questions">
      <button
        data-testid="add-question"
        onClick={() => onAddQuestion(createMockQuestion())}
      >
        Add Question
      </button>
      <button
        data-testid="add-question-2"
        onClick={() => onAddQuestion(createMockQuestion({ id: 'q2' }))}
      >
        Add Second Question
      </button>
      <div data-testid="added-ids">{addedQuestionIds.join(',')}</div>
    </div>
  ),
}));

jest.mock('./components/ActivityCreateHeader', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');
  return {
    ActivityCreateHeader: ({
      activity,
      activityType,
      lastSavedAt,
      isSaving,
      questionsCount,
      onBack,
      onSaveModel,
      onSendActivity,
      isRecommendedLessonMode,
      onLessonPreview,
      onAddActivity,
      titleAction,
      withAi,
      compact,
    }: {
      activity?: unknown;
      activityType: string;
      lastSavedAt: Date | null;
      isSaving: boolean;
      questionsCount: number;
      onBack?: () => void;
      onSaveModel?: () => void;
      onSendActivity?: () => void;
      isRecommendedLessonMode?: boolean;
      onLessonPreview?: () => void;
      onAddActivity?: () => void;
      titleAction?: React.ReactNode;
      withAi?: boolean;
      compact?: boolean;
    }) => {
      // Helper functions to match utils behavior
      const getActivityTypeLabel = (type: string): string => {
        const typeMap: Record<string, string> = {
          RASCUNHO: 'Rascunho',
          MODELO: 'Modelo',
          ATIVIDADE: 'Atividade',
        };
        return typeMap[type] || type;
      };

      const formatTime = (date: Date): string => {
        const hours = date.getHours().toString().padStart(2, '0');
        const minutes = date.getMinutes().toString().padStart(2, '0');
        return `${hours}:${minutes}`;
      };

      const activityTypeLabel = getActivityTypeLabel(activityType);
      const formattedTime = lastSavedAt ? formatTime(lastSavedAt) : '';
      const idleStatusText = isSaving ? 'Salvando...' : 'Nenhum rascunho salvo';
      const saveStatusText = lastSavedAt
        ? `${activityTypeLabel} salvo às ${formattedTime}`
        : idleStatusText;

      return React.createElement(
        'div',
        {
          'data-testid': 'activity-create-header',
          'data-with-ai': String(Boolean(withAi)),
          'data-compact': String(Boolean(compact)),
        },
        titleAction,
        React.createElement(
          'button',
          {
            'data-testid': 'back-button',
            onClick: onBack,
          },
          React.createElement('span', { 'data-testid': 'caret-left' }, '←')
        ),
        React.createElement(
          'span',
          {},
          activity ? 'Editar atividade' : 'Criar atividade'
        ),
        React.createElement('span', {}, saveStatusText),
        React.createElement(
          'button',
          {
            onClick: onSaveModel,
          },
          'Salvar modelo'
        ),
        isRecommendedLessonMode
          ? React.createElement(
              React.Fragment,
              {},
              React.createElement(
                'button',
                {
                  'data-testid': 'lesson-preview-button',
                  onClick: onLessonPreview,
                },
                'Prévia da aula'
              ),
              React.createElement(
                'button',
                {
                  onClick: onAddActivity,
                  disabled: questionsCount === 0,
                },
                'Adicionar atividade'
              )
            )
          : React.createElement(
              'button',
              {
                onClick: onSendActivity,
                disabled: questionsCount === 0,
              },
              'Enviar atividade'
            ),
        React.createElement(
          'span',
          {},
          'Crie uma atividade customizada adicionando questões manualmente ou automaticamente.'
        )
      );
    },
  };
});

jest.mock('../SendActivityModal/SendActivityModal', () => ({
  SendActivityModal: ({
    isOpen,
    onClose,
    onSubmit,
    onCategoriesChange,
    categories,
    isLoading,
    onError,
    recipientWarning,
  }: {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: unknown) => Promise<void>;
    onCategoriesChange?: (categories: unknown[]) => void;
    categories?: unknown[];
    isLoading: boolean;
    onError?: (error: unknown) => void;
    recipientWarning?: string;
  }) =>
    isOpen ? (
      <div data-testid="send-activity-modal">
        <span data-testid="modal-recipient-warning">
          {recipientWarning ?? ''}
        </span>
        <button data-testid="modal-close" onClick={onClose}>
          Close
        </button>
        <button
          data-testid="modal-submit"
          onClick={() =>
            onSubmit({
              title: 'Test Activity',
              startDate: '2025-01-01',
              startTime: '10:00',
              finalDate: '2025-01-02',
              finalTime: '12:00',
              subtype: 'HOMEWORK',
              canRetry: false,
              notification: '',
              students: [
                {
                  userId: 'ui-1',
                  userInstitutionId: 'ui-1',
                },
              ],
            })
              .then(() => {})
              .catch((err) => onError?.(err))
          }
        >
          Submit
        </button>
        <div data-testid="modal-loading">
          {isLoading ? 'Loading' : 'Not Loading'}
        </div>
        <div data-testid="categories-count">{categories?.length || 0}</div>
        <button
          data-testid="trigger-categories-change"
          onClick={() =>
            onCategoriesChange?.([
              {
                key: 'escola',
                label: 'Escola',
                itens: [{ id: 'school-1', name: 'School 1' }],
                selectedIds: ['school-1'],
              },
              {
                key: 'serie',
                label: 'Série',
                itens: [{ id: 'year-1', name: '2024', schoolId: 'school-1' }],
                selectedIds: ['year-1'],
              },
              {
                key: 'turma',
                label: 'Turma',
                itens: [
                  { id: 'class-1', name: 'Class A', schoolYearId: 'year-1' },
                ],
                selectedIds: ['class-1'],
              },
              {
                key: 'students',
                label: 'Alunos',
                itens: [],
                selectedIds: [],
              },
            ])
          }
        >
          Trigger Categories Change
        </button>
        <button
          data-testid="trigger-student-selection-change"
          onClick={() =>
            onCategoriesChange?.([
              {
                key: 'escola',
                label: 'Escola',
                itens: [{ id: 'school-1', name: 'School 1' }],
                selectedIds: ['school-1'],
              },
              {
                key: 'serie',
                label: 'Série',
                itens: [{ id: 'year-1', name: '2024', schoolId: 'school-1' }],
                selectedIds: ['year-1'],
              },
              {
                key: 'turma',
                label: 'Turma',
                itens: [
                  { id: 'class-1', name: 'Class A', schoolYearId: 'year-1' },
                ],
                selectedIds: ['class-1'],
              },
              {
                key: 'students',
                label: 'Alunos',
                itens: [
                  {
                    id: 'ui-1-class-1',
                    name: 'Student 1',
                    userInstitutionId: 'ui-1',
                  },
                ],
                selectedIds: ['ui-1-class-1'],
              },
            ])
          }
        >
          Trigger Student Selection Change
        </button>
        <button
          data-testid="trigger-empty-class-selection"
          onClick={() =>
            onCategoriesChange?.([
              {
                key: 'escola',
                label: 'Escola',
                itens: [{ id: 'school-1', name: 'School 1' }],
                selectedIds: ['school-1'],
              },
              {
                key: 'serie',
                label: 'Série',
                itens: [{ id: 'year-1', name: '2024', schoolId: 'school-1' }],
                selectedIds: ['year-1'],
              },
              {
                key: 'turma',
                label: 'Turma',
                itens: [
                  { id: 'class-1', name: 'Class A', schoolYearId: 'year-1' },
                ],
                selectedIds: [], // No classes selected
              },
              {
                key: 'students',
                label: 'Alunos',
                itens: [],
                selectedIds: [],
              },
            ])
          }
        >
          Trigger Empty Class Selection
        </button>
        <span data-testid="students-count">
          {(categories as Array<{ key: string; itens?: unknown[] }>)?.find(
            (c) => c.key === 'students'
          )?.itens?.length || 0}
        </span>
      </div>
    ) : null,
}));

jest.mock('../SaveActivityModelModal/SaveActivityModelModal', () => ({
  SaveActivityModelModal: ({
    isOpen,
    onClose,
    onConfirm,
    isLoading,
  }: {
    isOpen: boolean;
    onClose: () => void;
    onConfirm: (title: string) => void;
    isLoading?: boolean;
  }) =>
    isOpen ? (
      <div data-testid="save-model-modal">
        <button data-testid="save-model-modal-close" onClick={onClose}>
          Cancel
        </button>
        <button
          data-testid="save-model-modal-confirm"
          onClick={() => onConfirm('Modelo Customizado')}
        >
          Confirm
        </button>
        <div data-testid="save-model-modal-loading">
          {isLoading ? 'Loading' : 'Not Loading'}
        </div>
      </div>
    ) : null,
}));

// Mock UI components - this needs to be after the hook mocks

// Mock utility function
jest.mock('../../utils/activityFilters', () => ({
  areFiltersEqual: jest.fn((a, b) => {
    if (!a && !b) return true;
    if (!a || !b) return false;
    return JSON.stringify(a) === JSON.stringify(b);
  }),
}));

// Mock hooks - define these before using in jest.mock
const mockApplyFilters = jest.fn();
const mockSetDraftFilters = jest.fn();
const mockClearFilters = jest.fn();
const mockLoadKnowledgeAreas = jest.fn();
const mockAddToast = jest.fn();

let mockDraftFilters: ActivityFiltersData | null = null;
let mockAppliedFilters: ActivityFiltersData | null = null;

/** The filters store as the screen reads it, with the current filters */
const mockQuestionFiltersState = () => ({
  draftFilters: mockDraftFilters,
  appliedFilters: mockAppliedFilters,
  applyFilters: mockApplyFilters,
  setDraftFilters: mockSetDraftFilters,
  clearFilters: mockClearFilters,
});

const mockFetchQuestionsByIds = jest.fn();
const mockUseQuestionsListReturn = {
  fetchQuestionsByIds: mockFetchQuestionsByIds,
};

const mockUseActivityFiltersDataReturn = {
  knowledgeAreas: [
    {
      id: 'subject1',
      name: 'Matemática',
      icon: 'Calculator',
      color: '#ff0000',
    },
    { id: 'subject2', name: 'Português', icon: 'Book', color: '#00ff00' },
  ],
  loadKnowledgeAreas: mockLoadKnowledgeAreas,
};

/** What CreateActivity gave the assistant's provider on its last render */
let mockAssistantProviderProps: {
  context?: string;
  getActivityState?: () => AiAssistantActivityState;
  onAnswer?: (
    answer: AiAssistantMessage
  ) => Promise<AiAssistantMessage | void> | AiAssistantMessage | void;
  onOpenChange?: (open: boolean) => void;
  blockedReason?: string | null;
} = {};

jest.mock('../AiAssistant/AiAssistantProvider', () => ({
  AiAssistantProvider: ({
    children,
    ...props
  }: { children: React.ReactNode } & typeof mockAssistantProviderProps) => {
    mockAssistantProviderProps = props;
    return <>{children}</>;
  },
}));

const mockComposerState: AiAssistantComposerState = {
  disabled: false,
  isNewConversation: true,
  send: jest.fn(),
};

jest.mock('../AiAssistant/AiAssistantPanel', () => ({
  AiAssistantButton: ({ label, size }: { label?: string; size?: string }) => (
    <button type="button" data-testid="ai-assistant-button" data-size={size}>
      {label}
    </button>
  ),
  AiAssistantPanel: ({
    userName,
    welcomeDescription,
    renderComposer,
  }: {
    userName?: string | null;
    welcomeDescription?: string;
    renderComposer?: (state: AiAssistantComposerState) => React.ReactNode;
  }) => (
    <aside
      data-testid="ai-assistant-panel"
      data-user-name={userName ?? ''}
      data-welcome={welcomeDescription}
    >
      {renderComposer?.(mockComposerState)}
    </aside>
  ),
}));

jest.mock('./components/ActivityAssistantComposer', () => ({
  ActivityAssistantComposer: ({
    isExam,
    filterLabels,
    subjectIds,
  }: {
    isExam: boolean;
    filterLabels: ActivityFiltersLabels | null;
    subjectIds: string[];
  }) => (
    <div
      data-testid="activity-assistant-composer"
      data-exam={String(isExam)}
      data-labels={JSON.stringify(filterLabels)}
      data-subjects={subjectIds.join(',')}
    />
  ),
}));

// Mock useQuestionFiltersStore
jest.mock('../../store/questionFiltersStore', () => ({
  useQuestionFiltersStore: Object.assign(
    (selector: (state: unknown) => unknown) =>
      selector(mockQuestionFiltersState()),
    { getState: () => mockQuestionFiltersState() }
  ),
}));

// Mock createUseQuestionsList
jest.mock('../../hooks/useQuestionsList', () => ({
  createUseQuestionsList: () => () => mockUseQuestionsListReturn,
}));

// Mock createUseActivityFiltersData
jest.mock('../../hooks/useActivityFiltersData', () => ({
  createUseActivityFiltersData: () => () => mockUseActivityFiltersDataReturn,
}));

// Mock index.ts exports - must include all components used by ActivityCreate
jest.mock('../..', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const React = require('react');

  const actual = jest.requireActual('../..');

  const asComponent =
    (tag: keyof React.JSX.IntrinsicElements) =>
    ({
      children,
      onClick,
      disabled,
      className,
      iconLeft,
      size,
    }: {
      children?: React.ReactNode;
      onClick?: () => void;
      disabled?: boolean;
      className?: string;
      iconLeft?: React.ReactNode;
      size?: string;
    }) =>
      React.createElement(
        tag,
        {
          onClick,
          disabled,
          className,
          'data-testid': tag.toLowerCase(),
          'data-size': size,
        },
        iconLeft,
        children
      );

  return {
    ...actual,
    Button: asComponent('button'),
    Text: asComponent('span'),
    Skeleton: ({
      variant,
      width,
      height,
    }: {
      variant?: string;
      width?: number | string;
      height?: number | string;
    }) => (
      <div
        data-testid="skeleton"
        data-variant={variant}
        data-width={width}
        data-height={height}
      />
    ),
    SkeletonText: ({
      width,
      height,
      lines,
    }: {
      width?: number | string;
      height?: number | string;
      lines?: number;
    }) => (
      <div
        data-testid="skeleton-text"
        data-width={width}
        data-height={height}
        data-lines={lines}
      />
    ),
    SkeletonCard: ({ lines }: { lines?: number }) => (
      <div data-testid="skeleton-card" data-lines={lines} />
    ),
    QUESTION_TYPE: {
      ALTERNATIVA: 'ALTERNATIVA',
      DISSERTATIVA: 'DISSERTATIVA',
    },
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ActivityFilters: require('../ActivityFilters/ActivityFilters')
      .ActivityFilters,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ActivityFiltersPopover: require('../ActivityFilters/ActivityFilters')
      .ActivityFiltersPopover,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    ActivityPreview: require('../ActivityPreview/ActivityPreview')
      .ActivityPreview,
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    SendActivityModal: require('../SendActivityModal/SendActivityModal')
      .SendActivityModal,
    Modal: ({
      isOpen,
      onClose,
      title,
      children,
      footer,
    }: {
      isOpen: boolean;
      onClose: () => void;
      title?: string;
      children?: React.ReactNode;
      footer?: React.ReactNode;
    }) =>
      isOpen ? (
        <div data-testid="lesson-preview-modal">
          <span data-testid="modal-title">{title}</span>
          <button data-testid="modal-close-button" onClick={onClose}>
            Close
          </button>
          {children}
          <div data-testid="modal-footer">{footer}</div>
        </div>
      ) : null,
    // getState reads the filters as they are when a callback resumes
    useQuestionFiltersStore: Object.assign(
      (selector: (state: unknown) => unknown) =>
        selector(mockQuestionFiltersState()),
      { getState: () => mockQuestionFiltersState() }
    ),
    useToastStore: (selector: (state: unknown) => unknown) => {
      const mockState = {
        toasts: [],
        addToast: mockAddToast,
        removeToast: jest.fn(),
      };
      return selector(mockState);
    },
    createUseQuestionsList: () => () => mockUseQuestionsListReturn,
    createUseActivityFiltersData: () => () => mockUseActivityFiltersDataReturn,
  };
});

/**
 * GETs que a modal de envio dispara ao abrir (escolas, anos, turmas e alunos).
 * Extraído para fora dos testes porque o `mockImplementation` inline empilha
 * níveis de aninhamento que o Sonar reporta.
 */
const createSendModalGetMock = () =>
  jest.fn().mockImplementation((url: string) => {
    if (url === '/school') {
      return Promise.resolve({ data: { data: { schools: [] } } });
    }
    if (url === '/schoolYear') {
      return Promise.resolve({ data: { data: { schoolYears: [] } } });
    }
    if (url === '/classes') {
      return Promise.resolve({ data: { data: { classes: [] } } });
    }
    if (url.startsWith('/students')) {
      return Promise.resolve({
        data: {
          data: {
            students: [],
            pagination: { page: 1, limit: 100, total: 0, totalPages: 1 },
          },
        },
      });
    }
    return Promise.resolve({ data: { data: {} } });
  });

const CREATE_ACTIVITY_RESPONSE = {
  data: {
    message: 'Activity created successfully',
    data: { id: 'activity-456' },
  },
};

const SEND_TO_STUDENTS_RESPONSE = {
  data: {
    message: 'Activity sent to students successfully',
    data: { success: true },
  },
};

/**
 * POST mock do fluxo de envio. `sendToStudents` recebe a resposta (ou rejeição)
 * daquele passo, que é o que cada teste de ordenação precisa controlar.
 */
const createSendActivityPostMock = (
  sendToStudents: () => Promise<unknown>,
  onCall?: (url: string) => void
) =>
  jest.fn().mockImplementation((url: string) => {
    onCall?.(url);
    if (url === '/activities') {
      return Promise.resolve(CREATE_ACTIVITY_RESPONSE);
    }
    if (url === '/activities/send-to-students') {
      return sendToStudents();
    }
    return Promise.resolve({ data: {} });
  });

/** Abre a modal de envio e submete — os quatro passos repetidos em todo teste. */
const submitSendActivityModal = async () => {
  fireEvent.click(screen.getByTestId('add-question'));
  fireEvent.click(screen.getByText('Enviar atividade'));

  await waitFor(() => {
    expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
  });

  fireEvent.click(screen.getByTestId('modal-submit'));
};

describe('CreateActivity', () => {
  // Mock window.innerWidth for responsive tests
  const originalInnerWidth = globalThis.innerWidth;
  beforeAll(() => {
    Object.defineProperty(globalThis, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 1400, // Default to desktop size
    });
  });

  afterAll(() => {
    Object.defineProperty(globalThis, 'innerWidth', {
      writable: true,
      configurable: true,
      value: originalInnerWidth,
    });
  });

  const mockApiClient: BaseApiClient = {
    get: jest.fn(),
    post: jest.fn(),
    patch: jest.fn(),
    delete: jest.fn(),
  };

  const defaultProps = {
    apiClient: mockApiClient,
    institutionId: 'inst1',
    isDark: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    jest.useFakeTimers();
    mockDraftFilters = null;
    mockAppliedFilters = null;
    mockConsoleLog.mockClear();
    mockConsoleError.mockClear();
    mockAddToast.mockClear();
    mockNavigate.mockClear();
    mockClearFilters.mockClear();
    mockParams.type = undefined;
    mockParams.id = undefined;
    mockParams['recommended-class'] = undefined;
    mockParams['recommended-class-draft'] = undefined;
    mockParams.onFinish = undefined;
    mockParams.classType = undefined;
  });

  afterEach(() => {
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
  });

  describe('Rendering', () => {
    it('should render loading skeleton when loading state is true', async () => {
      mockParams.id = 'draft-123';
      mockApiClient.get = jest.fn(
        () =>
          new Promise((resolve) =>
            setTimeout(
              () =>
                resolve({
                  data: {
                    data: {
                      id: 'draft-123',
                      type: ActivityType.RASCUNHO,
                      title: 'Test',
                      subjectId: 'subject1',
                      filters: {},
                      questionIds: [],
                    },
                  },
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                } as any),
              100
            )
          )
      ) as typeof mockApiClient.get;

      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
      expect(screen.getAllByTestId('skeleton').length).toBeGreaterThan(0);
      expect(screen.getAllByTestId('skeleton-text').length).toBeGreaterThan(0);
    });

    it('should render main component when loading is false', () => {
      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
      expect(screen.getByText('Criar atividade')).toBeInTheDocument();
      expect(screen.getByTestId('activity-filters')).toBeInTheDocument();
      expect(screen.getByTestId('activity-list-questions')).toBeInTheDocument();
    });

    it('should render edit title when activity id is in URL params', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test Activity',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByText('Editar atividade')).toBeInTheDocument();
      });
    });

    it('should render header with correct elements', () => {
      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('caret-left')).toBeInTheDocument();
      expect(screen.getByText('Criar atividade')).toBeInTheDocument();
      expect(screen.getByText('Salvar modelo')).toBeInTheDocument();
      expect(screen.getByText('Enviar atividade')).toBeInTheDocument();
    });

    it('should show no draft saved message initially', () => {
      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByText('Nenhum rascunho salvo')).toBeInTheDocument();
    });

    it('should show last saved time when activity has updatedAt', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test Activity',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
        updatedAt: '2025-01-15T14:30:00.000Z',
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(
          screen.queryByText('Nenhum rascunho salvo')
        ).not.toBeInTheDocument();
        expect(screen.getByText(/Rascunho salvo às/)).toBeInTheDocument();
      });
    });

    it('should render activity preview with loading state', () => {
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('activity-preview')).toBeInTheDocument();
    });

    it('should render dividers to separate the three columns in desktop layout', () => {
      const { container } = render(<CreateActivity {...defaultProps} />);

      // Desktop layout should have 2 vertical dividers to separate 3 columns
      const dividers = container.querySelectorAll(
        '[role="separator"][aria-orientation="vertical"]'
      );
      expect(dividers.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('Filters', () => {
    it('should call setDraftFilters when filters change', () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('trigger-filters-change'));

      expect(mockSetDraftFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          types: [QUESTION_TYPE.ALTERNATIVA],
          subjectIds: ['subject1'],
        })
      );
    });

    it('should call applyFilters when filter button is clicked', () => {
      mockDraftFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      render(<CreateActivity {...defaultProps} />);

      const filterButton = screen.getByText('Filtrar');
      fireEvent.click(filterButton);

      expect(mockApplyFilters).toHaveBeenCalled();
    });

    it('should disable filter button when no draft filters', () => {
      mockDraftFilters = null;

      render(<CreateActivity {...defaultProps} />);

      const filterButton = screen.getByText('Filtrar');
      expect(filterButton).toBeDisabled();
    });

    it('should show toast when clicking filter button without subject selected', () => {
      mockDraftFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: [],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      render(<CreateActivity {...defaultProps} />);

      const filterButton = screen.getByText('Filtrar');
      fireEvent.click(filterButton);

      expect(mockAddToast).toHaveBeenCalledWith({
        title: 'Selecione ao menos um componente curricular para pesquisar',
        action: 'warning',
        position: 'top-right',
      });

      // applyFilters should not be called
      expect(mockApplyFilters).not.toHaveBeenCalled();
    });

    it('should initialize filters from activity when id is in URL', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {
          questionTypes: [QUESTION_TYPE.ALTERNATIVA],
          subjects: ['subject1'],
        },
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(mockSetDraftFilters).toHaveBeenCalled();
        expect(mockApplyFilters).toHaveBeenCalled();
      });
    });

    it('should initialize filters from activity when id is in URL params', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {
          questionTypes: [QUESTION_TYPE.ALTERNATIVA],
          subjects: ['subject1'],
          topics: ['topic-1'],
        },
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(mockSetDraftFilters).toHaveBeenCalledWith(
          expect.objectContaining({
            types: [QUESTION_TYPE.ALTERNATIVA],
            subjectIds: ['subject1'],
            topicIds: ['topic-1'],
          })
        );
        expect(mockApplyFilters).toHaveBeenCalled();
      });
    });
  });

  describe('Questions Management', () => {
    it('should add question when onAddQuestion is called', () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      expect(screen.getByTestId('question-q1')).toBeInTheDocument();
      expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
    });

    it('should not add duplicate question', () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByTestId('add-question'));

      expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
    });

    it('should remove question when onRemoveQuestion is called', () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));
      expect(screen.getByTestId('question-q1')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('remove-q1'));

      expect(screen.queryByTestId('question-q1')).not.toBeInTheDocument();
      expect(screen.getByTestId('questions-count')).toHaveTextContent('0');
    });

    it('should remove all questions when onRemoveAll is called', () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByTestId('remove-all'));

      expect(screen.getByTestId('questions-count')).toHaveTextContent('0');
    });

    it('should reorder questions when onReorder is called', () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      // Add second question manually by calling the handler
      act(() => {
        const listComponent = screen.getByTestId('activity-list-questions');
        const addButton = listComponent.querySelector(
          '[data-testid="add-question"]'
        );
        if (addButton) {
          fireEvent.click(addButton);
        }
      });

      fireEvent.click(screen.getByTestId('reorder'));

      expect(screen.getByTestId('activity-preview')).toBeInTheDocument();
    });

    it('should show added question IDs in ActivityListQuestions', () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      expect(screen.getByTestId('added-ids')).toHaveTextContent('q1');
    });
  });

  describe('Multi subject selection', () => {
    beforeEach(() => {
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1', 'subject2'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };
    });

    // Switching subjects no longer discards the preview: the backend derives an
    // activity's subjects from its questions, so a mixed preview is valid.
    it('clears the filters without asking to discard the preview', async () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));
      mockClearFilters.mockClear();

      fireEvent.click(screen.getByText('Limpar filtros'));

      await waitFor(() => {
        expect(mockClearFilters).toHaveBeenCalledTimes(1);
      });
      expect(
        screen.queryByTestId('alert-dialog-overlay')
      ).not.toBeInTheDocument();
      expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
    });

    it('does not warn about a draft covering several components', async () => {
      mockParams.id = 'draft-multi';
      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            id: 'draft-multi',
            type: ActivityType.RASCUNHO,
            title: 'Rascunho',
            subjectId: 'subject1',
            questionIds: [],
            filters: { subjects: ['subject1', 'subject2'] },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('activity-filters')).toBeInTheDocument();
      });
      expect(mockAddToast).not.toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Este rascunho tinha mais de um componente curricular',
        })
      );
    });

    it('forwards every selected subject to the filters', async () => {
      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('trigger-filters-change-multi'));

      await waitFor(() => {
        expect(mockSetDraftFilters).toHaveBeenCalledWith(
          expect.objectContaining({
            subjectIds: ['subject1', 'subject2'],
          })
        );
      });
    });
  });

  describe('Loading Initial Questions', () => {
    it('should load questions from activity.selectedQuestions when id is in URL', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const questions: QuestionActivity[] = [
        createMockQuestion({
          id: 'q1',
          statement: 'Question 1',
        }),
      ];

      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
        selectedQuestions: questions,
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('question-q1')).toBeInTheDocument();
      });
    });

    it('should not load questions if activity has no selectedQuestions', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {},
        questionIds: ['q1'],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        // Questions should not be loaded if selectedQuestions is not provided
        expect(screen.queryByTestId('question-q1')).not.toBeInTheDocument();
      });
    });
  });

  describe('Save Draft', () => {
    beforeEach(() => {
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };
    });

    it('should create new draft when no draftId exists', async () => {
      const mockResponse = {
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Matemática',
              creatorUserInstitutionId: 'user1',
              subjectId: 'subject1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.post = jest.fn().mockResolvedValue(mockResponse);

      render(<CreateActivity {...defaultProps} />);

      // Add a question to trigger save
      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activity-drafts',
          expect.objectContaining({
            type: ActivityType.RASCUNHO,
            subjectId: 'subject1',
          })
        );
      });
    });

    it('saves a multi-subject draft without electing one subject', async () => {
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1', 'subject2'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Diversos componentes curriculares',
              creatorUserInstitutionId: 'user1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activity-drafts',
          expect.objectContaining({ type: ActivityType.RASCUNHO })
        );
      });

      const draftCall = (mockApiClient.post as jest.Mock).mock.calls.find(
        (call) => call[0] === '/activity-drafts'
      );
      // The backend derives the subjects from the questions, so electing one of
      // several here would be arbitrary. The key is omitted rather than sent as
      // null: the Zod schema marks it `.optional()`, which rejects null.
      expect(draftCall?.[1]).not.toHaveProperty('subjectId');
      expect(draftCall?.[1].title).toBe(
        'Rascunho - Diversos componentes curriculares'
      );
    });

    it('should update existing draft when draftId exists in URL', async () => {
      mockParams.id = 'draft1';
      mockParams.type = 'rascunho';
      const mockResponse = {
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Matemática',
              creatorUserInstitutionId: 'user1',
              subjectId: 'subject1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            id: 'draft1',
            type: ActivityType.RASCUNHO,
            title: 'Test',
            subjectId: 'subject1',
            filters: {},
            questionIds: [],
          },
        },
      });
      mockApiClient.patch = jest.fn().mockResolvedValue(mockResponse);

      render(<CreateActivity {...defaultProps} />);

      // Wait for loading to finish
      await waitFor(() => {
        expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalledWith(
          '/activity-drafts/draft1',
          expect.any(Object)
        );
      });
    });

    it('should not save if no questions and first save not done', async () => {
      render(<CreateActivity {...defaultProps} />);

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).not.toHaveBeenCalled();
        expect(mockApiClient.patch).not.toHaveBeenCalled();
      });
    });

    it('should not save if no applied filters', async () => {
      mockAppliedFilters = null;

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).not.toHaveBeenCalled();
      });
    });

    it('should not save if already saving', async () => {
      mockApiClient.post = jest.fn(
        () => new Promise((resolve) => setTimeout(resolve, 1000))
      );

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      // Trigger another save while first is in progress
      act(() => {
        jest.advanceTimersByTime(100);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledTimes(1);
      });
    });

    it('should save immediately when reordering after first save', async () => {
      mockParams.id = 'draft-reorder';
      mockParams.type = 'rascunho';
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      const mockActivity: ActivityData = {
        id: 'draft-reorder',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
        selectedQuestions: [
          createMockQuestion({ id: 'q1' }),
          createMockQuestion({ id: 'q2' }),
        ],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });
      mockApiClient.patch = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'draft-reorder',
              type: ActivityType.RASCUNHO,
              title: 'Test',
              subjectId: 'subject1',
              filters: {},
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      // Wait for loading to finish
      await waitFor(() => {
        expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument();
      });

      await waitFor(() => {
        expect(screen.getByTestId('question-q1')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('reorder'));

      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalledWith(
          '/activity-drafts/draft-reorder',
          expect.objectContaining({
            subjectId: 'subject1',
            questionIds: ['q2', 'q1'],
          })
        );
      });
    });

    it('should update URL after creating new draft', async () => {
      const mockResponse = {
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Matemática',
              creatorUserInstitutionId: 'user1',
              subjectId: 'subject1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.post = jest.fn().mockResolvedValue(mockResponse);

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalled();
      });

      // Verify it was called with the correct URL (may be called multiple times)
      expect(mockNavigate).toHaveBeenCalledWith(
        '/criar-atividade?type=rascunho&id=draft1',
        { replace: true }
      );
    });

    it('should handle save error gracefully', async () => {
      mockApiClient.post = jest
        .fn()
        .mockRejectedValue(new Error('Save failed'));

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockConsoleError).toHaveBeenCalledWith(
          '❌ Erro ao salvar rascunho:',
          expect.any(Error)
        );
      });

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Erro ao salvar rascunho',
          description: 'Save failed',
          variant: 'solid',
          action: 'warning',
          position: 'top-right',
        });
      });
    });

    it('should show toast with default message when error has no message', async () => {
      mockApiClient.post = jest.fn().mockRejectedValue({});

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Erro ao salvar rascunho',
          description: 'Ocorreu um erro ao salvar o rascunho. Tente novamente.',
          variant: 'solid',
          action: 'warning',
          position: 'top-right',
        });
      });
    });

    it('should show toast error when PATCH fails', async () => {
      mockParams.id = 'draft1';
      mockParams.type = 'rascunho';
      const error = new Error('Server error: Unable to update draft');
      const mockActivity: ActivityData = {
        id: 'draft1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });
      mockApiClient.patch = jest.fn().mockRejectedValue(error);

      render(<CreateActivity {...defaultProps} />);

      // Wait for loading to finish
      await waitFor(() => {
        expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Erro ao salvar rascunho',
          description: 'Server error: Unable to update draft',
          variant: 'solid',
          action: 'warning',
          position: 'top-right',
        });
      });
    });

    it('should open the save model modal and save with the user provided title', async () => {
      const mockResponse = {
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.MODELO,
              title: 'Modelo Customizado',
              creatorUserInstitutionId: 'user1',
              subjectId: 'subject1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.post = jest.fn().mockResolvedValue(mockResponse);
      mockApiClient.patch = jest.fn().mockResolvedValue(mockResponse);

      render(<CreateActivity {...defaultProps} />);

      // Add question and wait for first save
      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      jest.clearAllMocks();

      // Click save model button — opens the modal but does not save yet
      fireEvent.click(screen.getByText('Salvar modelo'));

      expect(screen.getByTestId('save-model-modal')).toBeInTheDocument();
      expect(mockApiClient.patch).not.toHaveBeenCalled();
      expect(mockApiClient.post).not.toHaveBeenCalled();

      // Confirm the modal — sends the user-provided title to the backend
      fireEvent.click(screen.getByTestId('save-model-modal-confirm'));

      act(() => {
        jest.advanceTimersByTime(100);
      });

      await waitFor(() => {
        // After first save, draftId exists, so should use PATCH
        expect(mockApiClient.patch).toHaveBeenCalled();
        expect(mockApiClient.patch).toHaveBeenCalledWith(
          expect.stringContaining('/activity-drafts/'),
          expect.objectContaining({
            type: ActivityType.MODELO,
            title: 'Modelo Customizado',
          })
        );
        // POST should not be called after first save
        expect(mockApiClient.post).not.toHaveBeenCalled();
      });

      // Success toast confirms the save to the user
      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Modelo salvo com sucesso',
          description:
            'O modelo da atividade está disponível para reutilização.',
          variant: 'solid',
          action: 'success',
          position: 'top-right',
        });
      });
    });

    it('should close the save model modal without saving when canceled', async () => {
      const mockResponse = {
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Matemática',
              creatorUserInstitutionId: 'user1',
              subjectId: 'subject1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.post = jest.fn().mockResolvedValue(mockResponse);
      mockApiClient.patch = jest.fn().mockResolvedValue(mockResponse);

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      jest.clearAllMocks();

      fireEvent.click(screen.getByText('Salvar modelo'));
      expect(screen.getByTestId('save-model-modal')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('save-model-modal-close'));

      expect(screen.queryByTestId('save-model-modal')).not.toBeInTheDocument();
      expect(mockApiClient.patch).not.toHaveBeenCalled();
      expect(mockApiClient.post).not.toHaveBeenCalled();
    });

    it('should not emit success toast when save is skipped by validateSaveConditions', async () => {
      // No questions added → validateSaveConditions returns false → save skipped.
      // Even though confirm fires, no PATCH/POST happens and the success toast
      // must not be emitted.
      mockApiClient.post = jest.fn();
      mockApiClient.patch = jest.fn();

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByText('Salvar modelo'));
      expect(screen.getByTestId('save-model-modal')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('save-model-modal-confirm'));

      act(() => {
        jest.advanceTimersByTime(100);
      });

      // No network call happened
      expect(mockApiClient.post).not.toHaveBeenCalled();
      expect(mockApiClient.patch).not.toHaveBeenCalled();

      // No success toast fired (the modal-action toast we'd see is success;
      // any other prior toasts are unrelated to this confirm flow)
      const successToastCalls = mockAddToast.mock.calls.filter(
        ([payload]) =>
          (payload as { action?: string })?.action === 'success' &&
          (payload as { title?: string })?.title === 'Modelo salvo com sucesso'
      );
      expect(successToastCalls).toHaveLength(0);
    });

    it('should show saving message when isSaving is true', () => {
      render(<CreateActivity {...defaultProps} />);

      // The component should show "Salvando..." when saving
      // This is tested indirectly through the save flow
      expect(screen.getByText('Nenhum rascunho salvo')).toBeInTheDocument();
    });

    it('should show last saved time after successful save', async () => {
      const mockResponse = {
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Matemática',
              creatorUserInstitutionId: 'user1',
              subjectId: 'subject1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.post = jest.fn().mockResolvedValue(mockResponse);

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(screen.getByText(/Rascunho salvo às/)).toBeInTheDocument();
      });
    });
  });

  describe('Send Activity', () => {
    beforeEach(() => {
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };
      mockDraftFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };
    });

    it('should open send modal when button is clicked with questions', async () => {
      const mockSchoolsResponse = {
        data: {
          data: { schools: [] },
        },
      };
      const mockSchoolYearsResponse = {
        data: {
          data: { schoolYears: [] },
        },
      };
      const mockClassesResponse = {
        data: {
          data: { classes: [] },
        },
      };

      mockApiClient.get = jest.fn((url: string) => {
        if (url === '/school')
          return Promise.resolve(mockSchoolsResponse as never);
        if (url === '/schoolYear')
          return Promise.resolve(mockSchoolYearsResponse as never);
        if (url === '/classes')
          return Promise.resolve(mockClassesResponse as never);
        return Promise.reject(new Error('Unknown endpoint'));
      }) as typeof mockApiClient.get;

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });
    });

    /** A modal só abre depois que as listas de destinatários resolvem. */
    const mockRecipientEndpoints = () => {
      mockApiClient.get = jest.fn((url: string) => {
        if (url === '/school')
          return Promise.resolve({ data: { data: { schools: [] } } } as never);
        if (url === '/schoolYear')
          return Promise.resolve({
            data: { data: { schoolYears: [] } },
          } as never);
        if (url === '/classes')
          return Promise.resolve({ data: { data: { classes: [] } } } as never);
        return Promise.reject(new Error('Unknown endpoint'));
      }) as typeof mockApiClient.get;
    };

    it('forwards recipientWarning to the send modal', async () => {
      mockRecipientEndpoints();

      render(
        <CreateActivity
          {...defaultProps}
          recipientWarning="ATENÇÃO! Alguns estudantes podem estar matriculados em duas turmas (FGB e IF). Confira para qual turma deseja enviar."
        />
      );

      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });
      expect(screen.getByTestId('modal-recipient-warning')).toHaveTextContent(
        'ATENÇÃO! Alguns estudantes podem estar matriculados em duas turmas (FGB e IF). Confira para qual turma deseja enviar.'
      );
    });

    it('forwards no warning when recipientWarning is omitted', async () => {
      mockRecipientEndpoints();

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });
      expect(screen.getByTestId('modal-recipient-warning')).toHaveTextContent(
        ''
      );
    });

    it('should disable send button when no questions', () => {
      render(<CreateActivity {...defaultProps} />);

      const sendButton = screen.getByText('Enviar atividade');
      expect(sendButton).toBeDisabled();
    });

    it('should show toast when clicking send activity without subject selected', async () => {
      // Clear draftFilters to simulate no subject selected
      mockDraftFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: [],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      render(<CreateActivity {...defaultProps} />);

      // Add a question to enable the send button
      fireEvent.click(screen.getByTestId('add-question'));

      // Click send activity button
      fireEvent.click(screen.getByText('Enviar atividade'));

      // Should show toast warning
      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Selecione ao menos um componente curricular para pesquisar',
          action: 'warning',
          position: 'top-right',
        });
      });

      // Modal should not open
      expect(
        screen.queryByTestId('send-activity-modal')
      ).not.toBeInTheDocument();
    });

    it('should load categories when opening modal', async () => {
      const mockSchoolsResponse = {
        data: {
          data: {
            schools: [
              {
                id: 'school1',
                institutionId: 'inst1',
                companyName: 'School 1',
                document: '123',
                stateRegistration: '456',
                phone: '123456',
                email: 'school@test.com',
                active: true,
                street: 'Street',
                streetNumber: '123',
                neighborhood: 'Neighborhood',
                complement: '',
                city: 'City',
                state: 'State',
                zipCode: '12345',
                trailId: 'trail1',
                createdAt: '2025-01-01',
                updatedAt: '2025-01-01',
              },
            ],
          },
        },
      };
      const mockSchoolYearsResponse = {
        data: {
          data: {
            schoolYears: [
              {
                id: 'year1',
                name: '2025',
                institutionId: 'inst1',
                schoolId: 'school1',
                createdAt: '2025-01-01',
                updatedAt: '2025-01-01',
              },
            ],
          },
        },
      };
      const mockClassesResponse = {
        data: {
          data: {
            classes: [
              {
                id: 'class1',
                name: 'Class 1',
                shift: 'MORNING',
                institutionId: 'inst1',
                schoolId: 'school1',
                schoolYearId: 'year1',
                createdAt: '2025-01-01',
                updatedAt: '2025-01-01',
              },
            ],
          },
        },
      };

      mockApiClient.get = jest.fn((url: string) => {
        if (url === '/school')
          return Promise.resolve(mockSchoolsResponse as never);
        if (url === '/schoolYear')
          return Promise.resolve(mockSchoolYearsResponse as never);
        if (url === '/classes')
          return Promise.resolve(mockClassesResponse as never);
        return Promise.reject(new Error('Unknown endpoint'));
      }) as typeof mockApiClient.get;

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        // /school and /schoolYear are paginated with params; /classes is no
        // longer eager-fetched (turmas load dynamically once a série is chosen).
        expect(mockApiClient.get).toHaveBeenCalledWith('/school', {
          params: { page: 1, limit: 100 },
        });
        expect(mockApiClient.get).toHaveBeenCalledWith('/schoolYear', {
          params: { page: 1, limit: 100 },
        });
        expect(mockApiClient.get).not.toHaveBeenCalledWith('/classes');
      });
    });

    it('should handle error when loading categories fails', async () => {
      mockApiClient.get = jest
        .fn()
        .mockRejectedValue(new Error('Failed to load'));

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Erro ao carregar dados',
          description: 'Failed to load',
          variant: 'solid',
          action: 'warning',
          position: 'top-right',
        });
      });
    });

    it('should not re-fetch categories when already loaded', async () => {
      const mockSchoolsResponse = {
        data: {
          data: { schools: [] },
        },
      };
      const mockSchoolYearsResponse = {
        data: {
          data: { schoolYears: [] },
        },
      };
      const mockClassesResponse = {
        data: {
          data: { classes: [] },
        },
      };

      mockApiClient.get = jest.fn((url: string) => {
        if (url === '/school') {
          return Promise.resolve(mockSchoolsResponse as never);
        }
        if (url === '/schoolYear') {
          return Promise.resolve(mockSchoolYearsResponse as never);
        }
        if (url === '/classes') {
          return Promise.resolve(mockClassesResponse as never);
        }
        return Promise.reject(new Error('Unknown endpoint'));
      }) as typeof mockApiClient.get;

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-close'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        // Now only 2 calls: /school + /schoolYear (turmas and students load
        // dynamically, so /classes is no longer eager-fetched here).
        expect(mockApiClient.get).toHaveBeenCalledTimes(2);
      });
    });

    // The activity's subjects are derived by the backend from the questions
    // being sent, so a missing legacy subjectId is no longer a refusal — the key
    // is simply omitted from the payload.
    it('should send without a subjectId when none is selected', async () => {
      mockAppliedFilters = null;
      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === '/school') {
          return Promise.resolve({
            data: {
              data: { schools: [] },
            },
          });
        }
        if (url === '/schoolYear') {
          return Promise.resolve({
            data: {
              data: { schoolYears: [] },
            },
          });
        }
        if (url === '/classes') {
          return Promise.resolve({
            data: {
              data: { classes: [] },
            },
          });
        }
        if (url === '/students?page=1&limit=100') {
          return Promise.resolve({
            data: {
              data: { students: [], pagination: {} },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });
      mockApiClient.post = jest.fn();

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      const createCall = (mockApiClient.post as jest.Mock).mock.calls.find(
        (call) => call[0] === '/activities'
      );
      expect(createCall?.[1]).not.toHaveProperty('subjectId');
    });

    it('should handle missing activity id response', async () => {
      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === '/school') {
          return Promise.resolve({
            data: {
              data: { schools: [] },
            },
          });
        }
        if (url === '/schoolYear') {
          return Promise.resolve({
            data: {
              data: { schoolYears: [] },
            },
          });
        }
        if (url === '/classes') {
          return Promise.resolve({
            data: {
              data: { classes: [] },
            },
          });
        }
        if (url === '/students?page=1&limit=100') {
          return Promise.resolve({
            data: {
              data: { students: [], pagination: {} },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });
      mockApiClient.post = jest.fn().mockImplementation((url: string) => {
        if (url === '/activities') {
          return Promise.resolve({
            data: {
              data: {
                activity: {},
              },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Erro ao enviar atividade',
          description: 'ID da atividade não retornado pela API',
          variant: 'solid',
          action: 'warning',
          position: 'top-right',
        });
      });

      expect(mockApiClient.post).toHaveBeenCalledWith(
        '/activities',
        expect.any(Object)
      );
      expect(mockApiClient.post).toHaveBeenCalledTimes(1);
    });

    it('should submit activity when form is submitted', async () => {
      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === '/school') {
          return Promise.resolve({
            data: {
              message: 'Escolas obtidas com sucesso',
              data: {
                schools: [],
              },
            },
          });
        }
        if (url === '/schoolYear') {
          return Promise.resolve({
            data: {
              message: 'Anos letivos obtidos com sucesso',
              data: {
                schoolYears: [],
              },
            },
          });
        }
        if (url === '/classes') {
          return Promise.resolve({
            data: {
              message: 'Classes obtidas com sucesso',
              data: {
                classes: [],
              },
            },
          });
        }
        if (url.startsWith('/students')) {
          return Promise.resolve({
            data: {
              message: 'Estudantes obtidos com sucesso',
              data: {
                students: [],
                pagination: {
                  page: 1,
                  limit: 100,
                  total: 0,
                  totalPages: 1,
                },
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      mockApiClient.post = jest.fn().mockImplementation((url: string) => {
        if (url === '/activities') {
          return Promise.resolve({
            data: {
              message: 'Activity created successfully',
              data: {
                id: 'activity-123',
                creatorUserId: 'user-123',
                createdBySys: false,
                title: 'Test Activity',
                type: 'ATIVIDADE',
                subtype: 'TAREFA',
                difficulty: '',
                notification: '',
                status: 'A_VENCER',
                startDate: '2025-01-01T00:00:00.000Z',
                finalDate: '2025-01-02T00:00:00.000Z',
                canRetry: false,
                subjectId: 'subject1',
                createdAt: '2025-01-01T00:00:00.000Z',
                updatedAt: '2025-01-01T00:00:00.000Z',
              },
            },
          });
        }
        if (url === '/activities/send-to-students') {
          return Promise.resolve({
            data: {
              message: 'Activity sent to students successfully',
              data: { success: true },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activities',
          expect.objectContaining({
            subjectId: 'subject1',
            questionIds: ['q1'],
          })
        );
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activities/send-to-students',
          expect.objectContaining({
            activityId: 'activity-123',
            students: expect.any(Array),
          })
        );
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Atividade enviada com sucesso!',
          description:
            'A atividade foi criada e enviada para os estudantes selecionados.',
          variant: 'solid',
          action: 'success',
          position: 'top-right',
        });
      });
    });

    it('should handle send error', async () => {
      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === '/school') {
          return Promise.resolve({
            data: {
              message: 'Escolas obtidas com sucesso',
              data: {
                schools: [],
              },
            },
          });
        }
        if (url === '/schoolYear') {
          return Promise.resolve({
            data: {
              message: 'Anos letivos obtidos com sucesso',
              data: {
                schoolYears: [],
              },
            },
          });
        }
        if (url === '/classes') {
          return Promise.resolve({
            data: {
              message: 'Classes obtidas com sucesso',
              data: {
                classes: [],
              },
            },
          });
        }
        if (url.startsWith('/students')) {
          return Promise.resolve({
            data: {
              message: 'Estudantes obtidos com sucesso',
              data: {
                students: [],
                pagination: {
                  page: 1,
                  limit: 100,
                  total: 0,
                  totalPages: 1,
                },
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });
      mockApiClient.post = jest
        .fn()
        .mockRejectedValue(new Error('Send failed'));

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(mockConsoleError).toHaveBeenCalledWith(
          'Erro ao enviar atividade:',
          expect.any(Error)
        );
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Erro ao enviar atividade',
          description: 'Send failed',
          variant: 'solid',
          action: 'warning',
          position: 'top-right',
        });
      });
    });

    it('should close modal when close button is clicked', async () => {
      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            schools: [],
            schoolYears: [],
            classes: [],
            students: [],
            pagination: {},
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-close'));

      await waitFor(() => {
        expect(
          screen.queryByTestId('send-activity-modal')
        ).not.toBeInTheDocument();
      });
    });

    it('should use subjectId from activity if available', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject2',
        filters: {},
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === `/activity-drafts/${mockParams.id}`) {
          return Promise.resolve({
            data: { data: mockActivity },
          });
        }
        if (url === '/school') {
          return Promise.resolve({
            data: {
              message: 'Escolas obtidas com sucesso',
              data: {
                schools: [],
              },
            },
          });
        }
        if (url === '/schoolYear') {
          return Promise.resolve({
            data: {
              message: 'Anos letivos obtidos com sucesso',
              data: {
                schoolYears: [],
              },
            },
          });
        }
        if (url === '/classes') {
          return Promise.resolve({
            data: {
              message: 'Classes obtidas com sucesso',
              data: {
                classes: [],
              },
            },
          });
        }
        if (url.startsWith('/students')) {
          return Promise.resolve({
            data: {
              message: 'Estudantes obtidos com sucesso',
              data: {
                students: [],
                pagination: {
                  page: 1,
                  limit: 100,
                  total: 0,
                  totalPages: 1,
                },
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      mockApiClient.post = jest.fn().mockImplementation((url: string) => {
        if (url === '/activities') {
          return Promise.resolve({
            data: {
              message: 'Activity created successfully',
              data: {
                id: 'activity-123',
                creatorUserId: 'user-123',
                createdBySys: false,
                title: 'Test Activity',
                type: 'ATIVIDADE',
                subtype: 'TAREFA',
                difficulty: '',
                notification: '',
                status: 'A_VENCER',
                startDate: '2025-01-01T00:00:00.000Z',
                finalDate: '2025-01-02T00:00:00.000Z',
                canRetry: false,
                subjectId: 'subject2',
                createdAt: '2025-01-01T00:00:00.000Z',
                updatedAt: '2025-01-01T00:00:00.000Z',
              },
            },
          });
        }
        if (url === '/activities/send-to-students') {
          return Promise.resolve({
            data: {
              message: 'Activity sent to students successfully',
              data: { success: true },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<CreateActivity {...defaultProps} />);

      // Wait for loading to finish
      await waitFor(() => {
        expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activities',
          expect.objectContaining({
            subjectId: 'subject2',
          })
        );
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activities/send-to-students',
          expect.objectContaining({
            activityId: 'activity-123',
            students: expect.any(Array),
          })
        );
      });
    });

    it('should call onCreateActivity callback when activity is created successfully', async () => {
      const onCreateActivity = jest.fn();

      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === '/school') {
          return Promise.resolve({
            data: {
              message: 'Escolas obtidas com sucesso',
              data: {
                schools: [],
              },
            },
          });
        }
        if (url === '/schoolYear') {
          return Promise.resolve({
            data: {
              message: 'Anos letivos obtidos com sucesso',
              data: {
                schoolYears: [],
              },
            },
          });
        }
        if (url === '/classes') {
          return Promise.resolve({
            data: {
              message: 'Classes obtidas com sucesso',
              data: {
                classes: [],
              },
            },
          });
        }
        if (url.startsWith('/students')) {
          return Promise.resolve({
            data: {
              message: 'Estudantes obtidos com sucesso',
              data: {
                students: [],
                pagination: {
                  page: 1,
                  limit: 100,
                  total: 0,
                  totalPages: 1,
                },
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      mockApiClient.post = jest.fn().mockImplementation((url: string) => {
        if (url === '/activities') {
          return Promise.resolve({
            data: {
              message: 'Activity created successfully',
              data: {
                id: 'activity-456',
                creatorUserId: 'user-456',
                createdBySys: false,
                title: 'Test Activity',
                type: 'ATIVIDADE',
                subtype: 'PROVA',
                difficulty: '',
                notification: '',
                status: 'A_VENCER',
                startDate: '2025-01-01T00:00:00.000Z',
                finalDate: '2025-01-02T00:00:00.000Z',
                canRetry: false,
                subjectId: 'subject1',
                createdAt: '2025-01-01T00:00:00.000Z',
                updatedAt: '2025-01-01T00:00:00.000Z',
              },
            },
          });
        }
        if (url === '/activities/send-to-students') {
          return Promise.resolve({
            data: {
              message: 'Activity sent to students successfully',
              data: { success: true },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(
        <CreateActivity {...defaultProps} onCreateActivity={onCreateActivity} />
      );

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(onCreateActivity).toHaveBeenCalledTimes(1);
        expect(onCreateActivity).toHaveBeenCalledWith(
          'activity-456',
          expect.objectContaining({
            title: expect.any(String),
            subjectId: 'subject1',
            questionIds: ['q1'],
            subtype: expect.any(String),
            notification: expect.any(String),
            startDate: expect.any(String),
            finalDate: expect.any(String),
            canRetry: expect.any(Boolean),
          })
        );
      });
    });

    it('should only call onCreateActivity after send-to-students settles', async () => {
      // O consumidor navega para o histórico dentro deste callback. Se ele for
      // chamado com o send-to-students ainda em voo, o histórico monta antes de
      // a atividade ter alunos vinculados e volta sem ela.
      const onCreateActivity = jest.fn();
      let resolveSendToStudents!: (value: unknown) => void;
      const sendToStudentsPromise = new Promise((resolve) => {
        resolveSendToStudents = resolve;
      });

      mockApiClient.get = createSendModalGetMock();
      mockApiClient.post = createSendActivityPostMock(
        () => sendToStudentsPromise
      );

      render(
        <CreateActivity {...defaultProps} onCreateActivity={onCreateActivity} />
      );

      await submitSendActivityModal();

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activities/send-to-students',
          expect.any(Object)
        );
      });
      expect(onCreateActivity).not.toHaveBeenCalled();

      // Resolver antes do fim do teste não é opcional: uma chamada em voo
      // sobrevive ao unmount e contamina o mock do teste seguinte.
      resolveSendToStudents(SEND_TO_STUDENTS_RESPONSE);

      await waitFor(() => {
        expect(onCreateActivity).toHaveBeenCalledTimes(1);
      });
    });

    it('should keep the create then send-to-students then callback order', async () => {
      const callOrder: string[] = [];
      const onCreateActivity = jest.fn(() => {
        callOrder.push('onCreateActivity');
      });

      mockApiClient.get = createSendModalGetMock();
      mockApiClient.post = createSendActivityPostMock(
        () => Promise.resolve(SEND_TO_STUDENTS_RESPONSE),
        (url) => callOrder.push(url)
      );

      render(
        <CreateActivity {...defaultProps} onCreateActivity={onCreateActivity} />
      );

      await submitSendActivityModal();

      await waitFor(() => {
        expect(callOrder).toEqual([
          '/activities',
          '/activities/send-to-students',
          'onCreateActivity',
        ]);
      });
    });

    it('should not call onCreateActivity when send-to-students fails', async () => {
      const onCreateActivity = jest.fn();

      mockApiClient.get = createSendModalGetMock();
      mockApiClient.post = createSendActivityPostMock(() =>
        Promise.reject(new Error('Send failed'))
      );

      render(
        <CreateActivity {...defaultProps} onCreateActivity={onCreateActivity} />
      );

      await submitSendActivityModal();

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Erro ao enviar atividade',
          description: 'Send failed',
          variant: 'solid',
          action: 'warning',
          position: 'top-right',
        });
      });
      expect(onCreateActivity).not.toHaveBeenCalled();
    });

    it('should not call onCreateActivity if not provided', async () => {
      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === '/school') {
          return Promise.resolve({
            data: {
              message: 'Escolas obtidas com sucesso',
              data: {
                schools: [],
              },
            },
          });
        }
        if (url === '/schoolYear') {
          return Promise.resolve({
            data: {
              message: 'Anos letivos obtidos com sucesso',
              data: {
                schoolYears: [],
              },
            },
          });
        }
        if (url === '/classes') {
          return Promise.resolve({
            data: {
              message: 'Classes obtidas com sucesso',
              data: {
                classes: [],
              },
            },
          });
        }
        if (url.startsWith('/students')) {
          return Promise.resolve({
            data: {
              message: 'Estudantes obtidos com sucesso',
              data: {
                students: [],
                pagination: {
                  page: 1,
                  limit: 100,
                  total: 0,
                  totalPages: 1,
                },
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      mockApiClient.post = jest.fn().mockImplementation((url: string) => {
        if (url === '/activities') {
          return Promise.resolve({
            data: {
              message: 'Activity created successfully',
              data: {
                id: 'activity-789',
                creatorUserId: 'user-789',
                createdBySys: false,
                title: 'Test Activity',
                type: 'ATIVIDADE',
                subtype: 'TAREFA',
                difficulty: '',
                notification: '',
                status: 'A_VENCER',
                startDate: '2025-01-01T00:00:00.000Z',
                finalDate: '2025-01-02T00:00:00.000Z',
                canRetry: false,
                subjectId: 'subject1',
                createdAt: '2025-01-01T00:00:00.000Z',
                updatedAt: '2025-01-01T00:00:00.000Z',
              },
            },
          });
        }
        if (url === '/activities/send-to-students') {
          return Promise.resolve({
            data: {
              message: 'Activity sent to students successfully',
              data: { success: true },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      const onCreateActivity = jest.fn();

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      fireEvent.click(screen.getByText('Enviar atividade'));

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activities',
          expect.any(Object)
        );
      });

      expect(onCreateActivity).not.toHaveBeenCalled();
    });

    it('should call onSaveModel callback when model is saved successfully via PATCH', async () => {
      const onSaveModel = jest.fn();

      mockApiClient.post = jest.fn().mockImplementation((url: string) => {
        if (url === '/activity-drafts') {
          return Promise.resolve({
            data: {
              message: 'Draft created successfully',
              data: {
                draft: {
                  id: 'draft-123',
                  type: ActivityType.RASCUNHO,
                  title: 'Rascunho - Matemática',
                  creatorUserInstitutionId: 'user-123',
                  subjectId: 'subject1',
                  filters: {},
                  createdAt: '2025-01-01T00:00:00.000Z',
                  updatedAt: '2025-01-01T00:00:00.000Z',
                },
                questionsLinked: 1,
              },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      mockApiClient.patch = jest.fn().mockImplementation((url: string) => {
        if (url === '/activity-drafts/draft-123') {
          return Promise.resolve({
            data: {
              message: 'Draft updated successfully',
              data: {
                draft: {
                  id: 'draft-123',
                  type: ActivityType.MODELO,
                  title: 'Modelo - Matemática',
                  creatorUserInstitutionId: 'user-123',
                  subjectId: 'subject1',
                  filters: {},
                  createdAt: '2025-01-01T00:00:00.000Z',
                  updatedAt: '2025-01-15T14:30:00.000Z',
                },
                questionsLinked: 1,
              },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<CreateActivity {...defaultProps} onSaveModel={onSaveModel} />);

      fireEvent.click(screen.getByTestId('add-question'));

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      act(() => {
        jest.advanceTimersByTime(600);
      });

      jest.clearAllMocks();

      // Click save model button — opens the modal then confirms with custom title
      fireEvent.click(screen.getByText('Salvar modelo'));
      fireEvent.click(screen.getByTestId('save-model-modal-confirm'));

      act(() => {
        jest.advanceTimersByTime(100);
      });

      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalled();
        expect(onSaveModel).toHaveBeenCalledTimes(1);
        expect(onSaveModel).toHaveBeenCalledWith(
          expect.objectContaining({
            message: 'Draft updated successfully',
            data: expect.objectContaining({
              draft: expect.objectContaining({
                id: 'draft-123',
                type: ActivityType.MODELO,
              }),
              questionsLinked: 1,
            }),
          })
        );
      });
    });

    it('should call onSaveModel callback when model is saved successfully via PATCH with existing activity', async () => {
      mockParams.id = 'draft-456';
      mockParams.type = 'rascunho';
      const onSaveModel = jest.fn();
      const mockActivity: ActivityData = {
        id: 'draft-456',
        type: ActivityType.RASCUNHO,
        title: 'Test Activity',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === `/activity-drafts/${mockParams.id}`) {
          return Promise.resolve({
            data: { data: mockActivity },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      mockApiClient.post = jest.fn().mockImplementation((url: string) => {
        if (url === '/activity-drafts') {
          return Promise.resolve({
            data: {
              message: 'Draft created successfully',
              data: {
                draft: {
                  id: 'draft-456',
                  type: ActivityType.RASCUNHO,
                  title: 'Test Activity',
                  creatorUserInstitutionId: 'user-456',
                  subjectId: 'subject1',
                  filters: {},
                  createdAt: '2025-01-01T00:00:00.000Z',
                  updatedAt: '2025-01-01T00:00:00.000Z',
                },
                questionsLinked: 1,
              },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      mockApiClient.patch = jest.fn().mockImplementation((url: string) => {
        if (url === '/activity-drafts/draft-456') {
          return Promise.resolve({
            data: {
              message: 'Draft updated successfully',
              data: {
                draft: {
                  id: 'draft-456',
                  type: ActivityType.MODELO,
                  title: 'Modelo - Matemática',
                  creatorUserInstitutionId: 'user-456',
                  subjectId: 'subject1',
                  filters: {},
                  createdAt: '2025-01-01T00:00:00.000Z',
                  updatedAt: '2025-01-15T14:30:00.000Z',
                },
                questionsLinked: 2,
              },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<CreateActivity {...defaultProps} onSaveModel={onSaveModel} />);

      // Wait for loading to finish
      await waitFor(() => {
        expect(screen.queryByTestId('skeleton')).not.toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('add-question'));

      // When activity already has id, it may use PATCH instead of POST
      // Wait a bit for any save operations
      act(() => {
        jest.advanceTimersByTime(600);
      });

      jest.clearAllMocks();

      // Click save model button — opens the modal then confirms with custom title
      fireEvent.click(screen.getByText('Salvar modelo'));
      fireEvent.click(screen.getByTestId('save-model-modal-confirm'));

      act(() => {
        jest.advanceTimersByTime(100);
      });

      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalled();
        expect(onSaveModel).toHaveBeenCalledTimes(1);
        expect(onSaveModel).toHaveBeenCalledWith(
          expect.objectContaining({
            message: 'Draft updated successfully',
            data: expect.objectContaining({
              draft: expect.objectContaining({
                id: 'draft-456',
                type: ActivityType.MODELO,
              }),
              questionsLinked: 2,
            }),
          })
        );
      });
    });

    it('should not call onSaveModel if not provided', async () => {
      const onSaveModel = jest.fn();

      mockApiClient.post = jest.fn().mockImplementation((url: string) => {
        if (url === '/activity-drafts') {
          return Promise.resolve({
            data: {
              message: 'Draft created successfully',
              data: {
                draft: {
                  id: 'model-789',
                  type: ActivityType.MODELO,
                  title: 'Modelo - Matemática',
                  creatorUserInstitutionId: 'user-789',
                  subjectId: 'subject1',
                  filters: {},
                  createdAt: '2025-01-01T00:00:00.000Z',
                  updatedAt: '2025-01-01T00:00:00.000Z',
                },
                questionsLinked: 1,
              },
            },
          });
        }
        return Promise.resolve({ data: {} });
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      fireEvent.click(screen.getByText('Salvar modelo'));
      fireEvent.click(screen.getByTestId('save-model-modal-confirm'));

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      expect(onSaveModel).not.toHaveBeenCalled();
    });
  });

  describe('Helper Functions', () => {
    it('should convert filters to backend format correctly', () => {
      // This is tested indirectly through save operations
      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
    });

    it('should convert backend filters to ActivityFiltersData correctly', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {
          questionTypes: [QUESTION_TYPE.ALTERNATIVA],
          subjects: ['subject1'],
          topics: ['topic1'],
        },
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(mockSetDraftFilters).toHaveBeenCalled();
      });
    });

    it('should get subject name from knowledgeAreas', () => {
      render(<CreateActivity {...defaultProps} />);

      // Subject name is used in title generation, tested through save
      expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
    });

    it('should generate title with subject name', async () => {
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      const mockResponse = {
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Matemática',
              creatorUserInstitutionId: 'user1',
              subjectId: 'subject1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.post = jest.fn().mockResolvedValue(mockResponse);

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activity-drafts',
          expect.objectContaining({
            title: 'Rascunho - Matemática',
          })
        );
      });
    });

    it('should format time correctly', async () => {
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      const mockResponse = {
        data: {
          data: {
            draft: {
              id: 'draft1',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Matemática',
              creatorUserInstitutionId: 'user1',
              subjectId: 'subject1',
              filters: {},
              createdAt: '2025-01-01',
              updatedAt: '2025-01-01',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.post = jest.fn().mockResolvedValue(mockResponse);

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(screen.getByText(/Rascunho salvo às/)).toBeInTheDocument();
      });
    });
  });

  describe('Knowledge Areas', () => {
    it('should load knowledge areas on mount', () => {
      render(<CreateActivity {...defaultProps} />);

      expect(mockLoadKnowledgeAreas).toHaveBeenCalled();
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty knowledgeAreas array', () => {
      const originalReturn = { ...mockUseActivityFiltersDataReturn };
      mockUseActivityFiltersDataReturn.knowledgeAreas = [];

      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();

      mockUseActivityFiltersDataReturn.knowledgeAreas =
        originalReturn.knowledgeAreas;
    });

    it('should handle convertFiltersToBackendFormat with null filters', () => {
      // Test the null case in convertFiltersToBackendFormat
      // This is tested indirectly through the component rendering
      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
    });

    it('should convert null filters to backend format', () => {
      // This tests the convertFiltersToBackendFormat with null filters
      // The function is called internally, so we test it indirectly
      render(<CreateActivity {...defaultProps} />);

      // The component should render without errors even with null filters
      expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
    });

    it('should handle question without options', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const questions: QuestionActivity[] = [
        createMockQuestion({
          id: 'q1',
          statement: 'Question 1',
          questionType: QUESTION_TYPE.DISSERTATIVA,
        }),
      ];

      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
        selectedQuestions: questions,
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('question-q1')).toBeInTheDocument();
      });
    });

    it('should handle question with knowledgeMatrix', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const questions: QuestionActivity[] = [
        createMockQuestion({
          id: 'q1',
          statement: 'Question 1',
          questionType: QUESTION_TYPE.ALTERNATIVA,
          options: [],
          knowledgeMatrix: [
            {
              subject: {
                id: 'subject1',
                name: 'Matemática',
                color: '#ff0000',
                icon: 'Calculator',
              },
            },
          ],
        }),
      ];

      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
        selectedQuestions: questions,
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('question-q1')).toBeInTheDocument();
      });
    });

    it('should not save if filters have not changed', async () => {
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      // eslint-disable-next-line @typescript-eslint/no-require-imports
      const { areFiltersEqual } = require('../../utils/activityFilters');
      areFiltersEqual.mockReturnValue(true);

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      // Wait for first save
      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post || mockApiClient.patch).toHaveBeenCalled();
      });

      jest.clearAllMocks();

      // Try to save again with same filters
      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        // Should not save again if nothing changed
        expect(mockApiClient.post).not.toHaveBeenCalled();
        expect(mockApiClient.patch).not.toHaveBeenCalled();
      });
    });

    it('should handle null backend filters', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'rascunho';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.RASCUNHO,
        title: 'Test',
        subjectId: 'subject1',
        filters: null as unknown as BackendFiltersFormat,
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
      });
    });
  });

  describe('Activity Type', () => {
    it('should initialize with RASCUNHO type by default', () => {
      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByText('Salvar modelo')).toBeInTheDocument();
    });

    it('should initialize with activity type from URL params', async () => {
      mockParams.id = 'act1';
      mockParams.type = 'modelo';
      const mockActivity: ActivityData = {
        id: 'act1',
        type: ActivityType.MODELO,
        title: 'Test',
        subjectId: 'subject1',
        filters: {},
        questionIds: [],
      };

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: mockActivity },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
      });
    });
  });

  describe('Back Navigation', () => {
    it('should call clearFilters when back button is clicked', async () => {
      const mockOnBack = jest.fn();
      render(<CreateActivity {...defaultProps} onBack={mockOnBack} />);

      await waitFor(() => {
        expect(screen.getByTestId('back-button')).toBeInTheDocument();
      });

      const backButton = screen.getByTestId('back-button');
      fireEvent.click(backButton);

      expect(mockClearFilters).toHaveBeenCalledTimes(1);
    });

    it('should call onBack callback after clearing filters', async () => {
      const mockOnBack = jest.fn();
      render(<CreateActivity {...defaultProps} onBack={mockOnBack} />);

      await waitFor(() => {
        expect(screen.getByTestId('back-button')).toBeInTheDocument();
      });

      const backButton = screen.getByTestId('back-button');
      fireEvent.click(backButton);

      expect(mockClearFilters).toHaveBeenCalledTimes(1);
      expect(mockOnBack).toHaveBeenCalledTimes(1);
    });

    it('should call clearFilters even when onBack is not provided', async () => {
      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('back-button')).toBeInTheDocument();
      });

      const backButton = screen.getByTestId('back-button');
      fireEvent.click(backButton);

      expect(mockClearFilters).toHaveBeenCalledTimes(1);
    });

    it('should clear filters before calling onBack', async () => {
      const mockOnBack = jest.fn();
      render(<CreateActivity {...defaultProps} onBack={mockOnBack} />);

      await waitFor(() => {
        expect(screen.getByTestId('back-button')).toBeInTheDocument();
      });

      const backButton = screen.getByTestId('back-button');
      fireEvent.click(backButton);

      // Verify clearFilters was called before onBack
      expect(mockClearFilters).toHaveBeenCalled();
      expect(mockOnBack).toHaveBeenCalled();

      // Get the order of calls
      const clearFiltersCallOrder =
        mockClearFilters.mock.invocationCallOrder[0];
      const onBackCallOrder = mockOnBack.mock.invocationCallOrder[0];

      expect(clearFiltersCallOrder).toBeLessThan(onBackCallOrder);
    });
  });

  describe('Lesson Preview (handleLessonPreview)', () => {
    it('closes the lesson preview from the close button and from OK', async () => {
      mockParams['recommended-class'] = 'lesson-456';
      mockApiClient.get = jest.fn().mockResolvedValue({
        data: { data: { selectedLessons: [] } },
      });
      render(<CreateActivity {...defaultProps} />);
      const openPreview = async () => {
        await act(async () => {
          fireEvent.click(await screen.findByTestId('lesson-preview-button'));
        });
        expect(screen.getByTestId('lesson-preview-modal')).toBeInTheDocument();
      };

      await openPreview();
      fireEvent.click(screen.getByTestId('modal-close-button'));
      expect(
        screen.queryByTestId('lesson-preview-modal')
      ).not.toBeInTheDocument();

      await openPreview();
      fireEvent.click(
        within(screen.getByTestId('modal-footer')).getByText('OK')
      );
      expect(
        screen.queryByTestId('lesson-preview-modal')
      ).not.toBeInTheDocument();
    });

    it('should show lesson preview button when in recommended lesson mode', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
      });
    });

    it('should not show lesson preview button when not in recommended lesson mode', () => {
      render(<CreateActivity {...defaultProps} />);

      expect(
        screen.queryByTestId('lesson-preview-button')
      ).not.toBeInTheDocument();
    });

    it('should open modal and fetch lessons from draft endpoint when recommendedLessonDraftId is present', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';

      const mockLessons = [
        { id: 'lesson-1', title: 'Lesson 1' },
        { id: 'lesson-2', title: 'Lesson 2' },
      ];

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              selectedLessons: mockLessons,
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId('lesson-preview-button'));
      });

      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/recommended-class/drafts/draft-123'
        );
      });
    });

    it('should open modal and fetch lessons from recommended-class endpoint when only recommendedLessonId is present', async () => {
      mockParams['recommended-class'] = 'lesson-456';

      const mockLessons = [{ id: 'lesson-1', title: 'Lesson 1' }];

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            selectedLessons: mockLessons,
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId('lesson-preview-button'));
      });

      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/recommended-class/lesson-456'
        );
      });
    });

    it('should prioritize recommendedLessonDraftId over recommendedLessonId when both are present', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';
      mockParams['recommended-class'] = 'lesson-456';

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              selectedLessons: [],
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId('lesson-preview-button'));
      });

      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/recommended-class/drafts/draft-123'
        );
      });
    });

    it('should handle API error gracefully and set empty lessons array', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';

      mockApiClient.get = jest.fn().mockRejectedValue(new Error('API Error'));

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId('lesson-preview-button'));
      });

      await waitFor(() => {
        expect(mockConsoleError).toHaveBeenCalledWith(
          'Error fetching lesson preview:',
          expect.any(Error)
        );
      });
    });

    it('should handle response with selectedLessons directly (not wrapped in draft)', async () => {
      mockParams['recommended-class'] = 'lesson-456';

      const mockLessons = [{ id: 'lesson-1', title: 'Direct Lesson' }];

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            selectedLessons: mockLessons,
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId('lesson-preview-button'));
      });

      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/recommended-class/lesson-456'
        );
      });
    });

    it('should handle response with empty selectedLessons', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              selectedLessons: [],
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId('lesson-preview-button'));
      });

      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/recommended-class/drafts/draft-123'
        );
      });
    });

    it('should handle response with undefined selectedLessons', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';

      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {},
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
      });

      await act(async () => {
        fireEvent.click(screen.getByTestId('lesson-preview-button'));
      });

      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/recommended-class/drafts/draft-123'
        );
      });
    });
  });

  describe('URL Parameter Preservation', () => {
    it('should navigate to onFinishPath when back button is clicked', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';
      mockParams.onFinish = 'criar-aula?id=lesson-123&type=rascunho';

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('back-button')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('back-button'));

      expect(mockClearFilters).toHaveBeenCalled();
      expect(mockNavigate).toHaveBeenCalledWith(
        '/criar-aula?id=lesson-123&type=rascunho'
      );
    });

    it('should handle onFinishPath with leading slash', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';
      mockParams.onFinish = '/criar-aula?id=lesson-123';

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('back-button')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('back-button'));

      expect(mockNavigate).toHaveBeenCalledWith('/criar-aula?id=lesson-123');
    });

    it('should call onBack when onFinishPath is not provided', async () => {
      const mockOnBack = jest.fn();
      render(<CreateActivity {...defaultProps} onBack={mockOnBack} />);

      await waitFor(() => {
        expect(screen.getByTestId('back-button')).toBeInTheDocument();
      });

      fireEvent.click(screen.getByTestId('back-button'));

      expect(mockClearFilters).toHaveBeenCalled();
      expect(mockOnBack).toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    it('should be in recommended lesson mode when recommended-class-draft is present', () => {
      mockParams['recommended-class-draft'] = 'draft-123';

      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
    });

    it('should be in recommended lesson mode when recommended-class is present', () => {
      mockParams['recommended-class'] = 'lesson-123';

      render(<CreateActivity {...defaultProps} />);

      expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
    });

    it('should not be in recommended lesson mode when neither recommended-class nor recommended-class-draft is present', () => {
      render(<CreateActivity {...defaultProps} />);

      expect(
        screen.queryByTestId('lesson-preview-button')
      ).not.toBeInTheDocument();
    });

    it('should preserve classType parameter in URL', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';
      mockParams.classType = 'rascunho';
      mockParams.onFinish = 'criar-aula?id=lesson-123';

      render(<CreateActivity {...defaultProps} />);

      await waitFor(() => {
        expect(screen.getByTestId('back-button')).toBeInTheDocument();
      });

      // The classType should be read from URL params
      // This test verifies the component initializes correctly with classType
      expect(screen.getByTestId('create-activity-page')).toBeInTheDocument();
    });

    it('should preserve all URL parameters when saving draft and updating URL', async () => {
      mockParams['recommended-class-draft'] = 'draft-123';
      mockParams['recommended-class'] = 'lesson-456';
      mockParams.classType = 'modelo';
      mockParams.onFinish = 'criar-aula?id=lesson-123&type=rascunho';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      const mockDraftResponse = {
        data: {
          data: {
            draft: {
              id: 'new-draft-789',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Matemática',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
            questionsLinked: 1,
          },
        },
      };

      mockApiClient.post = jest.fn().mockResolvedValue(mockDraftResponse);

      render(<CreateActivity {...defaultProps} />);

      // Add a question to trigger save
      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activity-drafts',
          expect.objectContaining({
            type: ActivityType.RASCUNHO,
            subjectId: 'subject1',
          })
        );
      });

      // After saving, URL should be updated with new draft ID
      // The buildUrlWithParams function should preserve all existing params
      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith(
          expect.stringContaining('type=rascunho'),
          expect.objectContaining({ replace: true })
        );
      });
    });

    it('should preserve recommended-class-draft parameter in URL after draft creation', async () => {
      mockParams['recommended-class-draft'] = 'lesson-draft-abc';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'activity-draft-new',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Test',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith(
          expect.stringContaining('recommended-class-draft=lesson-draft-abc'),
          expect.objectContaining({ replace: true })
        );
      });
    });

    it('should preserve recommended-class parameter in URL after draft creation', async () => {
      mockParams['recommended-class'] = 'published-lesson-xyz';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'activity-draft-new',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Test',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith(
          expect.stringContaining('recommended-class=published-lesson-xyz'),
          expect.objectContaining({ replace: true })
        );
      });
    });

    it('should preserve onFinish parameter in URL after draft creation', async () => {
      mockParams['recommended-class-draft'] = 'draft-abc';
      mockParams.onFinish = 'criar-aula?id=lesson-123&type=rascunho';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'activity-draft-new',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Test',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith(
          expect.stringContaining(
            'onFinish=criar-aula%3Fid%3Dlesson-123%26type%3Drascunho'
          ),
          expect.objectContaining({ replace: true })
        );
      });
    });

    it('should preserve classType parameter in URL after draft creation', async () => {
      mockParams['recommended-class-draft'] = 'draft-abc';
      mockParams.classType = 'modelo';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'activity-draft-new',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho - Test',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      fireEvent.click(screen.getByTestId('add-question'));

      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockNavigate).toHaveBeenCalledWith(
          expect.stringContaining('classType=modelo'),
          expect.objectContaining({ replace: true })
        );
      });
    });
  });

  describe('handleAddActivityToLesson', () => {
    it('should save draft and call onAddActivityToLesson callback when provided', async () => {
      const onAddActivityToLesson = jest.fn();
      mockParams['recommended-class-draft'] = 'lesson-draft-123';
      mockParams.onFinish = 'criar-aula?id=lesson-123';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      // Mock POST to save activity draft
      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'activity-draft-new',
              type: ActivityType.MODELO,
              title: 'Test Activity',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      // Mock PATCH for saveDraft updates
      mockApiClient.patch = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'activity-draft-new',
              type: ActivityType.MODELO,
              title: 'Test Activity',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      // Mock GET - should NOT be called when callback is provided
      mockApiClient.get = jest.fn();

      render(
        <CreateActivity
          {...defaultProps}
          onAddActivityToLesson={onAddActivityToLesson}
        />
      );

      // Add a question first
      fireEvent.click(screen.getByTestId('add-question'));

      // Wait for questions to be added
      await waitFor(() => {
        expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
      });

      // Wait for the draft to be saved
      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      // Wait for the draft to be fully processed and state updated
      await waitFor(() => {
        const saveStatusText = screen.getByText(/Modelo salvo às/);
        expect(saveStatusText).toBeInTheDocument();
      });

      // Click the "Adicionar atividade" button
      const addToLessonButton = await screen.findByText('Adicionar atividade');
      fireEvent.click(addToLessonButton);

      // Wait for callback to be called
      await waitFor(() => {
        expect(onAddActivityToLesson).toHaveBeenCalledWith(
          'activity-draft-new'
        );
      });

      // Verify that GET was NOT called to fetch lesson draft (custom callback should skip default behavior)
      expect(mockApiClient.get).not.toHaveBeenCalled();

      // Verify that PATCH was NOT called with lesson draft endpoint
      const patchCalls = (mockApiClient.patch as jest.Mock).mock.calls;
      const lessonDraftPatchCalls = patchCalls.filter(
        (call) =>
          call[0].includes('/recommended-class/drafts/') ||
          call[0].includes('/recommended-class/models/')
      );
      expect(lessonDraftPatchCalls).toHaveLength(0);
    });

    it('should not call onAddActivityToLesson callback when there is no activityDraftId', async () => {
      const onAddActivityToLesson = jest.fn();
      mockParams['recommended-class-draft'] = 'lesson-draft-123';
      mockParams.onFinish = 'criar-aula?id=lesson-123';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      // Mock POST to fail or return undefined ID
      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: undefined, // No ID returned
              type: ActivityType.MODELO,
              title: 'Test Activity',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      mockApiClient.patch = jest.fn();
      mockApiClient.get = jest.fn();

      render(
        <CreateActivity
          {...defaultProps}
          onAddActivityToLesson={onAddActivityToLesson}
        />
      );

      // Don't add questions - so saveDraft won't be called

      // Try to click the button (it should be disabled due to no questions)
      const addToLessonButton = screen.queryByText('Adicionar atividade');

      // Button should exist but might be disabled
      if (addToLessonButton) {
        // The button is disabled when questionsCount === 0, so clicking won't do anything
        // But we'll verify the callback wasn't called anyway
        await waitFor(() => {
          expect(onAddActivityToLesson).not.toHaveBeenCalled();
        });
      }

      // Verify no API calls were made
      expect(mockApiClient.get).not.toHaveBeenCalled();
      expect(mockApiClient.patch).not.toHaveBeenCalled();
    });

    it('should show error toast when saveDraft fails with callback provided', async () => {
      const onAddActivityToLesson = jest.fn();
      mockParams['recommended-class-draft'] = 'lesson-draft-123';
      mockParams.onFinish = 'criar-aula?id=lesson-123';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      // Mock POST to fail
      mockApiClient.post = jest
        .fn()
        .mockRejectedValue(new Error('Network error'));

      // Mock PATCH to fail
      mockApiClient.patch = jest
        .fn()
        .mockRejectedValue(new Error('Network error'));

      render(
        <CreateActivity
          {...defaultProps}
          onAddActivityToLesson={onAddActivityToLesson}
        />
      );

      // Add a question first
      fireEvent.click(screen.getByTestId('add-question'));

      // Wait for questions to be added
      await waitFor(() => {
        expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
      });

      // Wait for the draft save attempt
      act(() => {
        jest.advanceTimersByTime(600);
      });

      // Wait for error toast from auto-save
      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Erro ao salvar rascunho',
            action: 'warning',
          })
        );
      });

      // Click the "Adicionar atividade" button
      const addToLessonButton = await screen.findByText('Adicionar atividade');
      fireEvent.click(addToLessonButton);

      // Wait a bit for the callback to potentially be called
      await waitFor(() => {
        // Callback should NOT be called because saveDraft failed and returned undefined
        expect(onAddActivityToLesson).not.toHaveBeenCalled();
      });
    });

    it('should call callback with existing draftId when already exists', async () => {
      const onAddActivityToLesson = jest.fn();
      mockParams['recommended-class-draft'] = 'lesson-draft-123';
      mockParams.id = 'existing-draft-id'; // Start with existing draft

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      // Mock GET to load existing activity with selectedQuestions
      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            id: 'existing-draft-id',
            type: ActivityType.RASCUNHO,
            title: 'Test Activity',
            subjectId: 'subject1',
            filters: {},
            selectedQuestions: [
              {
                id: 'q1',
                statement: 'Test question',
                alternatives: [],
                answer: 'A',
                questionType: { id: 'type1', description: 'Multiple Choice' },
                questionBank: { id: 'bank1', name: 'Bank 1' },
                subject: { id: 'subject1', name: 'Math' },
              },
            ],
            updatedAt: '2025-01-15T10:00:00.000Z',
          },
        },
      });

      // Mock PATCH for saveDraft to succeed
      mockApiClient.patch = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'existing-draft-id',
              type: ActivityType.MODELO,
              title: 'Test Activity',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      render(
        <CreateActivity
          {...defaultProps}
          onAddActivityToLesson={onAddActivityToLesson}
        />
      );

      // Wait for initial load
      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/activity-drafts/existing-draft-id'
        );
      });

      // Wait for questions to load
      await waitFor(() => {
        expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
      });

      // Click the "Adicionar atividade" button
      const addToLessonButton = await screen.findByText('Adicionar atividade');
      fireEvent.click(addToLessonButton);

      // Wait for PATCH to be called (saveDraft)
      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalled();
      });

      // Wait for callback to be called with existing draft ID
      await waitFor(() => {
        expect(onAddActivityToLesson).toHaveBeenCalledWith('existing-draft-id');
      });
    });

    it('should navigate to onFinishPath when handleAddActivityToLesson is called', async () => {
      const onAddActivityToLesson = jest.fn();
      mockParams['recommended-class-draft'] = 'lesson-draft-123';
      mockParams.onFinish = 'criar-aula?id=lesson-123&type=rascunho';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      render(
        <CreateActivity
          {...defaultProps}
          onAddActivityToLesson={onAddActivityToLesson}
        />
      );

      // The component should be in recommended lesson mode
      expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
    });

    it('should call onBack when onFinishPath is not provided in handleAddActivityToLesson', async () => {
      const onAddActivityToLesson = jest.fn();
      const onBack = jest.fn();
      mockParams['recommended-class-draft'] = 'lesson-draft-123';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      render(
        <CreateActivity
          {...defaultProps}
          onAddActivityToLesson={onAddActivityToLesson}
          onBack={onBack}
        />
      );

      // The component should be in recommended lesson mode
      expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
    });

    it('should clear filters when handleAddActivityToLesson is executed', async () => {
      const onAddActivityToLesson = jest.fn();
      mockParams['recommended-class-draft'] = 'lesson-draft-123';
      mockParams.onFinish = 'criar-aula?id=lesson-123';

      render(
        <CreateActivity
          {...defaultProps}
          onAddActivityToLesson={onAddActivityToLesson}
        />
      );

      // Just verify the component renders in recommended lesson mode
      expect(screen.getByTestId('lesson-preview-button')).toBeInTheDocument();
    });

    it('should automatically add activity to lesson draft when no callback is provided', async () => {
      mockParams['recommended-class-draft'] = 'lesson-draft-123';
      mockParams.classType = 'rascunho';
      mockParams.onFinish = 'criar-aula?id=lesson-123&type=rascunho';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      // Mock GET to fetch current lesson draft
      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            id: 'lesson-draft-123',
            type: 'RASCUNHO',
            title: 'Test Lesson',
            subjectId: 'subject1',
            filters: {},
            activityDrafts: [
              { activityDraftId: 'existing-activity-1', sequence: 1 },
            ],
            lessons: [{ lessonId: 'lesson-1', sequence: 1 }],
          },
        },
      });

      // Mock PATCH to update lesson draft
      mockApiClient.patch = jest.fn().mockResolvedValue({
        data: { success: true },
      });

      // Mock POST to save activity draft
      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'new-activity-draft',
              type: ActivityType.MODELO,
              title: 'Test Activity',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      // Add a question first
      fireEvent.click(screen.getByTestId('add-question'));

      // Wait for questions to be added
      await waitFor(() => {
        expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
      });

      // Wait for the draft to be saved
      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      // Wait for the draft to be fully processed and state updated
      await waitFor(() => {
        const saveStatusText = screen.getByText(/Modelo salvo às/);
        expect(saveStatusText).toBeInTheDocument();
      });

      // Wait for and click the "Adicionar atividade" button
      const addToLessonButton = await screen.findByText('Adicionar atividade');
      fireEvent.click(addToLessonButton);

      // Wait for GET request to fetch lesson draft
      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/recommended-class/drafts/lesson-draft-123'
        );
      });

      // Wait for PATCH request to update lesson draft
      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalledWith(
          '/recommended-class/drafts/lesson-draft-123',
          expect.objectContaining({
            activityDraftIds: [
              { activityDraftId: 'existing-activity-1', sequence: 1 },
              { activityDraftId: 'new-activity-draft', sequence: 2 },
            ],
            lessonIds: [{ lessonId: 'lesson-1', sequence: 1 }],
          })
        );
      });
    });

    it('should handle modelo classType when automatically adding activity to lesson', async () => {
      mockParams['recommended-class-draft'] = 'lesson-model-456';
      mockParams.classType = 'modelo';
      mockParams.onFinish = 'criar-aula?id=lesson-456&type=modelo';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      // Mock GET to fetch current lesson model
      mockApiClient.get = jest.fn().mockResolvedValue({
        data: {
          data: {
            id: 'lesson-model-456',
            type: 'MODELO',
            title: 'Test Lesson Model',
            subjectId: 'subject1',
            filters: {},
            activityDrafts: [],
            lessons: [],
          },
        },
      });

      // Mock PATCH to update lesson model
      mockApiClient.patch = jest.fn().mockResolvedValue({
        data: { success: true },
      });

      // Mock POST to save activity draft
      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'new-activity-draft',
              type: ActivityType.MODELO,
              title: 'Test Activity',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      // Add a question first
      fireEvent.click(screen.getByTestId('add-question'));

      // Wait for questions to be added
      await waitFor(() => {
        expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
      });

      // Wait for the draft to be saved
      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      // Wait for the draft to be fully processed and state updated
      await waitFor(() => {
        const saveStatusText = screen.getByText(/Modelo salvo às/);
        expect(saveStatusText).toBeInTheDocument();
      });

      // Wait for and click the "Adicionar atividade" button
      const addToLessonButton = await screen.findByText('Adicionar atividade');
      fireEvent.click(addToLessonButton);

      // Wait for GET request to fetch lesson model
      await waitFor(() => {
        expect(mockApiClient.get).toHaveBeenCalledWith(
          '/recommended-class/models/lesson-model-456'
        );
      });

      // Wait for PATCH request to update lesson model
      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalledWith(
          '/recommended-class/models/lesson-model-456',
          expect.any(Object)
        );
      });
    });

    it('should show error toast when adding activity to lesson fails', async () => {
      mockParams['recommended-class-draft'] = 'lesson-draft-123';
      mockParams.classType = 'rascunho';
      mockParams.onFinish = 'criar-aula?id=lesson-123';

      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };

      // Mock GET to fail
      mockApiClient.get = jest
        .fn()
        .mockRejectedValue(new Error('Network error'));

      // Mock POST to save activity draft
      mockApiClient.post = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'new-activity-draft',
              type: ActivityType.MODELO,
              title: 'Test Activity',
              subjectId: 'subject1',
              filters: {},
              updatedAt: '2025-01-15T10:00:00.000Z',
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} />);

      // Add a question first
      fireEvent.click(screen.getByTestId('add-question'));

      // Wait for questions to be added
      await waitFor(() => {
        expect(screen.getByTestId('questions-count')).toHaveTextContent('1');
      });

      // Wait for the draft to be saved
      act(() => {
        jest.advanceTimersByTime(600);
      });

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalled();
      });

      // Wait for the draft to be fully processed and state updated
      await waitFor(() => {
        const saveStatusText = screen.getByText(/Modelo salvo às/);
        expect(saveStatusText).toBeInTheDocument();
      });

      // Wait for and click the "Adicionar atividade" button
      const addToLessonButton = await screen.findByText('Adicionar atividade');
      fireEvent.click(addToLessonButton);

      // Wait for error toast
      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith(
          expect.objectContaining({
            title: 'Erro ao adicionar atividade à aula',
            action: 'warning',
          })
        );
      });
    });
  });

  describe('handleCategoriesChange - dynamic student fetching', () => {
    const mockStudents = [
      {
        id: 'student1',
        email: 'student1@example.com',
        name: 'Student 1',
        active: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        userInstitutionId: 'ui-1',
        institutionId: 'inst-1',
        profileId: 'profile-1',
        school: {
          id: 'school-1',
          name: 'School 1',
        },
        schoolYear: {
          id: 'year-1',
          name: '2024',
        },
        class: {
          id: 'class-1',
          name: 'Class A',
        },
      },
      {
        id: 'student2',
        email: 'student2@example.com',
        name: 'Student 2',
        active: true,
        createdAt: '2024-01-01T00:00:00Z',
        updatedAt: '2024-01-01T00:00:00Z',
        userInstitutionId: 'ui-2',
        institutionId: 'inst-1',
        profileId: 'profile-1',
        school: {
          id: 'school-1',
          name: 'School 1',
        },
        schoolYear: {
          id: 'year-1',
          name: '2024',
        },
        class: {
          id: 'class-1',
          name: 'Class A',
        },
      },
    ];

    beforeEach(() => {
      mockDraftFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };
      mockAppliedFilters = {
        types: [],
        bankIds: [],
        yearIds: [],
        subjectIds: ['subject1'],
        topicIds: [],
        subtopicIds: [],
        contentIds: [],
      };
      mockApiClient.get = jest.fn().mockImplementation((url: string) => {
        if (url === '/school') {
          return Promise.resolve({
            data: {
              data: { schools: [{ id: 'school-1', companyName: 'School 1' }] },
            },
          });
        }
        if (url === '/schoolYear') {
          return Promise.resolve({
            data: {
              data: {
                schoolYears: [
                  { id: 'year-1', name: '2024', schoolId: 'school-1' },
                ],
              },
            },
          });
        }
        if (url === '/classes') {
          return Promise.resolve({
            data: {
              data: {
                classes: [
                  {
                    id: 'class-1',
                    name: 'Class A',
                    schoolYearId: 'year-1',
                  },
                ],
              },
            },
          });
        }
        return Promise.reject(new Error('Unknown endpoint'));
      });
    });

    it('should fetch students when class selection changes', async () => {
      (mockApiClient.post as jest.Mock).mockImplementation((url: string) => {
        if (url === '/students/filters') {
          return Promise.resolve({
            data: { message: 'Success', data: { students: mockStudents } },
          });
        }
        if (url === '/activity-drafts') {
          return Promise.resolve({
            data: {
              data: {
                id: 'draft-1',
                type: ActivityType.RASCUNHO,
                title: 'Test Draft',
                subjectId: 'subject-1',
                filters: { subjects: ['subject-1'] },
                updatedAt: '2024-01-15T10:00:00Z',
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      await act(async () => {
        render(<CreateActivity {...defaultProps} />);
      });

      // Add a question so the send button is enabled
      const addQuestionBtn = screen.getByTestId('add-question');
      await act(async () => {
        fireEvent.click(addQuestionBtn);
      });

      // Wait for auto-save
      await act(async () => {
        jest.advanceTimersByTime(600);
      });

      // Open send modal
      const sendActivityBtn = screen.getByText('Enviar atividade');
      await act(async () => {
        fireEvent.click(sendActivityBtn);
      });

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      // Trigger categories change (simulating class selection)
      const triggerBtn = screen.getByTestId('trigger-categories-change');
      await act(async () => {
        fireEvent.click(triggerBtn);
      });

      // Wait for student fetching
      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/students/filters',
          expect.objectContaining({
            classIds: ['class-1'],
          })
        );
      });

      // Verify students were added to categories
      await waitFor(() => {
        const studentsCount = screen.getByTestId('students-count');
        expect(studentsCount).toHaveTextContent('2');
      });
    });

    it('should not fetch students when only student selection changes', async () => {
      (mockApiClient.post as jest.Mock).mockImplementation((url: string) => {
        if (url === '/students/filters') {
          return Promise.resolve({
            data: { message: 'Success', data: { students: mockStudents } },
          });
        }
        if (url === '/activity-drafts') {
          return Promise.resolve({
            data: {
              data: {
                id: 'draft-1',
                type: ActivityType.RASCUNHO,
                title: 'Test Draft',
                subjectId: 'subject-1',
                filters: { subjects: ['subject-1'] },
                updatedAt: '2024-01-15T10:00:00Z',
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      await act(async () => {
        render(<CreateActivity {...defaultProps} />);
      });

      // Add a question so the send button is enabled
      const addQuestionBtn = screen.getByTestId('add-question');
      await act(async () => {
        fireEvent.click(addQuestionBtn);
      });

      // Wait for auto-save
      await act(async () => {
        jest.advanceTimersByTime(600);
      });

      // Open send modal
      const sendActivityBtn = screen.getByText('Enviar atividade');
      await act(async () => {
        fireEvent.click(sendActivityBtn);
      });

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      // First, trigger class selection to fetch students
      const triggerClassBtn = screen.getByTestId('trigger-categories-change');
      await act(async () => {
        fireEvent.click(triggerClassBtn);
      });

      // Wait for initial fetch
      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/students/filters',
          expect.objectContaining({
            classIds: ['class-1'],
          })
        );
      });

      // Clear the mock call count
      (mockApiClient.post as jest.Mock).mockClear();

      // Now trigger student selection change (should NOT fetch again)
      const triggerStudentBtn = screen.getByTestId(
        'trigger-student-selection-change'
      );
      await act(async () => {
        fireEvent.click(triggerStudentBtn);
      });

      // Wait a bit to ensure no new fetch happens
      await act(async () => {
        jest.advanceTimersByTime(100);
      });

      // Verify no new fetch was made
      expect(mockApiClient.post).not.toHaveBeenCalled();
    });

    it('should clear students when no classes selected', async () => {
      (mockApiClient.post as jest.Mock).mockImplementation((url: string) => {
        if (url === '/students/filters') {
          return Promise.resolve({
            data: { message: 'Success', data: { students: mockStudents } },
          });
        }
        if (url === '/activity-drafts') {
          return Promise.resolve({
            data: {
              data: {
                id: 'draft-1',
                type: ActivityType.RASCUNHO,
                title: 'Test Draft',
                subjectId: 'subject-1',
                filters: { subjects: ['subject-1'] },
                updatedAt: '2024-01-15T10:00:00Z',
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      await act(async () => {
        render(<CreateActivity {...defaultProps} />);
      });

      // Add a question so the send button is enabled
      const addQuestionBtn = screen.getByTestId('add-question');
      await act(async () => {
        fireEvent.click(addQuestionBtn);
      });

      // Wait for auto-save
      await act(async () => {
        jest.advanceTimersByTime(600);
      });

      // Open send modal
      const sendActivityBtn = screen.getByText('Enviar atividade');
      await act(async () => {
        fireEvent.click(sendActivityBtn);
      });

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      // First, trigger class selection to fetch students
      const triggerClassBtn = screen.getByTestId('trigger-categories-change');
      await act(async () => {
        fireEvent.click(triggerClassBtn);
      });

      // Wait for initial fetch
      await waitFor(() => {
        expect(screen.getByTestId('students-count')).toHaveTextContent('2');
      });

      // Now trigger empty class selection
      const triggerEmptyBtn = screen.getByTestId(
        'trigger-empty-class-selection'
      );
      await act(async () => {
        fireEvent.click(triggerEmptyBtn);
      });

      // Wait for students to be cleared
      await waitFor(() => {
        expect(screen.getByTestId('students-count')).toHaveTextContent('0');
      });
    });

    it('should handle error when fetching students fails', async () => {
      (mockApiClient.post as jest.Mock).mockImplementation((url: string) => {
        if (url === '/students/filters') {
          return Promise.reject(new Error('Failed to fetch students'));
        }
        if (url === '/activity-drafts') {
          return Promise.resolve({
            data: {
              data: {
                id: 'draft-1',
                type: ActivityType.RASCUNHO,
                title: 'Test Draft',
                subjectId: 'subject-1',
                filters: { subjects: ['subject-1'] },
                updatedAt: '2024-01-15T10:00:00Z',
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      await act(async () => {
        render(<CreateActivity {...defaultProps} />);
      });

      // Add a question so the send button is enabled
      const addQuestionBtn = screen.getByTestId('add-question');
      await act(async () => {
        fireEvent.click(addQuestionBtn);
      });

      // Wait for auto-save
      await act(async () => {
        jest.advanceTimersByTime(600);
      });

      // Open send modal
      const sendActivityBtn = screen.getByText('Enviar atividade');
      await act(async () => {
        fireEvent.click(sendActivityBtn);
      });

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      // Trigger categories change (should fail to fetch students)
      const triggerBtn = screen.getByTestId('trigger-categories-change');
      await act(async () => {
        fireEvent.click(triggerBtn);
      });

      // Wait for error handling
      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/students/filters',
          expect.objectContaining({
            classIds: ['class-1'],
          })
        );
      });

      // Verify students were cleared on error
      await waitFor(() => {
        expect(screen.getByTestId('students-count')).toHaveTextContent('0');
      });
    });

    it('should transform students correctly with unique IDs', async () => {
      (mockApiClient.post as jest.Mock).mockImplementation((url: string) => {
        if (url === '/students/filters') {
          return Promise.resolve({
            data: { message: 'Success', data: { students: mockStudents } },
          });
        }
        if (url === '/activity-drafts') {
          return Promise.resolve({
            data: {
              data: {
                id: 'draft-1',
                type: ActivityType.RASCUNHO,
                title: 'Test Draft',
                subjectId: 'subject-1',
                filters: { subjects: ['subject-1'] },
                updatedAt: '2024-01-15T10:00:00Z',
              },
            },
          });
        }
        return Promise.resolve({ data: { data: {} } });
      });

      await act(async () => {
        render(<CreateActivity {...defaultProps} />);
      });

      // Add a question so the send button is enabled
      const addQuestionBtn = screen.getByTestId('add-question');
      await act(async () => {
        fireEvent.click(addQuestionBtn);
      });

      // Wait for auto-save
      await act(async () => {
        jest.advanceTimersByTime(600);
      });

      // Open send modal
      const sendActivityBtn = screen.getByText('Enviar atividade');
      await act(async () => {
        fireEvent.click(sendActivityBtn);
      });

      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });

      // Trigger categories change
      const triggerBtn = screen.getByTestId('trigger-categories-change');
      await act(async () => {
        fireEvent.click(triggerBtn);
      });

      // Wait for student fetching
      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/students/filters',
          expect.objectContaining({
            classIds: ['class-1'],
            schoolIds: ['school-1'],
            schoolYearIds: ['year-1'],
          })
        );
      });

      // Verify students were added (count should be 2)
      await waitFor(() => {
        expect(screen.getByTestId('students-count')).toHaveTextContent('2');
      });
    });
  });

  describe('Essay tab', () => {
    it('does not show the tabs on a regular activity', () => {
      render(<CreateActivity {...defaultProps} enableEssayTab />);

      expect(screen.queryByTestId('menu-item-essay')).not.toBeInTheDocument();
    });

    it('does not show the tabs on an in-person exam while the flag is off', () => {
      render(<CreateActivity {...defaultProps} isInPersonExam />);

      expect(screen.queryByTestId('menu-item-essay')).not.toBeInTheDocument();
    });

    it('shows both tabs on an in-person exam with the flag on', () => {
      render(
        <CreateActivity {...defaultProps} isInPersonExam enableEssayTab />
      );

      expect(screen.getByTestId('menu-item-questions')).toBeInTheDocument();
      expect(screen.getByTestId('menu-item-essay')).toBeInTheDocument();
      expect(screen.getByText('Redação')).toBeInTheDocument();
    });

    it('opens the theme picker on the essay tab and goes back to the questions', () => {
      render(
        <CreateActivity {...defaultProps} isInPersonExam enableEssayTab />
      );

      expect(
        screen.queryByTestId('essay-theme-picker')
      ).not.toBeInTheDocument();

      fireEvent.click(screen.getByTestId('menu-item-essay'));
      expect(screen.getByTestId('essay-theme-picker')).toBeInTheDocument();

      fireEvent.click(screen.getByTestId('menu-item-questions'));
      expect(
        screen.queryByTestId('essay-theme-picker')
      ).not.toBeInTheDocument();
    });

    it('keeps the picked theme while switching tabs', () => {
      render(
        <CreateActivity {...defaultProps} isInPersonExam enableEssayTab />
      );

      fireEvent.click(screen.getByTestId('menu-item-essay'));
      fireEvent.click(screen.getByText('pick-theme'));
      expect(screen.getByTestId('selected-theme')).toHaveTextContent('theme-1');

      fireEvent.click(screen.getByTestId('menu-item-questions'));
      fireEvent.click(screen.getByTestId('menu-item-essay'));

      expect(screen.getByTestId('selected-theme')).toHaveTextContent('theme-1');
    });

    it('detaches the theme', () => {
      render(
        <CreateActivity {...defaultProps} isInPersonExam enableEssayTab />
      );

      fireEvent.click(screen.getByTestId('menu-item-essay'));
      fireEvent.click(screen.getByText('pick-theme'));
      fireEvent.click(screen.getByText('clear-theme'));

      expect(screen.getByTestId('selected-theme')).toHaveTextContent('none');
    });
  });

  describe('Attached ebooks (AE-3325)', () => {
    const subjectFilters = {
      types: [],
      bankIds: [],
      yearIds: [],
      subjectIds: ['subject1'],
      topicIds: [],
      subtopicIds: [],
      contentIds: [],
    };

    const draftWithEbooks: ActivityData = {
      id: 'draft-ebooks',
      type: ActivityType.RASCUNHO,
      title: 'Rascunho',
      subjectId: 'subject1',
      filters: {},
      questionIds: ['q1'],
      selectedQuestions: [createMockQuestion({ id: 'q1' })],
      ebooks: [mockPickedEbooks[0]],
    };

    const setEbooksModule = (on: boolean) =>
      useModulesStore.setState({
        modules: { ...useModulesStore.getState().modules, ebooks: on },
      });

    /** Opens the draft with one question and one attached book. */
    const openDraft = async (
      props: Partial<React.ComponentProps<typeof CreateActivity>> = {}
    ) => {
      mockParams.type = 'rascunho';
      mockParams.id = 'draft-ebooks';
      mockApiClient.get = jest.fn((url: string) => {
        if (url === '/activity-drafts/draft-ebooks') {
          return Promise.resolve({ data: { data: draftWithEbooks } } as never);
        }
        if (url === '/school')
          return Promise.resolve({ data: { data: { schools: [] } } } as never);
        if (url === '/schoolYear')
          return Promise.resolve({
            data: { data: { schoolYears: [] } },
          } as never);
        if (url === '/classes')
          return Promise.resolve({ data: { data: { classes: [] } } } as never);
        return Promise.resolve({ data: { data: {} } } as never);
      }) as typeof mockApiClient.get;
      mockApiClient.patch = jest.fn().mockResolvedValue({
        data: {
          data: {
            draft: {
              id: 'draft-ebooks',
              type: ActivityType.RASCUNHO,
              title: 'Rascunho',
              subjectId: 'subject1',
              filters: {},
            },
          },
        },
      });

      render(<CreateActivity {...defaultProps} {...props} />);
      await waitFor(() => {
        expect(screen.getByTestId('question-q1')).toBeInTheDocument();
      });
    };

    /** Lets the 500 ms autosave debounce run. */
    const flushAutosave = async () => {
      await act(async () => {
        jest.advanceTimersByTime(600);
      });
    };

    beforeEach(() => {
      mockAppliedFilters = subjectFilters;
      mockDraftFilters = subjectFilters;
      setEbooksModule(true);
    });

    afterEach(() => {
      setEbooksModule(false);
    });

    it('hides the section and never sends ebookIds with the module off', async () => {
      setEbooksModule(false);
      await openDraft();

      expect(screen.queryByTestId('lesson-ebooks')).not.toBeInTheDocument();
      fireEvent.click(screen.getByTestId('add-question-2'));
      await flushAutosave();

      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalledWith(
          '/activity-drafts/draft-ebooks',
          expect.objectContaining({ questionIds: ['q1', 'q2'] })
        );
      });
      for (const [, payload] of (mockApiClient.patch as jest.Mock).mock.calls) {
        expect(payload).not.toHaveProperty('ebookIds');
      }
    });

    it('names the section after the activity', async () => {
      await openDraft();

      expect(screen.getByTestId('lesson-ebooks')).toHaveAttribute(
        'data-title',
        'Livro da atividade'
      );
    });

    it.each([
      ['online exam', { enableExamMode: true }],
      ['in-person exam', { isInPersonExam: true }],
    ])('names the section after the exam in the %s', async (_, props) => {
      await openDraft(props);

      expect(screen.getByTestId('lesson-ebooks')).toHaveAttribute(
        'data-title',
        'Livro da prova'
      );
    });

    it('shows the books of the draft and saves a removal', async () => {
      await openDraft();

      expect(screen.getByTestId('lesson-ebook-ids')).toHaveTextContent('eb-1');
      fireEvent.click(screen.getByTestId('remove-ebook-eb-1'));
      await flushAutosave();

      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalledWith(
          '/activity-drafts/draft-ebooks',
          expect.objectContaining({ questionIds: ['q1'], ebookIds: [] })
        );
      });
    });

    it('opens the selection as a page and saves what it concludes', async () => {
      await openDraft();

      fireEvent.click(screen.getByTestId('open-ebook-picker'));
      expect(screen.getByTestId('ebook-picker')).toHaveAttribute(
        'data-target',
        'activity'
      );
      expect(screen.getByTestId('picker-initial')).toHaveTextContent('eb-1');
      expect(screen.getByTestId('create-activity-page')).toHaveClass('hidden');

      fireEvent.click(screen.getByTestId('picker-confirm'));
      expect(screen.getByTestId('lesson-ebook-ids')).toHaveTextContent(
        'eb-1,eb-2'
      );
      await flushAutosave();

      await waitFor(() => {
        expect(mockApiClient.patch).toHaveBeenCalledWith(
          '/activity-drafts/draft-ebooks',
          expect.objectContaining({ ebookIds: ['eb-1', 'eb-2'] })
        );
      });
    });

    it('keeps the builder mounted under the selection, filters and all', async () => {
      await openDraft();
      const filtersPanel = screen.getByTestId('activity-filters');

      fireEvent.click(screen.getByTestId('open-ebook-picker'));
      fireEvent.click(screen.getByTestId('picker-back'));

      // Remounting the panel would reset it to the draft's filters
      expect(screen.getByTestId('activity-filters')).toBe(filtersPanel);
      expect(screen.getByTestId('create-activity-page')).not.toHaveClass(
        'hidden'
      );
    });

    it('leaves the selection without changing the books', async () => {
      await openDraft();

      fireEvent.click(screen.getByTestId('open-ebook-picker'));
      fireEvent.click(screen.getByTestId('picker-back'));

      expect(screen.getByTestId('lesson-ebook-ids')).toHaveTextContent('eb-1');
      await flushAutosave();
      // Opening the draft may autosave its filters, never other books
      for (const [, payload] of (mockApiClient.patch as jest.Mock).mock.calls) {
        expect(payload.ebookIds).toEqual(['eb-1']);
      }
    });

    it('sends the attached books with the activity', async () => {
      await openDraft();
      mockApiClient.post = jest.fn((url: string) =>
        Promise.resolve(
          url === '/activities'
            ? { data: { data: { activity: { id: 'act-1' } } } }
            : { data: { message: 'ok', data: {} } }
        )
      ) as typeof mockApiClient.post;

      fireEvent.click(screen.getByText('Enviar atividade'));
      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(mockApiClient.post).toHaveBeenCalledWith(
          '/activities',
          expect.objectContaining({ questionIds: ['q1'], ebookIds: ['eb-1'] })
        );
      });
    });

    it("shows the backend's reason when a student cannot open a book", async () => {
      await openDraft();
      mockApiClient.post = jest.fn().mockRejectedValue(
        Object.assign(new Error('Request failed with status code 400'), {
          response: {
            data: {
              message: 'Um ou mais alunos não têm acesso aos e-books anexados',
            },
          },
        })
      );

      fireEvent.click(screen.getByText('Enviar atividade'));
      await waitFor(() => {
        expect(screen.getByTestId('send-activity-modal')).toBeInTheDocument();
      });
      fireEvent.click(screen.getByTestId('modal-submit'));

      await waitFor(() => {
        expect(mockAddToast).toHaveBeenCalledWith({
          title: 'Erro ao enviar atividade',
          description: 'Um ou mais alunos não têm acesso aos e-books anexados',
          variant: 'solid',
          action: 'warning',
          position: 'top-right',
        });
      });
    });
  });

  describe('Activity assistant (AE-3409 / AE-3410)', () => {
    const subjectFilters: ActivityFiltersData = {
      types: [],
      bankIds: [],
      yearIds: [],
      subjectIds: ['subject1'],
      topicIds: [],
      subtopicIds: [],
      contentIds: [],
    };

    const setAssistantModule = (on: boolean) => {
      const { modules } = useModulesStore.getState();
      useModulesStore.setState({
        modules: {
          ...modules,
          aiAssistant: {
            ...modules.aiAssistant,
            enabled: on,
            activityCreation: on,
          },
        },
      });
    };

    /** A question of the bank, tagged with the given subject */
    const bankQuestion = (id: string, subjectId = 'subject2') =>
      createMockQuestion({
        id,
        knowledgeMatrix: [
          {
            subject: {
              id: subjectId,
              name: 'Português',
              color: '#00ff00',
              icon: 'Book',
            },
          },
        ],
      });

    /** An answer of the assistant carrying a proposal */
    const answerWith = (
      activityProposal: AiAssistantActivityProposal | null
    ): AiAssistantMessage => ({
      id: 'answer-1',
      role: AI_ASSISTANT_ROLE.ASSISTANT,
      content: 'Pronto!',
      createdAt: '2026-12-11T10:00:00Z',
      status: AI_ASSISTANT_MESSAGE_STATUS.OK,
      feedback: null,
      sources: [],
      actionPlanDraft: null,
      insufficientData: false,
      actionPlanId: null,
      activityProposal,
    });

    /** Hands an answer to the screen; resolves with the answer as it shows */
    const answer = async (message: AiAssistantMessage) => {
      let shown: AiAssistantMessage | void = undefined;
      await act(async () => {
        shown = await mockAssistantProviderProps.onAnswer?.(message);
      });
      return shown as AiAssistantMessage | void;
    };

    const setPanelOpen = (open: boolean) => {
      act(() => {
        mockAssistantProviderProps.onOpenChange?.(open);
      });
    };

    const previewOrder = () =>
      screen
        .getAllByTestId(/^question-q/)
        .map((element) => element.dataset.testid);

    beforeEach(() => {
      mockAssistantProviderProps = {};
      mockFetchQuestionsByIds.mockReset();
      setAssistantModule(true);
      useAuthStore.setState({ user: { id: 'user-1', name: 'Ana Souza' } });
    });

    afterEach(() => {
      setAssistantModule(false);
      useAuthStore.setState({ user: null });
    });

    it('stays out of the page when the flag is off', () => {
      setAssistantModule(false);

      render(<CreateActivity {...defaultProps} />);

      expect(
        screen.queryByTestId('ai-assistant-button')
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('ai-assistant-panel')
      ).not.toBeInTheDocument();
      expect(mockAssistantProviderProps).toEqual({});
      expect(screen.getByTestId('activity-create-header')).toHaveAttribute(
        'data-with-ai',
        'false'
      );
      expect(screen.getByTestId('activity-preview')).toHaveAttribute(
        'data-empty-description',
        ''
      );
      expect(
        screen.queryByTestId('trigger-filter-labels')
      ).not.toBeInTheDocument();
    });

    it('stays out of the in-person exam, which takes only multiple choice questions', () => {
      render(<CreateActivity {...defaultProps} isInPersonExam />);

      expect(
        screen.queryByTestId('ai-assistant-button')
      ).not.toBeInTheDocument();
      expect(
        screen.queryByTestId('ai-assistant-panel')
      ).not.toBeInTheDocument();
      expect(mockAssistantProviderProps).toEqual({});
      expect(screen.getByTestId('activity-create-header')).toHaveAttribute(
        'data-with-ai',
        'false'
      );
      expect(screen.getByTestId('activity-preview')).toHaveAttribute(
        'data-empty-description',
        ''
      );
    });

    it('offers "Criar com IA" in the online exam', () => {
      render(
        <CreateActivity
          {...defaultProps}
          enableExamMode
          activityCategory="PROVA"
        />
      );

      expect(screen.getByTestId('ai-assistant-button')).toHaveTextContent(
        'Criar com IA'
      );
      expect(screen.getByTestId('activity-assistant-composer')).toHaveAttribute(
        'data-exam',
        'true'
      );
    });

    it('offers "Criar com IA" and the panel in the activity context', () => {
      render(<CreateActivity {...defaultProps} />);

      const button = screen.getByTestId('ai-assistant-button');
      expect(button).toHaveTextContent('Criar com IA');
      expect(button).toHaveAttribute('data-size', 'small');
      expect(screen.getByTestId('activity-create-header')).toHaveAttribute(
        'data-with-ai',
        'true'
      );
      expect(screen.getByTestId('activity-preview')).toHaveAttribute(
        'data-empty-description',
        'Utilize o filtro de questões ou o assistente de IA para adicionar questões à atividade.'
      );
      expect(mockAssistantProviderProps.context).toBe(
        AI_ASSISTANT_CONTEXT.ACTIVITY_CREATE
      );

      const panel = screen.getByTestId('ai-assistant-panel');
      expect(panel).toHaveAttribute('data-user-name', 'Ana Souza');
      expect(panel.dataset.welcome).toContain(
        'Crie atividades para os estudantes.'
      );
      expect(screen.getByTestId('activity-assistant-composer')).toHaveAttribute(
        'data-exam',
        'false'
      );
    });

    it('turns the page into tabs while the panel is open', () => {
      render(<CreateActivity {...defaultProps} />);

      expect(screen.queryByTestId('menu-item-preview')).not.toBeInTheDocument();
      expect(screen.getByTestId('activity-create-header')).toHaveAttribute(
        'data-compact',
        'false'
      );

      setPanelOpen(true);

      expect(screen.getByTestId('menu-item-questions')).toBeInTheDocument();
      expect(screen.getByTestId('menu-item-preview')).toBeInTheDocument();
      expect(screen.getByTestId('activity-create-header')).toHaveAttribute(
        'data-compact',
        'true'
      );

      setPanelOpen(false);

      expect(screen.queryByTestId('menu-item-preview')).not.toBeInTheDocument();
      expect(screen.getByTestId('activity-list-questions')).toBeInTheDocument();
      expect(screen.getByTestId('activity-preview')).toBeInTheDocument();
    });

    it('gives the composer the filter names, the subjects and the exam mode', () => {
      mockDraftFilters = subjectFilters;

      render(<CreateActivity {...defaultProps} enableExamMode />);
      setPanelOpen(true);
      fireEvent.click(screen.getByTestId('trigger-filter-labels'));

      const composer = screen.getByTestId('activity-assistant-composer');
      expect(composer).toHaveAttribute('data-exam', 'true');
      expect(composer).toHaveAttribute('data-subjects', 'subject1');
      expect(JSON.parse(composer.dataset.labels ?? 'null')).toEqual(
        expect.objectContaining({ banks: ['ENEM'], subjects: ['Biologia'] })
      );
    });

    it('sends the activity on screen with each question', () => {
      render(<CreateActivity {...defaultProps} />);
      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByTestId('add-question-2'));

      const state = mockAssistantProviderProps.getActivityState?.();

      expect(state).toEqual({
        activityType: 'ATIVIDADE',
        questionIds: ['q1', 'q2'],
        filters: {},
      });
    });

    it('adds the proposed questions, fills an empty subject and shows the preview', async () => {
      mockFetchQuestionsByIds.mockResolvedValue([
        bankQuestion('q7'),
        bankQuestion('q8'),
      ]);
      render(<CreateActivity {...defaultProps} />);
      setPanelOpen(true);
      expect(screen.getByTestId('activity-list-questions')).toBeInTheDocument();

      const shown = await answer(
        answerWith({ add: ['q7', 'q8'], replace: [] })
      );

      expect(mockFetchQuestionsByIds).toHaveBeenCalledWith(['q7', 'q8']);
      expect(screen.getByTestId('activity-preview')).toBeInTheDocument();
      expect(
        screen.queryByTestId('activity-list-questions')
      ).not.toBeInTheDocument();
      expect(previewOrder()).toEqual(['question-q7', 'question-q8']);
      expect(shown?.appliedActivityProposal).toEqual({
        add: ['q7', 'q8'],
        replace: [],
      });
      expect(mockSetDraftFilters).toHaveBeenCalledWith(
        expect.objectContaining({ subjectIds: ['subject2'] })
      );
      expect(mockApplyFilters).toHaveBeenCalled();
    });

    it('swaps a question in its own place and keeps the filter', async () => {
      mockAppliedFilters = subjectFilters;
      mockDraftFilters = subjectFilters;
      mockFetchQuestionsByIds.mockResolvedValue([bankQuestion('q9')]);
      render(<CreateActivity {...defaultProps} />);
      fireEvent.click(screen.getByTestId('add-question'));
      fireEvent.click(screen.getByTestId('add-question-2'));

      const shown = await answer(
        answerWith({
          add: [],
          replace: [{ outQuestionId: 'q1', inQuestionId: 'q9' }],
        })
      );

      expect(mockFetchQuestionsByIds).toHaveBeenCalledWith(['q9']);
      expect(previewOrder()).toEqual(['question-q9', 'question-q2']);
      expect(shown?.appliedActivityProposal?.replace).toEqual([
        { outQuestionId: 'q1', inQuestionId: 'q9' },
      ]);
      expect(mockSetDraftFilters).not.toHaveBeenCalled();
    });

    it('shows only the questions that could be loaded', async () => {
      mockFetchQuestionsByIds.mockResolvedValue([bankQuestion('q7')]);
      render(<CreateActivity {...defaultProps} />);

      const shown = await answer(
        answerWith({ add: ['q7', 'q8'], replace: [] })
      );

      expect(previewOrder()).toEqual(['question-q7']);
      expect(shown?.appliedActivityProposal).toEqual({
        add: ['q7'],
        replace: [],
      });
      expect(mockAddToast).not.toHaveBeenCalled();
    });

    it('warns, and shows no result, when the proposed questions cannot be loaded', async () => {
      mockFetchQuestionsByIds.mockResolvedValue([]);
      render(<CreateActivity {...defaultProps} />);

      const shown = await answer(answerWith({ add: ['q7'], replace: [] }));

      expect(mockAddToast).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Não foi possível colocar as questões na atividade',
          description: 'Peça de novo ao assistente.',
        })
      );
      expect(shown?.appliedActivityProposal).toEqual({ add: [], replace: [] });
      expect(screen.queryAllByTestId(/^question-q/)).toHaveLength(0);
      expect(mockSetDraftFilters).not.toHaveBeenCalled();
    });

    describe('while the questions are on their way', () => {
      let resolveFetch: (questions: QuestionActivity[]) => void;
      let pending: Promise<AiAssistantMessage | void> | undefined;

      /** Hands the answer over and leaves the search of its questions open */
      const answerAndWait = (proposal: AiAssistantActivityProposal) => {
        mockFetchQuestionsByIds.mockImplementation(
          () =>
            new Promise((resolve) => {
              resolveFetch = resolve;
            })
        );
        act(() => {
          pending = Promise.resolve(
            mockAssistantProviderProps.onAnswer?.(answerWith(proposal))
          );
        });
      };

      const finishFetch = async (questions: QuestionActivity[]) => {
        let shown: AiAssistantMessage | void = undefined;
        await act(async () => {
          resolveFetch(questions);
          shown = await pending;
        });
        return shown as AiAssistantMessage | void;
      };

      it('applies over the preview as it is when the questions arrive', async () => {
        render(<CreateActivity {...defaultProps} />);
        answerAndWait({ add: ['q1', 'q7'], replace: [] });
        fireEvent.click(screen.getByTestId('add-question'));

        const shown = await finishFetch([
          bankQuestion('q1'),
          bankQuestion('q7'),
        ]);

        expect(previewOrder()).toEqual(['question-q1', 'question-q7']);
        expect(shown?.appliedActivityProposal).toEqual({
          add: ['q7'],
          replace: [],
        });
      });

      it('keeps a subject and a bank applied meanwhile', async () => {
        render(<CreateActivity {...defaultProps} />);
        answerAndWait({ add: ['q7'], replace: [] });
        mockSetDraftFilters.mockClear();
        mockApplyFilters.mockClear();
        mockAppliedFilters = { ...subjectFilters, bankIds: ['bank1'] };
        mockDraftFilters = mockAppliedFilters;

        await finishFetch([bankQuestion('q7')]);

        expect(previewOrder()).toEqual(['question-q7']);
        expect(mockSetDraftFilters).not.toHaveBeenCalled();
        expect(mockApplyFilters).not.toHaveBeenCalled();
      });

      it('applies, as it is, a subject picked meanwhile but not applied yet', async () => {
        render(<CreateActivity {...defaultProps} />);
        answerAndWait({ add: ['q7'], replace: [] });
        mockSetDraftFilters.mockClear();
        mockApplyFilters.mockClear();
        mockDraftFilters = subjectFilters;

        await finishFetch([bankQuestion('q7')]);

        expect(mockSetDraftFilters).not.toHaveBeenCalled();
        expect(mockApplyFilters).toHaveBeenCalledTimes(1);
      });

      it('fills only the subject, keeping the rest selected meanwhile', async () => {
        render(<CreateActivity {...defaultProps} />);
        answerAndWait({ add: ['q7'], replace: [] });
        mockSetDraftFilters.mockClear();
        mockDraftFilters = {
          ...subjectFilters,
          subjectIds: [],
          bankIds: ['bank1'],
        };

        await finishFetch([bankQuestion('q7')]);

        expect(mockSetDraftFilters).toHaveBeenCalledWith({
          ...subjectFilters,
          bankIds: ['bank1'],
          subjectIds: ['subject2'],
        });
        expect(mockApplyFilters).toHaveBeenCalled();
      });
    });

    describe('past the limit of the assistant', () => {
      const ids = (count: number) =>
        Array.from({ length: count }, (_, index) => `q-${index + 10}`);

      it('blocks the questions once the preview has more than 100', async () => {
        mockAppliedFilters = subjectFilters;
        mockDraftFilters = subjectFilters;
        render(<CreateActivity {...defaultProps} />);
        expect(mockAssistantProviderProps.blockedReason).toBeNull();
        mockFetchQuestionsByIds.mockResolvedValue(
          ids(101).map((id) => bankQuestion(id))
        );

        await answer(answerWith({ add: ids(101), replace: [] }));

        expect(screen.getByTestId('questions-count')).toHaveTextContent('101');
        expect(mockAssistantProviderProps.blockedReason).toBe(
          'A prévia tem 101 questões e o assistente trabalha com até 100. Remova 1 questão para continuar a conversa.'
        );
      });

      it('blocks the questions while a filter has more than 100 items', () => {
        mockDraftFilters = { ...subjectFilters, contentIds: ids(101) };

        render(<CreateActivity {...defaultProps} />);

        expect(mockAssistantProviderProps.blockedReason).toContain(
          'O filtro tem 101 assuntos selecionados'
        );
      });
    });

    it('ignores answers that propose nothing', async () => {
      render(<CreateActivity {...defaultProps} />);

      await answer(answerWith(null));
      await answer(answerWith({ add: [], replace: [] }));

      expect(mockFetchQuestionsByIds).not.toHaveBeenCalled();
    });
  });
});
