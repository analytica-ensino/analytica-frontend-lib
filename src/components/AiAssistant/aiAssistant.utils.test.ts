import {
  AI_ASSISTANT_MESSAGE_STATUS,
  AI_ASSISTANT_ROLE,
  type AiAssistantMessage,
} from '../../types/aiAssistant';
import {
  formatAiAssistantBadge,
  formatAiAssistantDataUpdatedAt,
  formatAiAssistantDate,
  formatAiAssistantLimitReached,
  formatAiAssistantList,
  formatAiAssistantRemaining,
  formatAiAssistantRenewal,
  formatWeakTopicInsight,
  getAiAssistantReplies,
  getAiAssistantSourcesSchoolId,
  getAiAssistantUsageTone,
  getFirstName,
  combineAiAssistantThemeFilters,
  withAiAssistantKnowledgeFilters,
} from './aiAssistant.utils';

const usage = (used: number, limit = 100) => ({
  questionsUsed: used,
  questionsLimit: limit,
  questionsRemaining: Math.max(limit - used, 0),
  renewsAt: '2026-12-01T03:00:00.000Z',
});

describe('aiAssistant.utils', () => {
  it('formats dates in São Paulo time', () => {
    expect(formatAiAssistantDate('2025-05-05T12:35:00Z')).toBe(
      '5 Maio 2025 • 9:35'
    );
    expect(formatAiAssistantDate('x')).toBe('');
  });

  it('formats the renewal on the 1st', () => {
    expect(formatAiAssistantRenewal('2026-06-01T03:00:00Z')).toBe(
      '1º de junho'
    );
    expect(formatAiAssistantRenewal('2026-06-10T15:00:00Z')).toBe(
      '10 de junho'
    );
    expect(formatAiAssistantRenewal('x')).toBe('');
  });

  it('reads today as "Hoje, às"', () => {
    const now = new Date('2026-11-29T15:00:00Z');
    expect(formatAiAssistantDataUpdatedAt('2026-11-29T03:00:00Z', now)).toBe(
      'Hoje, às 00:00'
    );
    expect(formatAiAssistantDataUpdatedAt('2026-11-20T12:35:00Z', now)).toBe(
      '20 Novembro 2026 • 9:35'
    );
    expect(formatAiAssistantDataUpdatedAt('x', now)).toBe('—');
  });

  it('colours the usage', () => {
    expect(getAiAssistantUsageTone(usage(28))).toBe('positive');
    expect(getAiAssistantUsageTone(usage(50))).toBe('warning');
    expect(getAiAssistantUsageTone(usage(100))).toBe('error');
  });

  it('writes the usage texts with plurals', () => {
    expect(formatAiAssistantRemaining(72)).toBe(
      'Restam 72 perguntas neste mês.'
    );
    expect(formatAiAssistantRemaining(1)).toBe('Resta 1 pergunta neste mês.');
    expect(formatAiAssistantBadge(usage(1))).toBe('Você tem 99 perguntas');
    expect(formatAiAssistantBadge(usage(99))).toBe('Você tem 1 pergunta');
    expect(formatAiAssistantBadge(usage(100))).toBe(
      'Você atingiu o limite de 100 perguntas'
    );
    expect(formatAiAssistantLimitReached(100, '2026-06-01T03:00:00Z')).toBe(
      'Você atingiu o limite de 100 perguntas. Renova em 1º de junho.'
    );
    expect(formatAiAssistantLimitReached(100)).toBe(
      'Você atingiu o limite de 100 perguntas.'
    );
  });

  it('takes the first name', () => {
    expect(getFirstName('  Ana Maria ')).toBe('Ana');
    expect(getFirstName(null)).toBe('');
  });

  it('takes the one school every source was read for (AE-3387)', () => {
    const source = (filters?: Record<string, unknown>) => ({
      tool: 'get_simulated_overview',
      label: 'Simulados',
      filtersLabel: 'Último ano',
      dataUpdatedAt: '2026-11-20T12:00:00.000Z',
      ...(filters && { filters }),
    });

    expect(
      getAiAssistantSourcesSchoolId([
        source({ schoolIds: ['school-a'] }),
        source({ period: '1_MONTH', schoolIds: ['school-a'] }),
      ])
    ).toBe('school-a');
    // A source of the whole scope, of several schools or of another one
    expect(
      getAiAssistantSourcesSchoolId([
        source({ schoolIds: ['school-a'] }),
        source({ period: '1_MONTH' }),
      ])
    ).toBeUndefined();
    expect(
      getAiAssistantSourcesSchoolId([
        source({ schoolIds: ['school-a', 'school-b'] }),
      ])
    ).toBeUndefined();
    expect(
      getAiAssistantSourcesSchoolId([
        source({ schoolIds: ['school-a'] }),
        source({ schoolIds: ['school-b'] }),
      ])
    ).toBeUndefined();
    expect(getAiAssistantSourcesSchoolId([source()])).toBeUndefined();
    expect(getAiAssistantSourcesSchoolId([])).toBeUndefined();
  });

  it('writes the insight card sentence (AE-3408)', () => {
    expect(formatWeakTopicInsight('A', '3º ano', 'Frações')).toBe(
      'A turma A do 3º ano está com mais dificuldade em Frações.'
    );
  });

  it('says a list as a sentence does', () => {
    expect(formatAiAssistantList([])).toBe('');
    expect(formatAiAssistantList(['Frações'])).toBe('Frações');
    expect(formatAiAssistantList(['Frações', 'Razão'])).toBe('Frações e Razão');
    expect(formatAiAssistantList(['Frações', 'Razão', 'Porcentagem'])).toBe(
      'Frações, Razão e Porcentagem'
    );
  });

  it('pairs each answer with the question that came right after it (AE-3410)', () => {
    const message = (
      id: string,
      role: AiAssistantMessage['role'],
      content = id
    ): AiAssistantMessage => ({
      id,
      role,
      content,
      createdAt: '2026-12-11T12:00:00Z',
      status: AI_ASSISTANT_MESSAGE_STATUS.OK,
      feedback: null,
      sources: [],
      actionPlanDraft: null,
      insufficientData: false,
      actionPlanId: null,
    });
    const replies = getAiAssistantReplies([
      message('q-1', AI_ASSISTANT_ROLE.USER),
      message('a-1', AI_ASSISTANT_ROLE.ASSISTANT),
      message('q-2', AI_ASSISTANT_ROLE.USER, 'Trocar questão'),
      message('a-2', AI_ASSISTANT_ROLE.ASSISTANT),
    ]);
    expect(Array.from(replies.entries())).toEqual([['a-1', 'Trocar questão']]);
  });
});

describe('topics picked in "Criar atividade" (AE-3410)', () => {
  const theme = (filters?: {
    subjectId: string[];
    topicId: string[];
    subtopicId?: string[];
    contentId?: string[];
  }) => ({ id: 'x', level: 'TOPIC', text: 'x', filters });

  it('gathers the filters of every topic, each id once', () => {
    expect(
      combineAiAssistantThemeFilters([
        theme({ subjectId: ['s-mat'], topicId: ['t-1'] }),
        theme({
          subjectId: ['s-mat'],
          topicId: ['t-2'],
          subtopicId: ['st-2'],
          contentId: ['c-2'],
        }),
        theme({ subjectId: ['s-bio'], topicId: ['t-1'] }),
      ])
    ).toEqual({
      subjectId: ['s-mat', 's-bio'],
      topicId: ['t-1', 't-2'],
      subtopicId: ['st-2'],
      contentId: ['c-2'],
    });
  });

  describe('a topic picked with one inside it', () => {
    const numeros = theme({ subjectId: ['s-mat'], topicId: ['t-numeros'] });
    const fracoes = theme({
      subjectId: ['s-mat'],
      topicId: ['t-numeros'],
      subtopicId: ['st-fracoes'],
    });
    const somaDeFracoes = theme({
      subjectId: ['s-mat'],
      topicId: ['t-numeros'],
      subtopicId: ['st-fracoes'],
      contentId: ['c-soma'],
    });
    const triangulos = theme({
      subjectId: ['s-mat'],
      topicId: ['t-geometria'],
      subtopicId: ['st-areas'],
      contentId: ['c-triangulos'],
    });

    it('keeps the whole topic, not just the branch of its content', () => {
      const expected = { subjectId: ['s-mat'], topicId: ['t-numeros'] };
      expect(combineAiAssistantThemeFilters([numeros, somaDeFracoes])).toEqual(
        expected
      );
      expect(combineAiAssistantThemeFilters([somaDeFracoes, numeros])).toEqual(
        expected
      );
    });

    it('keeps the whole subtopic, not just one of its contents', () => {
      expect(combineAiAssistantThemeFilters([somaDeFracoes, fracoes])).toEqual({
        subjectId: ['s-mat'],
        topicId: ['t-numeros'],
        subtopicId: ['st-fracoes'],
      });
    });

    it('keeps the narrowing of another branch', () => {
      expect(
        combineAiAssistantThemeFilters([numeros, somaDeFracoes, triangulos])
      ).toEqual({
        subjectId: ['s-mat'],
        topicId: ['t-numeros', 't-geometria'],
        subtopicId: ['st-areas'],
        contentId: ['c-triangulos'],
      });
    });

    it('does not take a sibling for a parent', () => {
      const inteiros = theme({
        subjectId: ['s-mat'],
        topicId: ['t-numeros'],
        subtopicId: ['st-inteiros'],
      });
      expect(combineAiAssistantThemeFilters([fracoes, inteiros])).toEqual({
        subjectId: ['s-mat'],
        topicId: ['t-numeros'],
        subtopicId: ['st-fracoes', 'st-inteiros'],
      });
    });
  });

  it('has nothing to send when no topic has filters', () => {
    expect(combineAiAssistantThemeFilters([theme()])).toBeNull();
    expect(combineAiAssistantThemeFilters([])).toBeNull();
  });

  it('replaces the subject and topic levels of the screen, keeping the rest', () => {
    expect(
      withAiAssistantKnowledgeFilters(
        {
          questionType: ['ALTERNATIVA'],
          questionBankYearId: ['enem-2026'],
          areaKnowledgeId: ['natureza'],
          subjectId: ['s-bio'],
          topicId: ['t-evolucao'],
          contentId: ['c-1'],
        },
        { subjectId: ['s-mat'], topicId: ['t-1'], subtopicId: [] }
      )
    ).toEqual({
      questionType: ['ALTERNATIVA'],
      questionBankYearId: ['enem-2026'],
      subjectId: ['s-mat'],
      topicId: ['t-1'],
    });
  });
});
