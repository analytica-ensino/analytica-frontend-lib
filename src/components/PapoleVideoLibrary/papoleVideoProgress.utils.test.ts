import {
  classesOfSchoolYear,
  formatLastAccess,
  formatPlaybackTime,
  formatWatchClock,
  formatWatchHours,
  progressFiltersKey,
  watchStatusLabel,
  watchedTimeLabel,
  withSchoolYear,
} from './papoleVideoProgress.utils';
import { PROGRESS_FILTER_OPTIONS } from './papoleVideoLibrary.mock';

describe('papoleVideoProgress utils', () => {
  describe('watchStatusLabel', () => {
    it('writes each status, with the share for a video in progress', () => {
      expect(
        watchStatusLabel({ status: 'not_started', watchedPercent: 0 })
      ).toBe('Não iniciado');
      expect(
        watchStatusLabel({ status: 'in_progress', watchedPercent: 50 })
      ).toBe('Em andamento • 50%');
      expect(watchStatusLabel({ status: 'watched', watchedPercent: 100 })).toBe(
        'Assistido'
      );
    });
  });

  describe('formatPlaybackTime', () => {
    it.each([
      [0, '0:00'],
      [65, '1:05'],
      [750, '12:30'],
      [3723, '1:02:03'],
      [59.6, '1:00'],
    ])('writes %s s as %s', (seconds, text) => {
      expect(formatPlaybackTime(seconds)).toBe(text);
    });
  });

  describe('watchedTimeLabel', () => {
    it('writes the share watched as a point of the video, over the duration', () => {
      expect(watchedTimeLabel(50, 120)).toBe('1:00 / 2:00');
      expect(watchedTimeLabel(0, 120)).toBe('0:00 / 2:00');
      expect(watchedTimeLabel(100, 180)).toBe('3:00 / 3:00');
    });
  });

  describe('formatWatchClock and formatWatchHours', () => {
    it('writes the minutes as a clock and as hours', () => {
      expect(formatWatchClock(83)).toBe('01:23:00');
      expect(formatWatchClock(0)).toBe('00:00:00');
      expect(formatWatchHours(740)).toBe('12h 20min');
      expect(formatWatchHours(25)).toBe('25min');
    });
  });

  describe('formatLastAccess', () => {
    it('writes the date and the hour, or a dash when never played', () => {
      expect(formatLastAccess('2026-12-01T14:05:00')).toBe(
        '01/12/2026 • 14:05h'
      );
      expect(formatLastAccess(null)).toBe('—');
    });
  });

  describe('classesOfSchoolYear', () => {
    it('offers the classes of the school year, or every one', () => {
      expect(
        classesOfSchoolYear(PROGRESS_FILTER_OPTIONS, 'y-pre2').map(
          (option) => option.id
        )
      ).toEqual(['c-pre2a', 'c-pre2b']);
      expect(classesOfSchoolYear(PROGRESS_FILTER_OPTIONS, null)).toHaveLength(
        3
      );
      expect(classesOfSchoolYear(null, null)).toEqual([]);
    });
  });

  describe('withSchoolYear', () => {
    it('keeps a class of the school year picked', () => {
      expect(
        withSchoolYear(
          PROGRESS_FILTER_OPTIONS,
          { schoolYearId: null, classId: 'c-pre2b' },
          'y-pre2'
        )
      ).toEqual({ schoolYearId: 'y-pre2', classId: 'c-pre2b' });
    });

    it('drops a class of another school year', () => {
      expect(
        withSchoolYear(
          PROGRESS_FILTER_OPTIONS,
          { schoolYearId: 'y-pre2', classId: 'c-pre2b' },
          'y-pre1'
        )
      ).toEqual({ schoolYearId: 'y-pre1', classId: null });
    });
  });

  describe('progressFiltersKey', () => {
    it('changes with the filters', () => {
      expect(progressFiltersKey({ schoolYearId: null, classId: null })).toBe(
        '|'
      );
      expect(
        progressFiltersKey({ schoolYearId: 'y-pre2', classId: 'c-pre2a' })
      ).toBe('y-pre2|c-pre2a');
    });
  });
});
