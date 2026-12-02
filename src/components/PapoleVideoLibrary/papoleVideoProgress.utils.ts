import {
  formatClock,
  formatDateTime,
  formatHoursMinutes,
} from '../EnemMoment/utils';
import {
  PAPOLE_VIDEO_WATCH_STATUS,
  type PapoleProgressFilterOptions,
  type PapoleProgressFilters,
  type PapoleVideoWatching,
  type PapoleVideoWatchStatus,
} from '../../types/papoleVideos';

/** Page sizes the progress tables offer; the API takes up to 100. */
export const PAPOLE_PROGRESS_PAGE_SIZES = [10, 20, 50, 100];

/** No school year and no class: every student of the caller's scope. */
export const NO_PROGRESS_FILTERS: PapoleProgressFilters = {
  schoolYearId: null,
  classId: null,
};

/** The badge of each status: its color in the lib's Badge. */
export const WATCH_STATUS_BADGE_ACTION: Record<
  PapoleVideoWatchStatus,
  'error' | 'orange' | 'success'
> = {
  [PAPOLE_VIDEO_WATCH_STATUS.NOT_STARTED]: 'error',
  [PAPOLE_VIDEO_WATCH_STATUS.IN_PROGRESS]: 'orange',
  [PAPOLE_VIDEO_WATCH_STATUS.WATCHED]: 'success',
};

/**
 * The text of a status badge, with the share for a video in progress.
 *
 * @param watching - The status and the share watched
 * @returns e.g. "Não iniciado", "Em andamento • 50%", "Assistido"
 */
export const watchStatusLabel = (
  watching: Pick<PapoleVideoWatching, 'status' | 'watchedPercent'>
): string => {
  switch (watching.status) {
    case PAPOLE_VIDEO_WATCH_STATUS.NOT_STARTED:
      return 'Não iniciado';
    case PAPOLE_VIDEO_WATCH_STATUS.IN_PROGRESS:
      return `Em andamento • ${watching.watchedPercent}%`;
    case PAPOLE_VIDEO_WATCH_STATUS.WATCHED:
      return 'Assistido';
  }
};

/**
 * A point of a video as the player writes it.
 *
 * @param seconds - Whole seconds
 * @returns e.g. "0:00", "1:05", "12:30", "1:02:03"
 */
export const formatPlaybackTime = (seconds: number): string => {
  const total = Math.max(0, Math.round(seconds));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const rest = String(total % 60).padStart(2, '0');
  if (hours > 0) {
    return `${hours}:${String(minutes).padStart(2, '0')}:${rest}`;
  }
  return `${minutes}:${rest}`;
};

/**
 * How much of the video the student watched, over its duration: the share
 * watched, as a point of the video. A watched video shows the whole duration.
 *
 * @param watchedPercent - The share watched, 0 to 100
 * @param durationSeconds - The video duration
 * @returns e.g. "1:00 / 2:00"
 */
export const watchedTimeLabel = (
  watchedPercent: number,
  durationSeconds: number
): string =>
  `${formatPlaybackTime((watchedPercent * durationSeconds) / 100)} / ${formatPlaybackTime(durationSeconds)}`;

/**
 * Time spent watching as a clock. The time is recorded a minute at a time,
 * so the seconds are always zero.
 *
 * @param minutes - Whole minutes
 * @returns e.g. "01:23:00"
 */
export const formatWatchClock = (minutes: number): string =>
  formatClock(minutes * 60);

/**
 * Time spent watching as the page cards write it.
 *
 * @param minutes - Whole minutes
 * @returns e.g. "12h 20min", "25min", "0s"
 */
export const formatWatchHours = (minutes: number): string =>
  formatHoursMinutes(minutes * 60);

/**
 * The last access, as the progress tables write it.
 *
 * @param iso - The last interaction; null when the student never played it
 * @returns e.g. "24/09/2026 • 14:05h", or "—"
 */
export const formatLastAccess = (iso: string | null): string =>
  formatDateTime(iso);

/**
 * The classes the class select offers: those of the selected school year, or
 * every one when no school year is selected.
 *
 * @param options - The school years and classes of the caller's scope
 * @param schoolYearId - The selected school year
 * @returns The classes to offer
 */
export const classesOfSchoolYear = (
  options: PapoleProgressFilterOptions | null,
  schoolYearId: string | null
): PapoleProgressFilterOptions['classes'] =>
  (options?.classes ?? []).filter(
    (option) => !schoolYearId || option.schoolYearId === schoolYearId
  );

/**
 * The filters after a school year is picked: a class of another school year
 * no longer applies.
 *
 * @param options - The school years and classes of the caller's scope
 * @param filters - The filters before
 * @param schoolYearId - The school year picked; null for every one
 * @returns The filters after
 */
export const withSchoolYear = (
  options: PapoleProgressFilterOptions | null,
  filters: PapoleProgressFilters,
  schoolYearId: string | null
): PapoleProgressFilters => {
  const classStillFits =
    filters.classId !== null &&
    classesOfSchoolYear(options, schoolYearId).some(
      (option) => option.id === filters.classId
    );
  return { schoolYearId, classId: classStillFits ? filters.classId : null };
};

/** A key that changes with the filters, to start a table over from page 1. */
export const progressFiltersKey = (filters: PapoleProgressFilters): string =>
  `${filters.schoolYearId ?? ''}|${filters.classId ?? ''}`;
