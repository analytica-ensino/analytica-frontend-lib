import { useModulesStore } from '../store/modulesStore';
import {
  DEFAULT_AI_ASSISTANT,
  DEFAULT_AI_ASSISTANT_MONTHLY_QUESTIONS,
  DEFAULT_SIMULATIONS,
  DEFAULT_PROVA_QUESTIONS,
  DEFAULT_PERFORMANCE_GRAPHS,
  DEFAULT_REPORTS,
  DEFAULT_SIMULATED_SCORE,
  isLessonVideoMp4Only,
  type ModulesConfig,
  type SimulationsConfig,
  type PerformanceGraphsConfig,
  type ReportsConfig,
  type SimulatedScoreConfig,
} from '../types/modulesConfig';

export interface UseModulesReturn {
  modules: ModulesConfig;
  loading: boolean;

  // Core modules
  hasSimulator: boolean;
  hasEssay: boolean;
  hasForum: boolean;
  hasSupport: boolean;
  hasChat: boolean;
  hasRecommendedLessons: boolean;
  hasActivities: boolean;
  hasQuestionBanks: boolean;
  hasComparator: boolean;
  hasPerformance: boolean;
  hasDashboard: boolean;
  hasLessons: boolean;

  /** Printed kits: granted by a commercial plan, so it defaults to false. */
  hasPrintedKits: boolean;

  // Tutorial menu link (true only when enabled AND tutorialUrl is non-empty)
  hasTutorial: boolean;
  tutorialUrl: string;

  // Reading-fluency mode (institution-wide; switches the app to the
  // fluency-only experience). Off by default.
  hasReadingFluency: boolean;

  // In-classroom ENEM simulation (institution-wide). Off by default.
  hasEnemClassroom: boolean;

  // "Guia do Vestiba" video playlist (institution-wide). Off by default.
  hasVestibaGuide: boolean;

  // Lesson playlists and favorites (institution-wide, student only). Off by
  // default.
  hasLessonFavorites: boolean;

  // Picture-in-picture on the lesson player, which also keeps the video
  // playing when the tab loses focus (institution-wide). Off by default.
  hasLessonPictureInPicture: boolean;

  // The lesson player plays the MP4 even when the lesson has HLS: the way
  // back from HLS without a deploy (institution-wide). Off by default.
  hasLessonVideoMp4Only: boolean;

  // Authored ebooks: library, reader, ebooks attached to activities and
  // recommended lessons, and their reports (institution-wide, every profile).
  // Off by default.
  hasEbooks: boolean;

  // Action plans: teachers and managers turn a report, ranking or result into
  // a plan with a responsible, a deadline and a status (institution-wide, web
  // only). Off by default.
  hasActionPlans: boolean;

  // Papolê video library (AE-3371): animations for Early Childhood, in the
  // Papolê area only (the backend answers it off elsewhere). Off by default.
  hasPapoleVideos: boolean;

  // AI assistant for teachers and managers (per institution and profile, web
  // only). Off by default. The server checks the flag and the limits on every
  // assistant route; these are for the screens.
  hasAiAssistant: boolean;
  /**
   * Whether the assistant also opens in "Criar atividade" (AE-3406). Never
   * true without `hasAiAssistant`. Off by default.
   */
  hasAiActivityCreation: boolean;
  /**
   * Whether the assistant also opens in "Criar aula" (AE-3439). Never true
   * without `hasAiAssistant`, and apart from `hasAiActivityCreation`. Off by
   * default.
   */
  hasAiLessonCreation: boolean;
  /** Questions each person may ask the assistant a month (default 100). */
  aiAssistantMonthlyQuestions: number;
  /** Tokens the institution may spend a month; null means no cap. */
  aiAssistantMonthlyTokens: number | null;

  // AI correction of dissertative answers (institution-wide). Off by default:
  // an institution that wants its teachers to be the only graders must be able
  // to say so, and with it off the essays keep landing in the manual queue.
  hasAiDissertativeCorrection: boolean;

  // Exams
  hasExams: boolean;

  // Simulations
  /** Whether the Simulados module is enabled (master toggle). */
  hasSimulations: boolean;
  /** How many questions a generated PROVA has (default 10). */
  provaQuestions: number;
  simulations: SimulationsConfig;

  // Performance graphs
  hasPerformanceAulas: boolean;
  hasPerformanceAcessos: boolean;
  hasPerformanceSimulados: boolean;
  hasPerformanceAtividades: boolean;
  hasPerformanceQuestoes: boolean;
  hasPerformanceRanking: boolean;
  performanceGraphs: PerformanceGraphsConfig;

  // Reports
  hasSimulatedReports: boolean;
  hasSimulatedGenericReports: boolean;
  hasActivitiesReports: boolean;
  hasQuestionnairesReports: boolean;
  hasLessonsReports: boolean;
  hasEssayReports: boolean;
  reports: ReportsConfig;

  // Score types
  hasSimulatedScoreTri: boolean;
  hasSimulatedScoreAbsoluto: boolean;
  simulatedScore: SimulatedScoreConfig;
}

/**
 * Whether a module value is a usable limit: a positive whole number.
 *
 * @param value - The value read from the modules
 * @returns True for a positive integer
 */
const isPositiveInteger = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value > 0;

/**
 * Hook to access modules configuration
 * Provides both the raw modules object and convenience boolean helpers
 *
 * @returns {UseModulesReturn} Modules state with helper properties
 *
 * @example
 * ```tsx
 * const {
 *   hasEssay,
 *   hasForum,
 *   hasSupport,
 *   hasSimulator,
 *   hasPerformanceAulas,
 *   hasExams,
 * } = useModules();
 *
 * return (
 *   <>
 *     {hasEssay && <EssayMenuItem />}
 *     {hasForum && <ForumMenuItem />}
 *     {hasPerformanceAulas && <AulasGraph />}
 *   </>
 * );
 * ```
 */
export const useModules = (): UseModulesReturn => {
  const { modules, loading } = useModulesStore();

  // Defensive fallbacks for nested objects - handles older persisted state
  const simulations = modules.simulations ?? DEFAULT_SIMULATIONS;
  const aiAssistant = modules.aiAssistant ?? DEFAULT_AI_ASSISTANT;
  const performanceGraphs =
    modules.performanceGraphs ?? DEFAULT_PERFORMANCE_GRAPHS;
  const reports = modules.reports ?? DEFAULT_REPORTS;
  const simulatedScore = modules.simulatedScore ?? DEFAULT_SIMULATED_SCORE;
  const tutorialUrl = (modules.tutorialUrl ?? '').trim();

  return {
    modules,
    loading,

    // Core modules
    hasSimulator: modules.simulator ?? true,
    hasEssay: modules.essay ?? true,
    hasForum: modules.forum ?? true,
    hasSupport: modules.support ?? true,
    hasChat: modules.chat ?? true,
    hasRecommendedLessons: modules.recommendedLessons ?? true,
    hasActivities: modules.activities ?? true,
    hasQuestionBanks: modules.questionBanks ?? true,
    hasComparator: modules.comparator ?? true,
    hasPerformance: modules.performance ?? true,
    hasDashboard: modules.dashboard ?? true,
    hasLessons: modules.lessons ?? true,

    // Not `?? true`: this one is only ever granted, never inherited.
    hasPrintedKits: modules.printedKits ?? false,

    // Tutorial: only show the menu link when enabled AND a url is configured
    hasTutorial: (modules.tutorial ?? false) && tutorialUrl.length > 0,
    tutorialUrl,

    // Reading-fluency mode (opt-in per institution, defaults off)
    hasReadingFluency: modules.readingFluency ?? false,

    // In-classroom ENEM simulation (opt-in per institution, defaults off)
    hasEnemClassroom: modules.enemClassroom ?? false,

    // "Guia do Vestiba" playlist (opt-in per institution, defaults off)
    hasVestibaGuide: modules.vestibaGuide ?? false,

    // Lesson playlists/favorites and picture-in-picture (opt-in per
    // institution, defaults off)
    hasLessonFavorites: modules.lessonFavorites ?? false,
    hasLessonPictureInPicture: modules.lessonPictureInPicture ?? false,

    // Way back to the MP4 on the lesson player (defaults off: HLS when the
    // lesson has it). Only a real `true` switches it on — see
    // `isLessonVideoMp4Only`.
    hasLessonVideoMp4Only: isLessonVideoMp4Only(modules),

    // Authored ebooks (opt-in per institution, defaults off). Only a real
    // `true` switches it on.
    hasEbooks: modules.ebooks === true,

    // Action plans (opt-in per institution, defaults off). Only a real `true`
    // switches it on.
    hasActionPlans: modules.actionPlans === true,

    // Papolê videos (opt-in per institution, Papolê only, defaults off). Only
    // a real `true` switches it on.
    hasPapoleVideos: modules.papoleVideos === true,

    // AI assistant (opt-in per institution and profile, defaults off). Only a
    // real `true` switches it on. A limit that is not a positive integer reads
    // as the default (questions) or as no cap (tokens) — mirrors
    // `resolveAiAssistantSettings` on the backend.
    hasAiAssistant: aiAssistant.enabled === true,
    hasAiActivityCreation:
      aiAssistant.enabled === true && aiAssistant.activityCreation === true,
    hasAiLessonCreation:
      aiAssistant.enabled === true && aiAssistant.lessonCreation === true,
    aiAssistantMonthlyQuestions: isPositiveInteger(
      aiAssistant.monthlyQuestionsPerUser
    )
      ? aiAssistant.monthlyQuestionsPerUser
      : DEFAULT_AI_ASSISTANT_MONTHLY_QUESTIONS,
    aiAssistantMonthlyTokens: isPositiveInteger(
      modules.aiAssistantMonthlyTokens
    )
      ? modules.aiAssistantMonthlyTokens
      : null,

    // AI correction of dissertative answers (opt-in per institution, defaults
    // off — with it off only the teacher grades an essay)
    hasAiDissertativeCorrection: modules.aiDissertativeCorrection ?? false,

    // Exams (simple boolean, with backwards compatibility for old object format)
    hasExams:
      typeof modules.exams === 'object'
        ? ((modules.exams as { enabled?: boolean }).enabled ?? true)
        : (modules.exams ?? true),

    // Simulations
    hasSimulations: simulations.enabled,
    simulations,
    // Number of questions a generated PROVA has. Anything that is not a
    // positive integer (unset, blank from the backoffice form) reads as the
    // default 10 — mirrors `resolveProvaQuestionsQuantity` on the backend.
    provaQuestions:
      Number.isInteger(simulations.provaQuestions) &&
      simulations.provaQuestions > 0
        ? simulations.provaQuestions
        : DEFAULT_PROVA_QUESTIONS,

    // Performance graphs
    hasPerformanceAulas: performanceGraphs.aulas ?? true,
    hasPerformanceAcessos: performanceGraphs.acessos ?? true,
    hasPerformanceSimulados: performanceGraphs.simulados ?? true,
    hasPerformanceAtividades: performanceGraphs.atividades ?? true,
    hasPerformanceQuestoes: performanceGraphs.questoes ?? true,
    hasPerformanceRanking: performanceGraphs.ranking ?? true,
    performanceGraphs,

    // Reports (support both nested and flat for backwards compatibility)
    hasSimulatedReports:
      reports.simulatedReports ?? modules.simulatedReports ?? true,
    hasSimulatedGenericReports:
      reports.simulatedGenericReports ??
      modules.simulatedGenericReports ??
      false,
    hasActivitiesReports:
      reports.activitiesReports ?? modules.activitiesReports ?? true,
    hasQuestionnairesReports:
      reports.questionnairesReports ?? modules.questionnairesReports ?? false,
    hasLessonsReports: reports.lessonsReports ?? modules.lessonsReports ?? true,
    hasEssayReports: reports.essayReports ?? true,
    reports,

    // Score types (support both nested and flat for backwards compatibility)
    hasSimulatedScoreTri:
      simulatedScore.tri ?? modules.simulatedScoreTri ?? false,
    hasSimulatedScoreAbsoluto:
      simulatedScore.absoluto ?? modules.simulatedScoreAbsoluto ?? false,
    simulatedScore,
  };
};
