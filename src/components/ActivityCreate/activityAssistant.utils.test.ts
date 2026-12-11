import { QUESTION_TYPE } from '../Quiz/useQuizStore';
import type { ActivityFiltersLabels } from '../../types/activityFilters';
import type { Question } from '../../types/questions';
import type { PreviewQuestion } from '../ActivityPreview/ActivityPreview';
import {
  ACTIVITY_PROMPT_CHIP,
  buildActivityAssistantState,
  composeActivityPrompt,
  getActivityAssistantPlaceholder,
  getActivityPromptChips,
  getQuestionSubjectIds,
  replacePreviewQuestions,
} from './activityAssistant.utils';

const labels = (
  overrides: Partial<ActivityFiltersLabels> = {}
): ActivityFiltersLabels => ({
  types: [],
  banks: [],
  years: [],
  subjects: [],
  topics: [],
  subtopics: [],
  contents: [],
  ...overrides,
});

const preview = (id: string): PreviewQuestion => ({ id, statement: id });

describe('activityAssistant.utils (AE-3409, AE-3410)', () => {
  describe('composeActivityPrompt', () => {
    const compose = (
      input: Partial<Parameters<typeof composeActivityPrompt>[0]> = {}
    ) =>
      composeActivityPrompt({
        isExam: false,
        labels: null,
        chips: [],
        year: 2026,
        ...input,
      });

    it('writes nothing while nothing is selected', () => {
      expect(compose()).toBe('');
      expect(compose({ labels: labels() })).toBe('');
    });

    it('writes the chips alone', () => {
      expect(
        compose({
          chips: [
            ACTIVITY_PROMPT_CHIP.QUESTION_COUNT,
            ACTIVITY_PROMPT_CHIP.BANK,
            ACTIVITY_PROMPT_CHIP.YEAR,
          ],
        })
      ).toBe('Crie uma atividade com 10 questões da banca ENEM de 2026.');
    });

    it('writes the most specific level of the filter, with its question types', () => {
      expect(
        compose({
          labels: labels({
            subjects: ['Biologia'],
            topics: ['Evolução'],
            contents: ['Seleção natural'],
            types: [QUESTION_TYPE.ALTERNATIVA],
          }),
          chips: [
            ACTIVITY_PROMPT_CHIP.QUESTION_COUNT,
            ACTIVITY_PROMPT_CHIP.BANK,
          ],
        })
      ).toBe(
        'Crie uma atividade sobre Seleção natural, com 10 questões alternativas da banca ENEM.'
      );
      expect(
        compose({ labels: labels({ subjects: ['Biologia', 'Química'] }) })
      ).toBe('Crie uma atividade sobre Biologia e Química.');
      expect(
        compose({ labels: labels({ subtopics: ['Mutação'], topics: ['X'] }) })
      ).toBe('Crie uma atividade sobre Mutação.');
    });

    it('joins the banks and years of the chips and the filter, each once', () => {
      expect(
        compose({
          isExam: true,
          labels: labels({
            banks: ['enem', 'FUVEST'],
            years: ['2026', '2024'],
            types: [QUESTION_TYPE.VERDADEIRO_FALSO, QUESTION_TYPE.DISSERTATIVA],
          }),
          chips: [ACTIVITY_PROMPT_CHIP.BANK, ACTIVITY_PROMPT_CHIP.YEAR],
        })
      ).toBe(
        'Crie uma prova com questões de verdadeiro ou falso e dissertativas das bancas ENEM e FUVEST de 2024 e 2026.'
      );
    });

    it('takes the insight topic over the filter', () => {
      expect(
        compose({
          labels: labels({ subjects: ['Biologia'] }),
          topic: 'Frações',
        })
      ).toBe('Crie uma atividade sobre Frações.');
    });
  });

  it('offers the chips of the Figma with the current year', () => {
    expect(getActivityPromptChips(2027).map((chip) => chip.label)).toEqual([
      '10 questões',
      'Enem',
      '2027',
    ]);
  });

  it('writes the placeholder for an activity or an exam', () => {
    expect(getActivityAssistantPlaceholder(false)).toMatch(
      /^Descreva a atividade que quer criar\. Exemplo: Crie uma atividade/
    );
    expect(getActivityAssistantPlaceholder(true)).toMatch(
      /^Descreva a prova que quer criar\. Exemplo: Crie uma prova/
    );
  });

  describe('buildActivityAssistantState', () => {
    it('sends the preview in order and only the filters selected', () => {
      expect(
        buildActivityAssistantState({
          activityType: 'PROVA',
          draftId: 'draft-1',
          questions: [preview('q-2'), preview('q-1')],
          filters: {
            types: [QUESTION_TYPE.ALTERNATIVA],
            bankIds: ['enem'],
            yearIds: ['enem-2026'],
            subjectIds: ['s-1'],
            topicIds: [],
            subtopicIds: [],
            contentIds: [],
          },
        })
      ).toEqual({
        activityType: 'PROVA',
        draftId: 'draft-1',
        questionIds: ['q-2', 'q-1'],
        filters: {
          questionType: ['ALTERNATIVA'],
          questionBankYearId: ['enem-2026'],
          subjectId: ['s-1'],
        },
      });
    });

    it('leaves the draft out before its first save', () => {
      expect(
        buildActivityAssistantState({
          activityType: 'ATIVIDADE',
          draftId: null,
          questions: [],
          filters: null,
        })
      ).toEqual({ activityType: 'ATIVIDADE', questionIds: [], filters: {} });
    });
  });

  describe('replacePreviewQuestions', () => {
    const incoming = new Map([
      ['q-9', preview('q-9')],
      ['q-8', preview('q-8')],
      ['q-1', preview('q-1')],
    ]);

    it('swaps each question in its place', () => {
      expect(
        replacePreviewQuestions(
          [preview('q-1'), preview('q-2'), preview('q-3')],
          [{ outQuestionId: 'q-3', inQuestionId: 'q-9' }],
          incoming
        ).map((q) => q.id)
      ).toEqual(['q-1', 'q-2', 'q-9']);
    });

    it('skips a swap it cannot make', () => {
      expect(
        replacePreviewQuestions(
          [preview('q-1'), preview('q-2')],
          [
            // Already in the preview
            { outQuestionId: 'q-2', inQuestionId: 'q-1' },
            // Not loaded
            { outQuestionId: 'q-2', inQuestionId: 'q-7' },
            // Left the preview
            { outQuestionId: 'q-5', inQuestionId: 'q-8' },
          ],
          incoming
        ).map((q) => q.id)
      ).toEqual(['q-1', 'q-2']);
    });
  });

  it('takes the subjects of the questions, each once', () => {
    const question = (subjects: (string | undefined)[]) =>
      ({
        id: 'q',
        knowledgeMatrix: subjects.map((id) => ({
          subject: id ? { id, name: id, color: '', icon: '' } : null,
        })),
      }) as unknown as Question;
    expect(
      getQuestionSubjectIds([
        question(['s-1']),
        question(['s-1', 's-2']),
        question([undefined]),
        { id: 'q-x' } as unknown as Question,
      ])
    ).toEqual(['s-1', 's-2']);
  });
});
