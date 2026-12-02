import type { TeacherGuideData } from '../components/TeacherGuide/types';

/** The collection a Papolê video belongs to. */
export interface PapoleVideoCollection {
  id: string;
  code: string;
  name: string;
}

/** One card of the staff video library (`GET /papole-videos/library`). */
export interface PapoleVideoCard {
  id: string;
  code: string;
  title: string;
  summary: string;
  /** How it was made, e.g. "Animação 2D, gotinhas de tinta" */
  style: string;
  /** e.g. "4 a 5 anos" */
  ageRange: string;
  /** The age group of its BNCC codes (`EI03`); null without them */
  ageGroup: string | null;
  durationSeconds: number;
  coverUrl: string;
  /** Its number in the collection, from 1 */
  episode: number;
  collection: PapoleVideoCollection;
  /** Every BNCC code: primary, then complementary, then transversal */
  bnccCodes: string[];
  experienceFieldCodes: string[];
}

/** One video of the staff library, with the player and the whole guide. */
export interface PapoleVideoDetail extends PapoleVideoCard {
  videoUrl: string;
  /** The HLS master playlist; null until the video is converted */
  videoHlsUrl: string | null;
  bnccPrimaryCodes: string[];
  bnccComplementaryCodes: string[];
  bnccTransversalCodes: string[];
  teacherGuide: TeacherGuideData;
}

/** How many videos fall under each value of each filter. */
export interface PapoleVideoLibraryFacets {
  collections: { id: string; name: string; count: number }[];
  experienceFields: { code: string; count: number }[];
  bnccCodes: { code: string; count: number }[];
}

/** One page of the staff video library. */
export interface PapoleVideoLibraryPage {
  items: PapoleVideoCard[];
  total: number;
  page: number;
  limit: number;
  facets: PapoleVideoLibraryFacets;
}

/** The search and the filters of the staff video library. */
export interface PapoleVideoLibraryFilters {
  search: string;
  collectionIds: string[];
  experienceFields: string[];
  bnccCodes: string[];
}

/**
 * Where a student is in a Papolê video, as the backend records it (VIDEO 11).
 * `in_progress` from the first report, even at 0%: the student opened it.
 */
export const PAPOLE_VIDEO_WATCH_STATUS = {
  NOT_STARTED: 'not_started',
  IN_PROGRESS: 'in_progress',
  WATCHED: 'watched',
} as const;

export type PapoleVideoWatchStatus =
  (typeof PAPOLE_VIDEO_WATCH_STATUS)[keyof typeof PAPOLE_VIDEO_WATCH_STATUS];

/** Where a student is enrolled, as the progress views show it. */
export type PapoleProgressEnrollment = {
  userInstitutionId: string;
  userId: string;
  name: string;
  schoolId: string | null;
  schoolName: string | null;
  classId: string | null;
  className: string | null;
  schoolYearId: string | null;
  schoolYearName: string | null;
};

/** How a student watched one video. Dates are ISO strings. */
export type PapoleVideoWatching = {
  status: PapoleVideoWatchStatus;
  /** How far the student went, 0 to 100; 100 once watched */
  watchedPercent: number;
  watchedAt: string | null;
  /** Time spent watching, a minute per minute of playback */
  timeSpentMinutes: number;
  /** The last minute the player reported; null when never reported */
  lastInteraction: string | null;
};

/** How many students (or videos) are in each status, and the time spent. */
export interface PapoleVideoWatchSummary {
  total: number;
  notStarted: number;
  inProgress: number;
  watched: number;
  timeSpentMinutes: number;
}

/** The pagination of the progress views. */
export interface PapoleProgressPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

/** One student of a video (`GET /papole-videos/:id/students`). */
export type PapoleVideoStudentRow = PapoleProgressEnrollment &
  PapoleVideoWatching;

/** The progress of a video: its students, a page at a time. */
export interface PapoleVideoStudentsData {
  video: { id: string; code: string; title: string; durationSeconds: number };
  summary: PapoleVideoWatchSummary;
  students: PapoleVideoStudentRow[];
  pagination: PapoleProgressPagination;
}

/** One video of a student (`GET /papole-videos/students/:userInstitutionId`). */
export type PapoleStudentVideoRow = PapoleVideoWatching & {
  id: string;
  code: string;
  title: string;
  coverUrl: string;
  durationSeconds: number;
  collection: { id: string; name: string };
};

/** The progress of a student: every video released to them. */
export interface PapoleStudentVideosData {
  student: PapoleProgressEnrollment;
  summary: PapoleVideoWatchSummary;
  videos: PapoleStudentVideoRow[];
}

/** One student of the overview (`GET /papole-videos/students`). */
export type PapoleProgressStudentRow = PapoleProgressEnrollment & {
  watched: number;
  inProgress: number;
  notStarted: number;
  timeSpentMinutes: number;
};

/** The overview of the students of the caller's scope. */
export interface PapoleProgressStudentsData {
  summary: {
    /** Videos watched, adding up every student */
    watchedVideos: number;
    totalStudents: number;
    classCount: number;
    timeSpentMinutes: number;
  };
  students: PapoleProgressStudentRow[];
  pagination: PapoleProgressPagination;
}

/** The school years and classes the caller may filter by. */
export interface PapoleProgressFilterOptions {
  schoolYears: { id: string; name: string }[];
  classes: { id: string; name: string; schoolYearId: string }[];
}

/** The class and school year filters of the progress views. */
export interface PapoleProgressFilters {
  schoolYearId: string | null;
  classId: string | null;
}
