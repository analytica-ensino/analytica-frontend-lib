import { renderHook } from '@testing-library/react';
import { useModules } from './useModules';
import { useModulesStore, type ModulesState } from '../store/modulesStore';
import type { AiAssistantConfig } from '../types/modulesConfig';

// Mock the modulesStore (must also provide DEFAULT_SIMULATIONS and DEFAULT_PERFORMANCE_GRAPHS,
// which useModules imports as defensive fallbacks for nested configs).
jest.mock('../store/modulesStore', () => ({
  useModulesStore: jest.fn(),
  DEFAULT_SIMULATIONS: {
    enabled: true,
    enem: 'ENABLED',
    prova: 'ENABLED',
    simuladao: 'ENABLED',
    vestibular: 'ENABLED',
  },
  DEFAULT_PERFORMANCE_GRAPHS: {
    aulas: true,
    acessos: true,
    simulados: true,
    atividades: true,
    questoes: true,
    ranking: true,
  },
  DEFAULT_REPORTS: {
    simulatedReports: true,
    activitiesReports: true,
    lessonsReports: true,
    essayReports: true,
  },
  DEFAULT_SIMULATED_SCORE: {
    tri: true,
    absoluto: true,
  },
}));

const mockUseModulesStore = useModulesStore as jest.MockedFunction<
  typeof useModulesStore
>;

/**
 * Modules as a state persisted before a flag existed hands them back: the key
 * is simply absent, which is the case every `?? false` default is there for.
 * Typed as the store's own shape so the fixture keeps the contract the hook
 * reads it through.
 */
const legacyModules = {} as ModulesState['modules'];

describe('useModules', () => {
  const defaultModules = {
    simulator: true,
    essay: true,
    forum: true,
    support: true,
    performanceGraphs: {
      aulas: true,
      acessos: true,
      simulados: true,
      atividades: true,
      questoes: true,
      ranking: true,
    },
    reports: {
      simulatedReports: true,
      activitiesReports: true,
      lessonsReports: true,
      essayReports: true,
    },
    simulatedScore: {
      tri: true,
      absoluto: true,
    },
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('return values', () => {
    it('should return modules object', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.modules).toEqual(defaultModules);
    });

    it('should return loading state', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: true,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.loading).toBe(true);
    });

    it('should return hasSimulator helper', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, simulator: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulator).toBe(true);
    });

    it('should return hasEssay helper', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, essay: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEssay).toBe(true);
    });

    it('should return hasForum helper', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, forum: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasForum).toBe(true);
    });

    it('should return hasSupport helper', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, support: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSupport).toBe(true);
    });
  });

  describe('helper boolean values', () => {
    it('should return false for hasSimulator when simulator is disabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, simulator: false },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulator).toBe(false);
    });

    it('should return false for hasEssay when essay is disabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, essay: false },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEssay).toBe(false);
    });

    it('should return false for hasForum when forum is disabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, forum: false },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasForum).toBe(false);
    });

    it('should return false for hasSupport when support is disabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, support: false },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSupport).toBe(false);
    });
  });

  describe('all modules disabled', () => {
    it('should return all helpers as false when all modules are disabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          simulator: false,
          essay: false,
          forum: false,
          support: false,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulator).toBe(false);
      expect(result.current.hasEssay).toBe(false);
      expect(result.current.hasForum).toBe(false);
      expect(result.current.hasSupport).toBe(false);
    });
  });

  describe('mixed module states', () => {
    it('should correctly reflect mixed enabled/disabled states', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          simulator: true,
          essay: false,
          forum: true,
          support: false,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulator).toBe(true);
      expect(result.current.hasEssay).toBe(false);
      expect(result.current.hasForum).toBe(true);
      expect(result.current.hasSupport).toBe(false);
    });
  });

  describe('loading state combinations', () => {
    it('should return loading true with default modules', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: true,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.loading).toBe(true);
      expect(result.current.modules).toEqual(defaultModules);
    });

    it('should return loading false with custom modules', () => {
      const customModules = {
        simulator: false,
        essay: true,
        forum: false,
        support: true,
      };

      mockUseModulesStore.mockReturnValue({
        modules: customModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.loading).toBe(false);
      expect(result.current.modules).toEqual(customModules);
    });
  });

  describe('hasExams config (lines 116-119)', () => {
    it('should return hasExams true when exams is boolean true', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, exams: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());
      expect(result.current.hasExams).toBe(true);
    });

    it('should return hasExams false when exams is boolean false', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, exams: false },
        loading: false,
      });

      const { result } = renderHook(() => useModules());
      expect(result.current.hasExams).toBe(false);
    });

    it('should handle exams as object with enabled property (backwards compat)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          exams: { enabled: false } as unknown as boolean,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());
      expect(result.current.hasExams).toBe(false);
    });

    it('should handle exams object with enabled true', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          exams: { enabled: true } as unknown as boolean,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());
      expect(result.current.hasExams).toBe(true);
    });

    it('should handle exams object without enabled property (defaults to true)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          exams: {} as unknown as boolean,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());
      expect(result.current.hasExams).toBe(true);
    });

    it('should default to true when exams is undefined', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, exams: undefined },
        loading: false,
      });

      const { result } = renderHook(() => useModules());
      expect(result.current.hasExams).toBe(true);
    });
  });

  describe('simulations config', () => {
    const fullSimulations = {
      enabled: false,
      enem: 'ENABLED' as const,
      prova: 'COMING_SOON' as const,
      simuladao: 'HIDDEN' as const,
      vestibular: 'ENABLED' as const,
    };

    it('should expose the simulations object and hasSimulations from the store', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, simulations: fullSimulations },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.simulations).toEqual(fullSimulations);
      expect(result.current.hasSimulations).toBe(false);
    });

    it('should fall back to defaults when simulations is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules, // no `simulations` key
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulations).toBe(true);
      expect(result.current.simulations.enem).toBe('ENABLED');
      expect(result.current.simulations.simuladao).toBe('ENABLED');
    });

    it('should expose the institution-configured provaQuestions', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          simulations: { ...fullSimulations, provaQuestions: 24 },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.provaQuestions).toBe(24);
    });

    it.each([
      ['missing', undefined],
      ['blank', ''],
      ['zero', 0],
      ['negative', -3],
      ['fractional', 12.5],
    ])(
      'should fall back to 10 when provaQuestions is %s',
      (_l, provaQuestions) => {
        mockUseModulesStore.mockReturnValue({
          modules: {
            ...defaultModules,
            simulations: { ...fullSimulations, provaQuestions },
          },
          loading: false,
        });

        const { result } = renderHook(() => useModules());

        expect(result.current.provaQuestions).toBe(10);
      }
    );
  });

  describe('performanceGraphs config (lines 125-132)', () => {
    it('should return all performance graph flags when provided', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          performanceGraphs: {
            aulas: false,
            acessos: true,
            simulados: false,
            atividades: true,
            questoes: false,
            ranking: true,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasPerformanceAulas).toBe(false);
      expect(result.current.hasPerformanceAcessos).toBe(true);
      expect(result.current.hasPerformanceSimulados).toBe(false);
      expect(result.current.hasPerformanceAtividades).toBe(true);
      expect(result.current.hasPerformanceQuestoes).toBe(false);
      expect(result.current.hasPerformanceRanking).toBe(true);
      expect(result.current.performanceGraphs).toEqual({
        aulas: false,
        acessos: true,
        simulados: false,
        atividades: true,
        questoes: false,
        ranking: true,
      });
    });

    it('should fall back to defaults when performanceGraphs is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // no performanceGraphs
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasPerformanceAulas).toBe(true);
      expect(result.current.hasPerformanceAcessos).toBe(true);
      expect(result.current.hasPerformanceSimulados).toBe(true);
      expect(result.current.hasPerformanceAtividades).toBe(true);
      expect(result.current.hasPerformanceQuestoes).toBe(true);
      expect(result.current.hasPerformanceRanking).toBe(true);
    });

    it('should use nullish coalescing for undefined individual values', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          performanceGraphs: {
            aulas: undefined,
            acessos: false,
            // missing other keys
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // undefined ?? true = true
      expect(result.current.hasPerformanceAulas).toBe(true);
      expect(result.current.hasPerformanceAcessos).toBe(false);
    });

    it('should handle null values in performanceGraphs (null is nullish, falls back to true)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          performanceGraphs: {
            aulas: null as unknown as boolean,
            acessos: null as unknown as boolean,
            simulados: true,
            atividades: false,
            questoes: null as unknown as boolean,
            ranking: null as unknown as boolean,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // null ?? true = true (null is nullish)
      expect(result.current.hasPerformanceAulas).toBe(true);
      expect(result.current.hasPerformanceAcessos).toBe(true);
      expect(result.current.hasPerformanceSimulados).toBe(true);
      expect(result.current.hasPerformanceAtividades).toBe(false);
      expect(result.current.hasPerformanceQuestoes).toBe(true);
      expect(result.current.hasPerformanceRanking).toBe(true);
    });
  });

  describe('reports config (lines 134-141)', () => {
    it('should return all report flags from nested reports object', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          reports: {
            simulatedReports: false,
            activitiesReports: true,
            lessonsReports: false,
            essayReports: true,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulatedReports).toBe(false);
      expect(result.current.hasActivitiesReports).toBe(true);
      expect(result.current.hasLessonsReports).toBe(false);
      expect(result.current.hasEssayReports).toBe(true);
      expect(result.current.reports).toEqual({
        simulatedReports: false,
        activitiesReports: true,
        lessonsReports: false,
        essayReports: true,
      });
    });

    it('should fall back to flat modules values when nested reports has undefined values', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          // Flat values (old format) - used as fallback
          simulatedReports: false,
          activitiesReports: false,
          lessonsReports: false,
          // Nested reports with undefined values
          reports: {
            simulatedReports: undefined,
            activitiesReports: undefined,
            lessonsReports: undefined,
            essayReports: true,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // Should use flat values when nested values are undefined
      expect(result.current.hasSimulatedReports).toBe(false);
      expect(result.current.hasActivitiesReports).toBe(false);
      expect(result.current.hasLessonsReports).toBe(false);
      expect(result.current.hasEssayReports).toBe(true);
    });

    it('should prefer nested reports values over flat values', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          // Flat values (old format)
          simulatedReports: true,
          activitiesReports: true,
          // Nested reports (new format) - should take precedence
          reports: {
            simulatedReports: false,
            activitiesReports: false,
            lessonsReports: true,
            essayReports: true,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // Nested values should win
      expect(result.current.hasSimulatedReports).toBe(false);
      expect(result.current.hasActivitiesReports).toBe(false);
      expect(result.current.hasLessonsReports).toBe(true);
    });

    it('should fall back to defaults when both nested and flat are missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // Empty modules
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // All should default to true
      expect(result.current.hasSimulatedReports).toBe(true);
      expect(result.current.hasActivitiesReports).toBe(true);
      expect(result.current.hasLessonsReports).toBe(true);
      expect(result.current.hasEssayReports).toBe(true);
    });

    it('should handle null values in reports (null is nullish, uses flat fallback)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          // Flat fallbacks - will be used when nested is null
          simulatedReports: false,
          activitiesReports: true,
          lessonsReports: false,
          reports: {
            simulatedReports: null as unknown as boolean,
            activitiesReports: null as unknown as boolean,
            lessonsReports: null as unknown as boolean,
            essayReports: false,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // null ?? flat ?? true - uses flat fallback values
      expect(result.current.hasSimulatedReports).toBe(false);
      expect(result.current.hasActivitiesReports).toBe(true);
      expect(result.current.hasLessonsReports).toBe(false);
      expect(result.current.hasEssayReports).toBe(false);
    });
  });

  describe('simulatedScore config (lines 143-148)', () => {
    it('should return score type flags from nested simulatedScore object', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          simulatedScore: {
            tri: true,
            absoluto: false,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulatedScoreTri).toBe(true);
      expect(result.current.hasSimulatedScoreAbsoluto).toBe(false);
      expect(result.current.simulatedScore).toEqual({
        tri: true,
        absoluto: false,
      });
    });

    it('should fall back to flat modules values for backwards compatibility', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          // Flat values (old format)
          simulatedScoreTri: true,
          simulatedScoreAbsoluto: true,
          // No nested simulatedScore object
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // Should use flat values when simulatedScore object is missing
      expect(result.current.hasSimulatedScoreTri).toBe(true);
      expect(result.current.hasSimulatedScoreAbsoluto).toBe(true);
    });

    it('should prefer nested simulatedScore values over flat values', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          // Flat values (old format)
          simulatedScoreTri: true,
          simulatedScoreAbsoluto: true,
          // Nested simulatedScore (new format) - should take precedence
          simulatedScore: {
            tri: false,
            absoluto: false,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // Nested values should win
      expect(result.current.hasSimulatedScoreTri).toBe(false);
      expect(result.current.hasSimulatedScoreAbsoluto).toBe(false);
    });

    it('should use DEFAULT_SIMULATED_SCORE when both nested and flat are missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // Empty modules
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // Uses DEFAULT_SIMULATED_SCORE from mock (tri: true, absoluto: true)
      expect(result.current.hasSimulatedScoreTri).toBe(true);
      expect(result.current.hasSimulatedScoreAbsoluto).toBe(true);
    });

    it('should handle partial nested simulatedScore with flat fallback', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          // Flat fallback value
          simulatedScoreAbsoluto: true,
          simulatedScore: {
            tri: false,
            absoluto: undefined, // will fall back to flat value
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulatedScoreTri).toBe(false);
      // absoluto falls back to modules.simulatedScoreAbsoluto which is true
      expect(result.current.hasSimulatedScoreAbsoluto).toBe(true);
    });

    it('should handle null values in simulatedScore (null is nullish, uses flat fallback)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          simulatedScoreTri: true,
          simulatedScoreAbsoluto: false,
          simulatedScore: {
            tri: null as unknown as boolean,
            absoluto: null as unknown as boolean,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      // null ?? flat ?? false - uses flat fallback values
      expect(result.current.hasSimulatedScoreTri).toBe(true);
      expect(result.current.hasSimulatedScoreAbsoluto).toBe(false);
    });

    it('should use flat fallback when nested value is undefined and flat is defined', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          simulatedScoreTri: true,
          simulatedScoreAbsoluto: false,
          simulatedScore: {
            tri: undefined,
            absoluto: undefined,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasSimulatedScoreTri).toBe(true);
      expect(result.current.hasSimulatedScoreAbsoluto).toBe(false);
    });
  });

  describe('tutorial menu link', () => {
    it('hasTutorial is false by default (not configured)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasTutorial).toBe(false);
      expect(result.current.tutorialUrl).toBe('');
    });

    it('hasTutorial is true when enabled and url is non-empty', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          tutorial: true,
          tutorialUrl: 'https://x.com/tutorial',
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasTutorial).toBe(true);
      expect(result.current.tutorialUrl).toBe('https://x.com/tutorial');
    });

    it('hasTutorial is false when enabled but url is blank', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, tutorial: true, tutorialUrl: '   ' },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasTutorial).toBe(false);
      expect(result.current.tutorialUrl).toBe('');
    });

    it('hasTutorial is false when url is set but tutorial is disabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          tutorial: false,
          tutorialUrl: 'https://x.com/tutorial',
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasTutorial).toBe(false);
    });
  });

  describe('reading fluency mode', () => {
    it('hasReadingFluency is false by default (opt-in per institution)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasReadingFluency).toBe(false);
    });

    it('hasReadingFluency is true when enabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, readingFluency: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasReadingFluency).toBe(true);
    });

    it('hasReadingFluency defaults to false when the field is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // no readingFluency key (old persisted state)
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasReadingFluency).toBe(false);
    });
  });

  describe('in-classroom ENEM simulation', () => {
    it('hasEnemClassroom is false by default (opt-in per institution)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEnemClassroom).toBe(false);
    });

    it('hasEnemClassroom is true when enabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, enemClassroom: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEnemClassroom).toBe(true);
    });

    it('hasEnemClassroom defaults to false when the field is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // no enemClassroom key (old persisted state)
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEnemClassroom).toBe(false);
    });
  });
  describe('AI correction of dissertative answers', () => {
    it('hasAiDissertativeCorrection is false by default (opt-in per institution)', () => {
      // With it off only the teacher grades an essay, which is what every
      // institution had before the feature.
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiDissertativeCorrection).toBe(false);
    });

    it('hasAiDissertativeCorrection is true when enabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, aiDissertativeCorrection: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiDissertativeCorrection).toBe(true);
    });

    it('hasAiDissertativeCorrection defaults to false when the field is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // no aiDissertativeCorrection key (old persisted state)
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiDissertativeCorrection).toBe(false);
    });
  });

  describe('"Guia do Vestiba" playlist', () => {
    it('hasVestibaGuide is false by default (opt-in per institution)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasVestibaGuide).toBe(false);
    });

    it('hasVestibaGuide is true when enabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, vestibaGuide: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasVestibaGuide).toBe(true);
    });

    it('hasVestibaGuide defaults to false when the field is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // no vestibaGuide key (old persisted state)
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasVestibaGuide).toBe(false);
    });
  });

  describe('lesson favorites and picture-in-picture', () => {
    it('both are false by default (opt-in per institution)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasLessonFavorites).toBe(false);
      expect(result.current.hasLessonPictureInPicture).toBe(false);
    });

    it('hasLessonFavorites is true when enabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, lessonFavorites: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasLessonFavorites).toBe(true);
      expect(result.current.hasLessonPictureInPicture).toBe(false);
    });

    it('hasLessonPictureInPicture is true when enabled', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, lessonPictureInPicture: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasLessonPictureInPicture).toBe(true);
      expect(result.current.hasLessonFavorites).toBe(false);
    });

    it('both default to false when the fields are missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // old persisted state, without either key
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasLessonFavorites).toBe(false);
      expect(result.current.hasLessonPictureInPicture).toBe(false);
    });
  });

  describe('lesson video MP4-only switch', () => {
    it('is false by default (lessons play their HLS when they have one)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasLessonVideoMp4Only).toBe(false);
    });

    it('is true when the institution switched it on', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, lessonVideoMp4Only: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasLessonVideoMp4Only).toBe(true);
    });

    it('is false when the key is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // old persisted state, without the key
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasLessonVideoMp4Only).toBe(false);
    });

    it('is false for anything but a real `true`', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          lessonVideoMp4Only: 'true' as unknown as boolean,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasLessonVideoMp4Only).toBe(false);
    });
  });

  describe('ebooks', () => {
    it('is false by default (opt-in per institution)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEbooks).toBe(false);
    });

    it('is true when the institution switched it on', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, ebooks: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEbooks).toBe(true);
    });

    it('is false when the key is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // old persisted state, without the key
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEbooks).toBe(false);
    });

    it('is false for anything but a real `true`', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, ebooks: 'true' as unknown as boolean },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasEbooks).toBe(false);
    });
  });

  describe('actionPlans', () => {
    it('is false by default (opt-in per institution)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasActionPlans).toBe(false);
    });

    it('is true when the institution switched it on', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, actionPlans: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasActionPlans).toBe(true);
    });

    it('is false when the key is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // old persisted state, without the key
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasActionPlans).toBe(false);
    });

    it('is false for anything but a real `true`', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          actionPlans: 'true' as unknown as boolean,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasActionPlans).toBe(false);
    });
  });

  describe('aiAssistant', () => {
    it('is off with the default limits by default (opt-in per institution and profile)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiAssistant).toBe(false);
      expect(result.current.hasAiActivityCreation).toBe(false);
      expect(result.current.hasAiLessonCreation).toBe(false);
      expect(result.current.aiAssistantMonthlyQuestions).toBe(100);
      expect(result.current.aiAssistantMonthlyTokens).toBeNull();
    });

    it('reads the assistant and both limits the institution set', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          aiAssistant: { enabled: true, monthlyQuestionsPerUser: 30 },
          aiAssistantMonthlyTokens: 500000,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiAssistant).toBe(true);
      expect(result.current.aiAssistantMonthlyQuestions).toBe(30);
      expect(result.current.aiAssistantMonthlyTokens).toBe(500000);
    });

    it('is off with the default limits when the keys are missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // old persisted state, without the keys
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiAssistant).toBe(false);
      expect(result.current.aiAssistantMonthlyQuestions).toBe(100);
      expect(result.current.aiAssistantMonthlyTokens).toBeNull();
    });

    it('turns on only for a real `true` and ignores limits that are not positive integers', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          aiAssistant: {
            enabled: 'true' as unknown as boolean,
            monthlyQuestionsPerUser: 0,
            activityCreation: true,
            lessonCreation: true,
          },
          aiAssistantMonthlyTokens: '500000' as unknown as number,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiAssistant).toBe(false);
      expect(result.current.hasAiActivityCreation).toBe(false);
      expect(result.current.hasAiLessonCreation).toBe(false);
      expect(result.current.aiAssistantMonthlyQuestions).toBe(100);
      expect(result.current.aiAssistantMonthlyTokens).toBeNull();
    });

    it('opens the "Criar atividade" assistant when the profile has it and the assistant is on (AE-3406)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          aiAssistant: {
            enabled: true,
            monthlyQuestionsPerUser: 100,
            activityCreation: true,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiAssistant).toBe(true);
      expect(result.current.hasAiActivityCreation).toBe(true);
    });

    it('keeps the "Criar atividade" assistant off when the assistant itself is off', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          aiAssistant: {
            enabled: false,
            monthlyQuestionsPerUser: 100,
            activityCreation: true,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiActivityCreation).toBe(false);
    });

    it('keeps the "Criar atividade" assistant off when a configuration lacks the key', () => {
      // Typed and without a cast on purpose: a configuration from before the
      // key has to keep compiling against the public type
      const legacyAiAssistant: AiAssistantConfig = {
        enabled: true,
        monthlyQuestionsPerUser: 100,
      };
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, aiAssistant: legacyAiAssistant },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiAssistant).toBe(true);
      expect(result.current.hasAiActivityCreation).toBe(false);
      expect(result.current.hasAiLessonCreation).toBe(false);
    });

    it('opens the "Criar aula" assistant on its own key, apart from "Criar atividade" (AE-3439)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          aiAssistant: {
            enabled: true,
            monthlyQuestionsPerUser: 100,
            lessonCreation: true,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiLessonCreation).toBe(true);
      expect(result.current.hasAiActivityCreation).toBe(false);
    });

    it('keeps the "Criar aula" assistant off when the assistant itself is off', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          aiAssistant: {
            enabled: false,
            monthlyQuestionsPerUser: 100,
            lessonCreation: true,
          },
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasAiLessonCreation).toBe(false);
    });
  });

  describe('papoleVideos', () => {
    it('is false by default (opt-in per institution)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: defaultModules,
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasPapoleVideos).toBe(false);
    });

    it('is true when the backend answers it on (a Papolê institution that turned it on)', () => {
      mockUseModulesStore.mockReturnValue({
        modules: { ...defaultModules, papoleVideos: true },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasPapoleVideos).toBe(true);
    });

    it('is false when the key is missing', () => {
      mockUseModulesStore.mockReturnValue({
        modules: legacyModules, // old persisted state, without the key
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasPapoleVideos).toBe(false);
    });

    it('is false for anything but a real `true`', () => {
      mockUseModulesStore.mockReturnValue({
        modules: {
          ...defaultModules,
          papoleVideos: 'true' as unknown as boolean,
        },
        loading: false,
      });

      const { result } = renderHook(() => useModules());

      expect(result.current.hasPapoleVideos).toBe(false);
    });
  });
});
