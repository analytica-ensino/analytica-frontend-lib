import { TEACHER_GUIDE_EI01 } from '../TeacherGuide/teacherGuide.mock';
import type {
  PapoleProgressEnrollment,
  PapoleProgressFilterOptions,
  PapoleProgressStudentRow,
  PapoleProgressStudentsData,
  PapoleStudentVideoRow,
  PapoleStudentVideosData,
  PapoleVideoCard,
  PapoleVideoDetail,
  PapoleVideoLibraryPage,
  PapoleVideoStudentRow,
  PapoleVideoStudentsData,
} from '../../types/papoleVideos';

/** The collections of the examples. */
export const GOTINHAS = {
  id: 'c-gotinhas',
  code: 'GOTINHAS',
  name: 'Gotinhas',
};
export const PASSEIOS = {
  id: 'c-passeios',
  code: 'PASSEIOS',
  name: 'Passeios',
};

/**
 * A card of the library, for tests and stories.
 *
 * @param overrides - What differs from the example
 * @returns The card
 */
export const buildVideoCard = (
  overrides: Partial<PapoleVideoCard> = {}
): PapoleVideoCard => ({
  id: 'v-1',
  code: 'EI03-GOT-01',
  title: 'Mistura de cores',
  summary:
    'A Rubi (vermelha), a Mel (amarela) e o Blu (azul) dão as mãos, giram e viram uma cor nova.',
  style: 'Animação 2D, gotinhas de tinta',
  ageRange: '4 a 5 anos',
  ageGroup: 'EI03',
  durationSeconds: 109,
  coverUrl: 'https://cdn.example.com/papole-videos/v-1/capa.jpg',
  episode: 1,
  collection: GOTINHAS,
  bnccCodes: ['EI03ET02', 'EI03TS02'],
  experienceFieldCodes: ['ET', 'TS'],
  ...overrides,
});

/**
 * A video with its player and guide, for tests and stories.
 *
 * @param overrides - What differs from the example
 * @returns The video
 */
export const buildVideoDetail = (
  overrides: Partial<PapoleVideoDetail> = {}
): PapoleVideoDetail => ({
  ...buildVideoCard(),
  videoUrl: 'https://cdn.example.com/papole-videos/v-1/video.mp4',
  videoHlsUrl: null,
  bnccPrimaryCodes: ['EI03ET02'],
  bnccComplementaryCodes: ['EI03TS02'],
  bnccTransversalCodes: [],
  teacherGuide: TEACHER_GUIDE_EI01,
  ...overrides,
});

/**
 * A page of the library with the given cards and counts that match them.
 *
 * @param items - The cards of the page
 * @param overrides - What differs from the example
 * @returns The page
 */
export const buildLibraryPage = (
  items: PapoleVideoCard[],
  overrides: Partial<PapoleVideoLibraryPage> = {}
): PapoleVideoLibraryPage => ({
  items,
  total: items.length,
  page: 1,
  limit: 24,
  facets: {
    collections: [
      { id: GOTINHAS.id, name: GOTINHAS.name, count: 2 },
      { id: PASSEIOS.id, name: PASSEIOS.name, count: 1 },
    ],
    experienceFields: [
      { code: 'CG', count: 1 },
      { code: 'ET', count: 2 },
    ],
    bnccCodes: [
      { code: 'EI01CG01', count: 1 },
      { code: 'EI03ET02', count: 2 },
    ],
  },
  ...overrides,
});

/** The school years and classes of the examples. */
export const PROGRESS_FILTER_OPTIONS: PapoleProgressFilterOptions = {
  schoolYears: [
    { id: 'y-pre1', name: 'Pré I' },
    { id: 'y-pre2', name: 'Pré II' },
  ],
  classes: [
    { id: 'c-pre1a', name: 'Pré I A', schoolYearId: 'y-pre1' },
    { id: 'c-pre2a', name: 'Pré II A', schoolYearId: 'y-pre2' },
    { id: 'c-pre2b', name: 'Pré II B', schoolYearId: 'y-pre2' },
  ],
};

/**
 * Where a student of the examples is enrolled.
 *
 * @param overrides - What differs from the example
 * @returns The enrollment
 */
export const buildEnrollment = (
  overrides: Partial<PapoleProgressEnrollment> = {}
): PapoleProgressEnrollment => ({
  userInstitutionId: 'ui-ana',
  userId: 'u-ana',
  name: 'Ana Beatriz',
  schoolId: 's-1',
  schoolName: 'Escola Municipal Papolê',
  classId: 'c-pre2a',
  className: 'Pré II A',
  schoolYearId: 'y-pre2',
  schoolYearName: 'Pré II',
  ...overrides,
});

/**
 * A student of a video, for tests and stories.
 *
 * @param overrides - What differs from the example
 * @returns The row
 */
export const buildVideoStudentRow = (
  overrides: Partial<PapoleVideoStudentRow> = {}
): PapoleVideoStudentRow => ({
  ...buildEnrollment(),
  status: 'in_progress',
  watchedPercent: 50,
  watchedAt: null,
  timeSpentMinutes: 2,
  lastInteraction: '2026-12-01T13:05:00.000Z',
  ...overrides,
});

/**
 * The progress of a video, for tests and stories.
 *
 * @param students - The students of the page
 * @returns The answer of `GET /papole-videos/:id/students`
 */
export const buildVideoStudentsData = (
  students: PapoleVideoStudentRow[] = [buildVideoStudentRow()]
): PapoleVideoStudentsData => ({
  video: {
    id: 'v-1',
    code: 'EI03-GOT-01',
    title: 'Mistura de cores',
    durationSeconds: 120,
  },
  summary: {
    total: 3,
    notStarted: 1,
    inProgress: 1,
    watched: 1,
    timeSpentMinutes: 83,
  },
  students,
  pagination: {
    page: 1,
    limit: 10,
    total: students.length,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  },
});

/**
 * A video of a student, for tests and stories.
 *
 * @param overrides - What differs from the example
 * @returns The row
 */
export const buildStudentVideoRow = (
  overrides: Partial<PapoleStudentVideoRow> = {}
): PapoleStudentVideoRow => ({
  id: 'v-1',
  code: 'EI03-GOT-01',
  title: 'Mistura de cores',
  coverUrl: 'https://cdn.example.com/v-1/cover.jpg',
  durationSeconds: 180,
  collection: { id: GOTINHAS.id, name: GOTINHAS.name },
  status: 'watched',
  watchedPercent: 100,
  watchedAt: '2026-12-01T13:00:00.000Z',
  timeSpentMinutes: 3,
  lastInteraction: '2026-12-01T13:05:00.000Z',
  ...overrides,
});

/**
 * The progress of a student, for tests and stories.
 *
 * @param videos - The student's videos
 * @returns The answer of `GET /papole-videos/students/:userInstitutionId`
 */
export const buildStudentVideosData = (
  videos: PapoleStudentVideoRow[] = [buildStudentVideoRow()]
): PapoleStudentVideosData => ({
  student: buildEnrollment(),
  summary: {
    total: videos.length,
    notStarted: videos.filter((video) => video.status === 'not_started').length,
    inProgress: videos.filter((video) => video.status === 'in_progress').length,
    watched: videos.filter((video) => video.status === 'watched').length,
    timeSpentMinutes: videos.reduce(
      (total, video) => total + video.timeSpentMinutes,
      0
    ),
  },
  videos,
});

/**
 * A student of the overview, for tests and stories.
 *
 * @param overrides - What differs from the example
 * @returns The row
 */
export const buildProgressStudentRow = (
  overrides: Partial<PapoleProgressStudentRow> = {}
): PapoleProgressStudentRow => ({
  ...buildEnrollment(),
  watched: 3,
  inProgress: 1,
  notStarted: 2,
  timeSpentMinutes: 12,
  ...overrides,
});

/**
 * The overview of the students, for tests and stories.
 *
 * @param students - The students of the page
 * @returns The answer of `GET /papole-videos/students`
 */
export const buildProgressStudentsData = (
  students: PapoleProgressStudentRow[] = [buildProgressStudentRow()]
): PapoleProgressStudentsData => ({
  summary: {
    watchedVideos: 100,
    totalStudents: 200,
    classCount: 30,
    timeSpentMinutes: 740,
  },
  students,
  pagination: {
    page: 1,
    limit: 10,
    total: students.length,
    totalPages: 1,
    hasNext: false,
    hasPrev: false,
  },
});
