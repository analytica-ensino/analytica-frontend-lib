/**
 * Visibility state of a single module/feature.
 * - ENABLED: shown and functional
 * - COMING_SOON: shown but disabled, with an "Em breve" badge
 * - HIDDEN: not shown at all
 */
export type FeatureVisibility = 'ENABLED' | 'COMING_SOON' | 'HIDDEN';

/**
 * Per-institution configuration of the Simulados module.
 * `enabled` is the master toggle (gates the whole module/menu); the remaining
 * keys map 1:1 to each simulado type's `backgroundColor` (the card catalog).
 */
export interface SimulationsConfig {
  enabled: boolean;
  enem: FeatureVisibility;
  prova: FeatureVisibility;
  simuladao: FeatureVisibility;
  vestibular: FeatureVisibility;
  /**
   * How many questions a PROVA is generated with. Configuration, not
   * visibility — an institution that leaves it unset keeps the default 10.
   */
  provaQuestions: number;
}

/**
 * Per-institution and per-profile configuration of the AI assistant
 * (AE-3357), for teachers and managers. The institution's monthly token cap is
 * not here but in the flat `aiAssistantMonthlyTokens`: each profile's row
 * carries this whole block, and a cap inside it would vary by profile.
 */
export interface AiAssistantConfig {
  /** Whether the assistant is on. Off by default (opt-in) */
  enabled: boolean;
  /** Questions each person may ask a month (São Paulo calendar) */
  monthlyQuestionsPerUser: number;
  /**
   * Whether the assistant also opens in "Criar atividade" (AE-3406). Only
   * counts with `enabled`; off by default (opt-in per profile). Optional so a
   * configuration written before the key still compiles: missing reads as off
   */
  activityCreation?: boolean;
  /**
   * Whether the assistant also opens in "Criar aula" (AE-3439). Only counts
   * with `enabled` and does not depend on `activityCreation`; off by default
   * (opt-in per profile). Optional for the same reason: missing reads as off
   */
  lessonCreation?: boolean;
}

/**
 * Configuration for Performance screen graphs
 */
export interface PerformanceGraphsConfig {
  aulas: boolean; // Lessons graph
  acessos: boolean; // Access graph
  simulados: boolean; // Simulations graph
  atividades: boolean; // Activities graph
  questoes: boolean; // Questions graph
  ranking: boolean; // Ranking graph
}

/**
 * Configuration for Reports
 */
/**
 * "Relatório Momento ENEM" — the one report type that is not a plain toggle.
 *
 * The report is always *about* specific in-classroom ENEM exams, so switching it on is not
 * enough: `examIds` names which ones it covers. The backoffice only offers exams belonging
 * to the institution being edited, and the backend refuses to store any other.
 *
 * `active: true` with an empty `examIds` is a report with nothing to show; the backoffice
 * refuses to save that combination.
 */
export interface EnemMomentReportConfig {
  active: boolean;
  /** In-classroom ENEM exam IDs, in the order the backoffice arranged them. */
  examIds: string[];
  /**
   * Of `examIds`, the ones whose result the students may already see. Empty by default,
   * and empty blocks everyone: the exam is corrected on submission, so an early release
   * hands the score to whoever sat it before the rest of the network. `active` is about
   * the manager's report; this is about the student's own screen.
   */
  releasedExamIds: string[];
  /**
   * Whether the students may simulate SISU with their Momento ENEM scores (the
   * "Simulador SISU do Momento ENEM"). Off by default and separate from the `simulator`
   * module, the manual calculator where the student types the scores.
   */
  sisuSimulator: boolean;
}

export interface ReportsConfig {
  simulatedReports: boolean; // Simulados Enem (existing)
  simulatedGenericReports: boolean; // Simulados (new version)
  activitiesReports: boolean;
  questionnairesReports: boolean; // Questionários
  lessonsReports: boolean;
  essayReports: boolean;
  enemMoment: EnemMomentReportConfig; // Relatório Momento ENEM
}

/**
 * Score display options for simulations
 */
export interface SimulatedScoreConfig {
  tri: boolean;
  absoluto: boolean;
}

/**
 * Default simulados configuration - module on, all types enabled
 */
export const DEFAULT_PROVA_QUESTIONS = 10;

export const DEFAULT_SIMULATIONS: SimulationsConfig = {
  enabled: true,
  enem: 'ENABLED',
  prova: 'ENABLED',
  simuladao: 'ENABLED',
  vestibular: 'ENABLED',
  provaQuestions: DEFAULT_PROVA_QUESTIONS,
};

/**
 * Questions per person per month when the institution sets no number
 * (mirrors `AI_ASSISTANT_DEFAULT_MONTHLY_QUESTIONS` on the backend)
 */
export const DEFAULT_AI_ASSISTANT_MONTHLY_QUESTIONS = 100;

/**
 * Default AI assistant configuration - off, with the default question limit
 * and without the "Criar atividade" and "Criar aula" assistants
 */
export const DEFAULT_AI_ASSISTANT: AiAssistantConfig = {
  enabled: false,
  monthlyQuestionsPerUser: DEFAULT_AI_ASSISTANT_MONTHLY_QUESTIONS,
  activityCreation: false,
  lessonCreation: false,
};

/**
 * Default exams configuration
 */
export const DEFAULT_EXAMS: boolean = true;

/**
 * Default performance graphs configuration
 */
export const DEFAULT_PERFORMANCE_GRAPHS: PerformanceGraphsConfig = {
  aulas: true,
  acessos: true,
  simulados: true,
  atividades: true,
  questoes: true,
  ranking: true,
};

/**
 * Default reports configuration
 */
export const DEFAULT_ENEM_MOMENT_REPORT: EnemMomentReportConfig = {
  active: false,
  examIds: [],
  releasedExamIds: [],
  sisuSimulator: false,
};

export const DEFAULT_REPORTS: ReportsConfig = {
  simulatedReports: true,
  simulatedGenericReports: false, // New reports default to disabled
  activitiesReports: true,
  questionnairesReports: false, // New reports default to disabled
  lessonsReports: true,
  essayReports: true,
  enemMoment: DEFAULT_ENEM_MOMENT_REPORT, // New reports default to disabled
};

/**
 * Default simulated score configuration
 */
export const DEFAULT_SIMULATED_SCORE: SimulatedScoreConfig = {
  tri: true,
  absoluto: true,
};

/**
 * Utility type that recursively makes all properties optional.
 * Used for API payloads and test data where only a subset of fields are provided.
 */
export type DeepPartial<T> = T extends object
  ? { [P in keyof T]?: DeepPartial<T[P]> }
  : T;

/**
 * Complete modules configuration interface
 * All modules that can be controlled via feature flags
 */
export interface ModulesConfig {
  // Core modules
  simulator: boolean;
  essay: boolean;
  forum: boolean;
  support: boolean;
  chat: boolean;
  recommendedLessons: boolean;
  activities: boolean;
  questionBanks: boolean;
  comparator: boolean;
  performance: boolean;
  dashboard: boolean;
  lessons: boolean;

  /**
   * Printed kits — an entitlement of the top commercial plan, with no screen of
   * its own yet. Unlike every other key it defaults to `false`: it is granted by
   * a plan, never inherited from a permissive institution default.
   */
  printedKits: boolean;

  // Tutorial menu link (off by default; also needs a non-empty tutorialUrl)
  tutorial: boolean;
  tutorialUrl: string;

  /**
   * Reading-fluency mode (opt-in per institution, off by default).
   * When `true`, the platform switches to the reading-fluency-only experience:
   * the professor app hides the navigation menu and exposes only the
   * "Teste de fluência" page. Consumed via `useModules().hasReadingFluency`.
   */
  readingFluency: boolean;

  /**
   * AI correction of dissertative answers.
   *
   * When `true`, an answered DISSERTATIVA is corrected by the AI as soon as the
   * student submits — verdict plus feedback — and the teacher's role becomes
   * reviewing that correction instead of producing it. When `false`, every
   * dissertativa waits for a teacher, which is the behaviour that predates the
   * feature.
   */
  aiDissertativeCorrection: boolean;

  /**
   * ENEM simulation taken in the classroom (opt-in per institution, off by
   * default). When `true`, the student panel shows the exam card whenever the
   * backoffice has an active exam for the institution. Consumed via
   * `useModules().hasEnemClassroom`.
   */
  enemClassroom: boolean;

  /**
   * "Guia do Vestiba" video playlist (opt-in per institution, off by default).
   * When `true`, the student menu shows the playlist the backoffice curates
   * for the institution. Consumed via `useModules().hasVestibaGuide`.
   */
  vestibaGuide: boolean;

  /**
   * Lesson playlists and favorites (opt-in per institution, off by default,
   * student only). Consumed via `useModules().hasLessonFavorites`.
   */
  lessonFavorites: boolean;

  /**
   * Picture-in-picture on the lesson player (opt-in per institution, off by
   * default). When `true`, the player shows the PiP button and stops pausing
   * the video when the tab loses focus. Consumed via
   * `useModules().hasLessonPictureInPicture`.
   */
  lessonPictureInPicture: boolean;

  /**
   * Way back to the MP4 on the lesson player, without a deploy (off by
   * default). Off, a lesson whose `urlVideoHls` is filled plays its HLS master,
   * with the quality menu; on, every lesson plays its MP4 (`urlVideo`) as it
   * did before HLS, with no quality menu. Only a real `true` switches it on: a
   * missing key (an older backend, an older persisted state) reads as off.
   * Consumed via `useModules().hasLessonVideoMp4Only` and by the lesson players
   * of the lib (`useLessonVideoHlsSrc`).
   */
  lessonVideoMp4Only: boolean;

  /**
   * Authored ebooks (opt-in per institution, off by default; a B2C student
   * gets it from the plan). Gates the library, the reader, ebooks attached to
   * activities and recommended lessons, and the ebook reports, for every
   * profile. Only a real `true` switches it on: a missing key (an older
   * backend, an older persisted state) reads as off. Consumed via
   * `useModules().hasEbooks`.
   */
  ebooks: boolean;

  /**
   * Action plans (AE-3355; opt-in per institution, off by default): teachers
   * and managers turn a report, ranking or result into a plan with a
   * responsible, a deadline and a status. Web only, for teachers and
   * managers. Only a real `true` switches it on: a missing key (an older
   * backend, an older persisted state) reads as off. Consumed via
   * `useModules().hasActionPlans`.
   */
  actionPlans: boolean;

  /**
   * Papolê video library (AE-3371; opt-in per institution, off by default):
   * animations for Early Childhood, played by the students and, with the
   * Teacher Guide, by teachers and managers. Only inside the Papolê: the
   * backend answers it off for an institution outside the READING_FLUENCY
   * content variant, whatever the flag says. Only a real `true` switches it
   * on: a missing key (an older backend, an older persisted state) reads as
   * off. Consumed via `useModules().hasPapoleVideos`.
   */
  papoleVideos: boolean;

  /**
   * Tokens the whole institution may spend on the AI assistant a month, all
   * profiles together (AE-3357); null means no cap. Institution-wide only,
   * kept out of `aiAssistant` so no profile carries its own. Consumed via
   * `useModules().aiAssistantMonthlyTokens`.
   */
  aiAssistantMonthlyTokens: number | null;

  // Nested configurations
  /**
   * AI assistant for teachers and managers (AE-3354; opt-in per institution
   * and profile, web only). Consumed via `useModules().hasAiAssistant` and
   * `useModules().aiAssistantMonthlyQuestions`.
   */
  aiAssistant: AiAssistantConfig;
  exams: boolean;
  simulations: SimulationsConfig;
  performanceGraphs: PerformanceGraphsConfig;
  reports: ReportsConfig;
  simulatedScore: SimulatedScoreConfig;

  // Legacy flat fields (for backwards compatibility)
  simulatedReports: boolean;
  simulatedGenericReports: boolean;
  activitiesReports: boolean;
  questionnairesReports: boolean;
  lessonsReports: boolean;
  essayReports: boolean;
  simulatedScoreTri: boolean;
  simulatedScoreAbsoluto: boolean;
}

/**
 * Default modules configuration - all enabled (permissive default pattern)
 */
export const DEFAULT_MODULES: ModulesConfig = {
  // Core modules
  simulator: true,
  essay: true,
  forum: true,
  support: true,
  chat: true,
  recommendedLessons: true,
  activities: true,
  questionBanks: true,
  comparator: true,
  performance: true,
  dashboard: true,
  lessons: true,

  // Granted by a commercial plan only — see the interface
  printedKits: false,

  // Tutorial off by default (opt-in per institution, requires a url)
  tutorial: false,
  tutorialUrl: '',

  // Reading-fluency mode off by default (opt-in per institution)
  readingFluency: false,

  // AI correction of dissertativas off by default (opt-in per institution)
  aiDissertativeCorrection: false,

  // In-classroom ENEM simulation off by default (opt-in per institution)
  enemClassroom: false,

  // "Guia do Vestiba" playlist off by default (opt-in per institution)
  vestibaGuide: false,

  // Lesson playlists/favorites and picture-in-picture off by default
  // (opt-in per institution)
  lessonFavorites: false,
  lessonPictureInPicture: false,

  // Lesson videos play their HLS when they have one; `true` forces the MP4
  lessonVideoMp4Only: false,

  // Authored ebooks off by default (opt-in per institution)
  ebooks: false,

  // Action plans off by default (opt-in per institution)
  actionPlans: false,

  // Papolê videos off by default (opt-in per institution, Papolê only)
  papoleVideos: false,

  // No monthly token cap for the AI assistant unless the institution sets one
  aiAssistantMonthlyTokens: null,

  // Nested configurations
  aiAssistant: DEFAULT_AI_ASSISTANT,
  exams: DEFAULT_EXAMS,
  simulations: DEFAULT_SIMULATIONS,
  performanceGraphs: DEFAULT_PERFORMANCE_GRAPHS,
  reports: DEFAULT_REPORTS,
  simulatedScore: DEFAULT_SIMULATED_SCORE,

  // Legacy flat fields (for backwards compatibility)
  simulatedReports: true,
  simulatedGenericReports: false,
  activitiesReports: true,
  questionnairesReports: false,
  lessonsReports: true,
  essayReports: true,
  simulatedScoreTri: true,
  simulatedScoreAbsoluto: true,
};

/**
 * Deep merge a partial config onto defaults.
 * Handles nested objects (aiAssistant, simulations, performanceGraphs, reports,
 * simulatedScore).
 */
export const mergeModulesConfig = (
  version?: DeepPartial<ModulesConfig> | null
): ModulesConfig => {
  const v = version ?? {};
  return {
    ...DEFAULT_MODULES,
    ...v,
    // exams is now a simple boolean, use default if not provided
    exams: v.exams ?? DEFAULT_EXAMS,
    aiAssistant: { ...DEFAULT_AI_ASSISTANT, ...v.aiAssistant },
    simulations: { ...DEFAULT_SIMULATIONS, ...v.simulations },
    performanceGraphs: {
      ...DEFAULT_PERFORMANCE_GRAPHS,
      ...v.performanceGraphs,
    },
    reports: {
      ...DEFAULT_REPORTS,
      ...v.reports,
      // One level deeper than its siblings: enemMoment is an object, so a stored
      // row carrying only `{ active: true }` would otherwise arrive without the
      // arrays every consumer iterates.
      enemMoment: {
        ...DEFAULT_ENEM_MOMENT_REPORT,
        ...v.reports?.enemMoment,
        examIds: v.reports?.enemMoment?.examIds
          ? [...(v.reports.enemMoment.examIds as string[])]
          : [],
        releasedExamIds: v.reports?.enemMoment?.releasedExamIds
          ? [...(v.reports.enemMoment.releasedExamIds as string[])]
          : [],
        // Only a real `true` turns it on (not "true" or 1 from a hand-edited row).
        sisuSimulator: v.reports?.enemMoment?.sisuSimulator === true,
      },
    },
    simulatedScore: { ...DEFAULT_SIMULATED_SCORE, ...v.simulatedScore },
  };
};

/**
 * Whether the lesson player must ignore HLS and play the MP4
 * (`lessonVideoMp4Only`).
 *
 * Strict on purpose: only a real `true` switches HLS off. A missing key — a
 * backend that does not know it yet, a state persisted before it existed —
 * reads as off, so the default is always "HLS when the lesson has it".
 *
 * @param modules - Modules configuration, possibly partial or not loaded
 * @returns True when the lesson player must play the MP4 only
 */
export const isLessonVideoMp4Only = (
  modules?: Partial<Pick<ModulesConfig, 'lessonVideoMp4Only'>> | null
): boolean => modules?.lessonVideoMp4Only === true;
