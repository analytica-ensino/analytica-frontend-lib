import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
  type ReactNode,
} from 'react';
import {
  Text,
  Chips,
  CheckboxGroup,
  type CategoryConfig,
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '../..';
import { QUESTION_TYPE } from '../Quiz/useQuizStore';
import type { BaseApiClient } from '../../types/api';
import { createUseActivityFiltersData } from '../../hooks/useActivityFiltersData';
import { useQuestionFiltersStore } from '../../store/questionFiltersStore';
import { questionTypeLabels } from '../../types/questionTypes';
import type {
  ActivityFiltersData,
  ActivityFiltersLabels,
  Bank,
  BankYear,
} from '../../types/activityFilters';
import {
  getSelectedIdsFromCategories,
  toggleArrayItem,
  areFiltersEqual,
  deriveYearIdsFromBankIds,
  mergeYearIdsForSelectedBanks,
} from '../../utils/activityFilters';
import {
  SubjectsFilter,
  KnowledgeStructureFilter,
  FilterActions,
} from './components';
import {
  useInitialFiltersLoader,
  useKnowledgeStructureInitialFilters,
} from './utils';

const questionTypesFallback = [
  QUESTION_TYPE.ALTERNATIVA,
  QUESTION_TYPE.VERDADEIRO_FALSO,
  QUESTION_TYPE.DISSERTATIVA,
  QUESTION_TYPE.IMAGEM,
  QUESTION_TYPE.MULTIPLA_ESCOLHA,
  QUESTION_TYPE.RELACIONAR,
  QUESTION_TYPE.PREENCHER_LACUNAS,
];

/**
 * Checks if bank matches exist in the provided categories
 * @param bankIds - Array of bank IDs to check
 * @param bankCategories - Array of category configurations
 * @returns True if bankIds is empty or matches are found
 */
const hasBankMatches = (
  bankIds: string[],
  bankCategories: CategoryConfig[]
): boolean => {
  if (bankIds.length === 0) {
    return true;
  }
  return bankCategories.some(
    (category) =>
      category.key === 'banca' &&
      (category.itens ?? []).some((item) => bankIds.includes(item.id))
  );
};

/**
 * Checks if year matches exist in the provided categories
 * @param derivedYearIds - Array of year IDs to check
 * @param bankCategories - Array of category configurations
 * @returns True if derivedYearIds is empty or matches are found
 */
const hasYearMatches = (
  derivedYearIds: string[],
  bankCategories: CategoryConfig[]
): boolean => {
  if (derivedYearIds.length === 0) {
    return true;
  }
  return bankCategories.some(
    (category) =>
      category.key === 'ano' &&
      (category.itens ?? []).some((item) => derivedYearIds.includes(item.id))
  );
};

/**
 * The names of the items selected in one category of the filter
 * @param categories - The filter's categories
 * @param key - The category ('banca', 'tema'...)
 * @returns The names, in the category's order
 */
const selectedNamesOf = (categories: CategoryConfig[], key: string) => {
  const category = categories.find((item) => item.key === key);
  const selected = new Set(category?.selectedIds ?? []);
  return (category?.itens ?? [])
    .filter((item) => selected.has(item.id))
    .map((item) => item.name);
};

/**
 * Updates a bank category with selected IDs based on provided bank IDs
 * @param category - The category configuration to update
 * @param bankIds - Array of bank IDs to select
 * @returns Updated category with selectedIds
 */
const updateBankCategory = (
  category: CategoryConfig,
  bankIds: string[]
): CategoryConfig => {
  const itens = category.itens ?? [];
  const selectedIds = itens
    .filter((item) => bankIds.includes(item.id))
    .map((item) => item.id);
  return { ...category, selectedIds };
};

/**
 * Updates a year category with selected IDs based on provided year IDs
 * @param category - The category configuration to update
 * @param derivedYearIds - Array of year IDs to select
 * @returns Updated category with selectedIds
 */
const updateYearCategory = (
  category: CategoryConfig,
  derivedYearIds: string[]
): CategoryConfig => {
  const itens = category.itens ?? [];
  const selectedIds = itens
    .filter((item) => derivedYearIds.includes(item.id))
    .map((item) => item.id);
  return { ...category, selectedIds };
};

/**
 * Updates bank categories with initial filter selections
 * @param prevCategories - Previous category configurations
 * @param bankIds - Array of bank IDs to select
 * @param derivedYearIds - Array of year IDs to select
 * @returns Updated array of category configurations
 */
const updateBankCategoriesWithInitialFilters = (
  prevCategories: CategoryConfig[],
  bankIds: string[],
  derivedYearIds: string[]
): CategoryConfig[] => {
  return prevCategories.map((category) => {
    if (category.key === 'banca') {
      return updateBankCategory(category, bankIds);
    }
    if (category.key === 'ano') {
      return updateYearCategory(category, derivedYearIds);
    }
    return category;
  });
};
interface QuestionTypeFilterProps {
  selectedTypes: QUESTION_TYPE[];
  onToggleType: (type: QUESTION_TYPE) => void;
  allowedQuestionTypes?: QUESTION_TYPE[];
}

/**
 * QuestionTypeFilter component for selecting question types
 * @param props - Component props
 * @returns JSX element
 */
const QuestionTypeFilter = ({
  selectedTypes,
  onToggleType,
  allowedQuestionTypes,
}: QuestionTypeFilterProps) => {
  const availableQuestionTypes = allowedQuestionTypes || questionTypesFallback;

  return (
    <div>
      <Text size="sm" weight="bold" className="mb-3 block">
        Tipo de questão
      </Text>
      <div className="grid grid-cols-2 gap-2">
        {availableQuestionTypes.map((questionType) => (
          <Chips
            key={questionType}
            selected={selectedTypes.includes(questionType)}
            onClick={() => onToggleType(questionType)}
          >
            {questionTypeLabels[questionType]}
          </Chips>
        ))}
      </div>
    </div>
  );
};

interface BanksAndYearsFilterProps {
  banks: Bank[];
  bankYears: BankYear[];
  bankCategories: CategoryConfig[];
  onBankCategoriesChange: (updatedCategories: CategoryConfig[]) => void;
  loading?: boolean;
  error?: string | null;
}

/**
 * BanksAndYearsFilter component for selecting banks and years
 * @param props - Component props
 * @returns JSX element
 */
const BanksAndYearsFilter = ({
  banks,
  bankYears,
  bankCategories,
  onBankCategoriesChange,
  loading = false,
  error = null,
}: BanksAndYearsFilterProps) => {
  if (loading) {
    return (
      <Text size="sm" className="text-text-600">
        Carregando bancas...
      </Text>
    );
  }

  if (error) {
    return (
      <Text size="sm" className="text-text-600">
        {error}
      </Text>
    );
  }

  if (banks.length === 0 && bankYears.length === 0) {
    return (
      <Text size="sm" className="text-text-600">
        Nenhuma banca encontrada
      </Text>
    );
  }

  if (bankCategories.length > 0) {
    return (
      <CheckboxGroup
        categories={bankCategories}
        onCategoriesChange={onBankCategoriesChange}
        compactSingleItem={true}
        showSingleItem={true}
      />
    );
  }

  return null;
};
export interface ActivityFiltersProps {
  apiClient: BaseApiClient;
  onFiltersChange: (filters: ActivityFiltersData) => void;
  variant?: 'default' | 'popover';
  institutionId?: string | null;
  initialFilters?: ActivityFiltersData | null;
  allowedQuestionTypes?: QUESTION_TYPE[];
  onClearFilters?: () => void;
  onApplyFilters?: () => void;
  /**
   * The names of what is selected, whenever they change: "Criar atividade"
   * with AI writes them into the prompt (AE-3409)
   */
  onSelectionLabelsChange?: (labels: ActivityFiltersLabels) => void;
}

/**
 * ActivityFilters component for filtering questions
 * Manages question types, banks, subjects, and knowledge structure selections
 */
export const ActivityFilters = ({
  apiClient,
  onFiltersChange,
  variant = 'default',
  institutionId = null,
  initialFilters = null,
  allowedQuestionTypes,
  onClearFilters,
  onApplyFilters,
  onSelectionLabelsChange,
}: ActivityFiltersProps) => {
  const useActivityFiltersData = createUseActivityFiltersData(apiClient);

  const [selectedQuestionTypes, setSelectedQuestionTypes] = useState<
    QUESTION_TYPE[]
  >([]);
  // An activity may span several subjects — the backend derives them from the
  // subjects of the selected questions.
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);

  const {
    banks,
    bankYears,
    loadingBanks,
    banksError,
    knowledgeAreas,
    loadingSubjects,
    subjectsError,
    knowledgeStructure,
    knowledgeCategories,
    handleCategoriesChange,
    loadBanks,
    loadKnowledgeAreas,
    loadQuestionTypes,
    loadTopics,
    loadSubtopics,
    loadContents,
    questionTypes,
    loadingQuestionTypes,
    questionTypesError,
  } = useActivityFiltersData({
    // Topics of every selected subject are loaded together (union).
    selectedSubjects: selectedSubjectIds,
    institutionId,
  });

  const prevAllowedQuestionTypesRef = useRef<string | null>(null);
  const hasAppliedBasicInitialFiltersRef = useRef(false);
  const hasAppliedBankInitialFiltersRef = useRef(false);
  const bankCategoriesRef = useRef<CategoryConfig[]>([]);

  // Use shared hook for loading topics/subtopics/contents
  useInitialFiltersLoader({
    initialFilters,
    loadTopics,
    loadSubtopics,
    loadContents,
  });

  // Use shared hook for knowledge structure initial filters
  useKnowledgeStructureInitialFilters({
    initialFilters,
    knowledgeCategories,
    handleCategoriesChange,
  });

  useEffect(() => {
    if (!allowedQuestionTypes || allowedQuestionTypes.length === 0) {
      prevAllowedQuestionTypesRef.current = null;
      return;
    }

    const currentKey = allowedQuestionTypes
      .slice()
      .sort((a, b) => {
        return a === b
          ? 0
          : allowedQuestionTypes.indexOf(a) - allowedQuestionTypes.indexOf(b);
      })
      .join(',');
    const prevKey = prevAllowedQuestionTypesRef.current;

    if (currentKey === prevKey) {
      return;
    }

    prevAllowedQuestionTypesRef.current = currentKey;

    setSelectedQuestionTypes((prev) => {
      const filtered = prev.filter((type) =>
        allowedQuestionTypes.includes(type)
      );
      if (filtered.length !== prev.length) {
        return filtered;
      }
      const prevSet = new Set(prev);
      const filteredSet = new Set(filtered);
      if (prevSet.size !== filteredSet.size) {
        return filtered;
      }
      for (const item of prevSet) {
        if (!filteredSet.has(item)) {
          return filtered;
        }
      }
      return prev;
    });
  }, [allowedQuestionTypes]);

  const [bankCategories, setBankCategories] = useState<CategoryConfig[]>([]);

  useEffect(() => {
    bankCategoriesRef.current = bankCategories;
  }, [bankCategories]);

  // Whether every available subject is currently selected — drives the
  // "Todos os componentes curriculares" card's checked state.
  const allSubjectsSelected =
    knowledgeAreas.length > 0 &&
    knowledgeAreas.every((area) => selectedSubjectIds.includes(area.id));

  const toggleQuestionType = (questionType: QUESTION_TYPE) => {
    setSelectedQuestionTypes((prev) => toggleArrayItem(prev, questionType));
  };

  const handleToggleSubject = (subjectId: string) => {
    setSelectedSubjectIds((prev) => toggleArrayItem(prev, subjectId));
  };

  const handleToggleAllSubjects = () => {
    setSelectedSubjectIds(
      allSubjectsSelected ? [] : knowledgeAreas.map((area) => area.id)
    );
  };

  const handleBankCategoriesChange = (updatedCategories: CategoryConfig[]) => {
    setBankCategories(updatedCategories);
  };

  useEffect(() => {
    setBankCategories((prevCategories) => {
      const bankCategory: CategoryConfig = {
        key: 'banca',
        label: 'Banca',
        itens: banks.map((bank) => ({
          id: bank.id,
          name: bank.name || bank.examInstitution,
        })),
        selectedIds:
          prevCategories.find((c) => c.key === 'banca')?.selectedIds || [],
      };

      const yearCategory: CategoryConfig = {
        key: 'ano',
        label: 'Ano',
        dependsOn: ['banca'],
        itens: bankYears.map((year) => ({
          id: year.id,
          name: year.name,
          bankId: year.bankId,
        })),
        filteredBy: [{ key: 'banca', internalField: 'bankId' }],
        selectedIds:
          prevCategories.find((c) => c.key === 'ano')?.selectedIds || [],
      };

      return [bankCategory, yearCategory];
    });
  }, [banks, bankYears]);

  useEffect(() => {
    hasAppliedBasicInitialFiltersRef.current = false;
    hasAppliedBankInitialFiltersRef.current = false;
  }, [initialFilters]);

  useEffect(() => {
    if (!initialFilters || hasAppliedBasicInitialFiltersRef.current) {
      return;
    }

    if (initialFilters.types && initialFilters.types.length > 0) {
      setSelectedQuestionTypes(initialFilters.types);
    }

    if (initialFilters.subjectIds && initialFilters.subjectIds.length > 0) {
      setSelectedSubjectIds(initialFilters.subjectIds);
    }

    hasAppliedBasicInitialFiltersRef.current = true;
  }, [initialFilters]);

  useEffect(() => {
    if (
      !initialFilters ||
      hasAppliedBankInitialFiltersRef.current ||
      bankCategoriesRef.current.length === 0
    ) {
      return;
    }

    const bankIds = initialFilters.bankIds || [];
    const yearIds = initialFilters.yearIds || [];

    if (bankIds.length === 0 && yearIds.length === 0) {
      hasAppliedBankInitialFiltersRef.current = true;
      return;
    }

    const currentBankCategories = bankCategoriesRef.current;
    const yearCategory = currentBankCategories.find(
      (category) => category.key === 'ano'
    );
    const yearItens = Array.isArray(yearCategory?.itens)
      ? yearCategory.itens
      : [];

    const derivedYearIds = deriveYearIdsFromBankIds(
      yearItens,
      bankIds,
      yearIds
    );

    if (
      !hasBankMatches(bankIds, currentBankCategories) ||
      !hasYearMatches(derivedYearIds, currentBankCategories)
    ) {
      return;
    }

    setBankCategories((prevCategories) =>
      updateBankCategoriesWithInitialFilters(
        prevCategories,
        bankIds,
        derivedYearIds
      )
    );

    hasAppliedBankInitialFiltersRef.current = true;
  }, [initialFilters, bankCategories]);

  useEffect(() => {
    if (loadBanks) {
      loadBanks();
    }
    if (loadKnowledgeAreas) {
      loadKnowledgeAreas();
    }
    if (loadQuestionTypes) {
      loadQuestionTypes();
    }
  }, [loadBanks, loadKnowledgeAreas, loadQuestionTypes, institutionId]);

  const availableQuestionTypes = useMemo(() => {
    const source =
      questionTypes && questionTypes.length > 0
        ? questionTypes
        : questionTypesFallback;

    if (!allowedQuestionTypes || allowedQuestionTypes.length === 0) {
      return source;
    }

    return source.filter((type) => allowedQuestionTypes.includes(type));
  }, [questionTypes, allowedQuestionTypes]);

  const getSelectedKnowledgeIds = useCallback(() => {
    return getSelectedIdsFromCategories(knowledgeCategories, {
      topicIds: 'tema',
      subtopicIds: 'subtema',
      contentIds: 'assunto',
    });
  }, [knowledgeCategories]);

  const getSelectedBankIds = useCallback(() => {
    return getSelectedIdsFromCategories(bankCategories, {
      bankIds: 'banca',
      yearIds: 'ano',
    });
  }, [bankCategories]);

  const onFiltersChangeRef = useRef(onFiltersChange);
  useEffect(() => {
    onFiltersChangeRef.current = onFiltersChange;
  }, [onFiltersChange]);

  const prevFiltersRef = useRef<ActivityFiltersData | null>(null);

  useEffect(() => {
    const knowledgeIds = getSelectedKnowledgeIds();
    const bankIds = getSelectedBankIds();
    const selectedBankIds = bankIds.bankIds || [];
    const selectedYearIds = bankIds.yearIds || [];
    const filters: ActivityFiltersData = {
      types: selectedQuestionTypes,
      bankIds: selectedBankIds,
      // The backend filters questions only by bank-year, not by bank alone, so a
      // bank with no year picked would return everything. When a bank is
      // selected but no year is chosen for it, send all of that bank's years,
      // while keeping the explicitly-picked years for the banks that have them.
      yearIds: mergeYearIdsForSelectedBanks(
        bankYears,
        selectedBankIds,
        selectedYearIds
      ),
      subjectIds: selectedSubjectIds,
      topicIds: knowledgeIds.topicIds,
      subtopicIds: knowledgeIds.subtopicIds,
      contentIds: knowledgeIds.contentIds,
    };

    if (!areFiltersEqual(prevFiltersRef.current, filters)) {
      prevFiltersRef.current = filters;
      onFiltersChangeRef.current(filters);
    }
  }, [
    selectedQuestionTypes,
    selectedSubjectIds,
    knowledgeCategories,
    bankCategories,
    bankYears,
    getSelectedKnowledgeIds,
    getSelectedBankIds,
  ]);

  const onSelectionLabelsChangeRef = useRef(onSelectionLabelsChange);
  useEffect(() => {
    onSelectionLabelsChangeRef.current = onSelectionLabelsChange;
  }, [onSelectionLabelsChange]);
  const prevLabelsKeyRef = useRef<string | null>(null);

  useEffect(() => {
    if (!onSelectionLabelsChangeRef.current) return;
    const subjectIds = new Set(selectedSubjectIds);
    const labels: ActivityFiltersLabels = {
      types: selectedQuestionTypes,
      banks: selectedNamesOf(bankCategories, 'banca'),
      years: selectedNamesOf(bankCategories, 'ano'),
      subjects: knowledgeAreas
        .filter((area) => subjectIds.has(area.id))
        .map((area) => area.name),
      topics: selectedNamesOf(knowledgeCategories, 'tema'),
      subtopics: selectedNamesOf(knowledgeCategories, 'subtema'),
      contents: selectedNamesOf(knowledgeCategories, 'assunto'),
    };
    // The names load after the ids: only a real change is news
    const key = JSON.stringify(labels);
    if (key === prevLabelsKeyRef.current) return;
    prevLabelsKeyRef.current = key;
    onSelectionLabelsChangeRef.current(labels);
  }, [
    selectedQuestionTypes,
    selectedSubjectIds,
    knowledgeAreas,
    knowledgeCategories,
    bankCategories,
  ]);

  // A largura do variant `default` é ditada pela coluna que o contém — ela é
  // redimensionável pelo usuário (ver `useResizableColumns`), então fixá-la
  // aqui anularia o arraste.
  const containerClassName =
    variant === 'popover' ? 'w-full bg-background' : 'w-full p-4 bg-background';

  const contentClassName = variant === 'popover' ? 'p-4' : '';

  return (
    <div className={containerClassName}>
      {variant === 'default' && (
        <section className="flex flex-row items-center gap-2 text-text-950 mb-4">
          <Text size="lg" weight="bold">
            Filtro de questões
          </Text>
        </section>
      )}

      <div className={contentClassName}>
        <section className="flex flex-col gap-4">
          <QuestionTypeFilter
            selectedTypes={selectedQuestionTypes}
            onToggleType={toggleQuestionType}
            allowedQuestionTypes={availableQuestionTypes}
          />
          {loadingQuestionTypes && (
            <Text
              size="sm"
              className="text-text-600"
              data-testid="question-types-loading"
            >
              Carregando tipos de questão...
            </Text>
          )}
          {questionTypesError && (
            <Text
              size="sm"
              className="text-error-500"
              data-testid="question-types-error"
            >
              {questionTypesError}
            </Text>
          )}

          <div>
            <Text size="sm" weight="bold" className="mb-3 block">
              Banca de vestibular
            </Text>
            <BanksAndYearsFilter
              banks={banks}
              bankYears={bankYears}
              bankCategories={bankCategories}
              onBankCategoriesChange={handleBankCategoriesChange}
              loading={loadingBanks}
              error={banksError}
            />
          </div>

          <div>
            <div className="flex flex-row justify-between items-center mb-3">
              <Text size="sm" weight="bold">
                Componente curricular
              </Text>
              {selectedSubjectIds.length > 0 && (
                <Button
                  type="button"
                  variant="link"
                  onClick={() => setSelectedSubjectIds([])}
                  size="small"
                >
                  Limpar
                </Button>
              )}
            </div>
            <SubjectsFilter
              knowledgeAreas={knowledgeAreas}
              selectedSubjectIds={selectedSubjectIds}
              onToggleSubject={handleToggleSubject}
              showAllSubjectsOption
              allSubjectsSelected={allSubjectsSelected}
              onToggleAllSubjects={handleToggleAllSubjects}
              loading={loadingSubjects}
              error={subjectsError}
            />
          </div>

          {selectedSubjectIds.length > 0 && (
            <KnowledgeStructureFilter
              knowledgeStructure={knowledgeStructure}
              knowledgeCategories={knowledgeCategories}
              handleCategoriesChange={handleCategoriesChange}
            />
          )}

          {variant === 'popover' && (
            <FilterActions
              onClearFilters={onClearFilters}
              onApplyFilters={onApplyFilters}
            />
          )}
        </section>
      </div>
    </div>
  );
};

/** Tallest the filters popover gets when the viewport has room for it (px). */
const ACTIVITY_FILTERS_POPOVER_MAX_HEIGHT = 720;

export interface ActivityFiltersPopoverProps extends Omit<
  ActivityFiltersProps,
  'variant' | 'onFiltersChange'
> {
  onFiltersChange: (filters: ActivityFiltersData) => void;
  triggerLabel?: string;
  /** Rendered before the trigger label. Required for `collapseTriggerLabel`. */
  triggerIcon?: ReactNode;
  /**
   * Esconde o rótulo do gatilho — deixando só o ícone — na faixa de 480px a
   * 660px. `triggerLabel` segue como nome acessível do botão.
   *
   * A faixa é fechada dos dois lados porque é exatamente onde o gatilho disputa
   * a linha com as abas ao lado, e os números são medidos: as abas pedem 385px
   * e o gatilho com rótulo ocupa 227px, então a partir de 660px para baixo ele
   * precisa sair da frente; colapsado cai para 54px e a linha cabe até 480px.
   *
   * Abaixo de 480px o rótulo volta: ali as abas já quebraram para a linha de
   * baixo e o gatilho ficou sozinho na sua, com a largura toda à disposição —
   * não há nada para economizar, e um botão só de ícone é mais difícil de
   * reconhecer do que um com nome.
   */
  collapseTriggerLabel?: boolean;
}

/**
 * ActivityFiltersPopover component
 * Wraps ActivityFilters in a Popover/DropdownMenu triggered by a Button
 */
export const ActivityFiltersPopover = ({
  onFiltersChange,
  triggerLabel = 'Filtro de questões',
  triggerIcon,
  collapseTriggerLabel = false,
  initialFilters,
  ...activityFiltersProps
}: ActivityFiltersPopoverProps) => {
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const appliedFilters = useQuestionFiltersStore(
    (state) => state.appliedFilters
  );

  // Use appliedFilters from store if available, otherwise fall back to initialFilters
  const effectiveInitialFilters = appliedFilters ?? initialFilters;

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild ref={triggerRef}>
        {/*
          The icon lives in `children` rather than in `iconLeft` because
          `iconLeft` adds an unconditional `mr-2`, which would leave a dangling
          margin once the label is hidden.
        */}
        <Button
          variant="outline"
          aria-label={triggerLabel}
          /*
            Collapsed to the icon, the button's default `px-8` leaves ~40px of
            dead padding around a 20px glyph — enough to push the tabs beside it
            off the line. Só apertado dentro da faixa: fora dela o rótulo está
            visível e o padding do Button vale como em qualquer outro lugar.

            `px-2.5` é o mesmo valor do `py-2.5` do Button, e é isso que deixa o
            botão quadrado: sem igualar, sobravam 17px dos lados contra 11px em
            cima e embaixo e ele virava uma pílula achatada ao lado das abas.
            Casar os dois eixos vale mais que escolher um `px-*` qualquer —
            `aspect-square` não serve aqui, porque a altura do Button vem do
            conteúdo e não de uma classe fixa, então a razão acabaria encolhendo
            a largura em vez de crescê-la.
          */
          className={
            collapseTriggerLabel
              ? 'min-[480px]:px-2.5 min-[660px]:px-8'
              : undefined
          }
        >
          <span className="flex flex-row items-center gap-2">
            {triggerIcon}
            <span
              className={
                collapseTriggerLabel
                  ? 'min-[480px]:hidden min-[660px]:inline'
                  : undefined
              }
            >
              {triggerLabel}
            </span>
          </span>
        </Button>
      </DropdownMenuTrigger>
      {/*
        Portaled (position: fixed) and sized by the menu itself from the room
        left below the trigger. The create-activity page is `overflow-hidden`,
        so the old absolute menu with a `100vh - 8rem` cap ran past the
        viewport bottom on short screens (a laptop with the AI assistant open)
        and was clipped there, leaving the end of the filters and "Filtrar" out
        of reach. The header above the trigger changes height, which rules out
        any fixed `max-h` calc.
      */}
      <DropdownMenuContent
        portal
        triggerRef={triggerRef}
        maxHeight={ACTIVITY_FILTERS_POPOVER_MAX_HEIGHT}
        className="w-[90vw] max-w-[400px] p-0"
        align="start"
      >
        <ActivityFilters
          onFiltersChange={onFiltersChange}
          variant="popover"
          {...activityFiltersProps}
          initialFilters={effectiveInitialFilters}
        />
      </DropdownMenuContent>
    </DropdownMenu>
  );
};
