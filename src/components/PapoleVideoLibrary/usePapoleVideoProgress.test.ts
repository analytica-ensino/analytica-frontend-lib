import { act, renderHook, waitFor } from '@testing-library/react';
import type { BaseApiClient } from '../../types/api';
import {
  usePapoleProgressFilterOptions,
  usePapoleProgressStudents,
  usePapoleStudentVideos,
  usePapoleVideoStudents,
} from './usePapoleVideoProgress';
import {
  PROGRESS_FILTER_OPTIONS,
  buildProgressStudentsData,
  buildStudentVideosData,
  buildVideoStudentsData,
} from './papoleVideoLibrary.mock';

const clientWith = (get: jest.Mock) => ({ get }) as unknown as BaseApiClient;

const FIRST_PAGE = { page: 1, limit: 10, search: '' };
const NO_FILTERS = { schoolYearId: null, classId: null };

describe('usePapoleVideoProgress hooks', () => {
  it('reads the filter options of the caller', async () => {
    const get = jest
      .fn()
      .mockResolvedValue({ data: { data: PROGRESS_FILTER_OPTIONS } });
    const client = clientWith(get);

    const { result } = renderHook(() => usePapoleProgressFilterOptions(client));

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(get).toHaveBeenCalledWith('/papole-videos/students/filters', {
      params: {},
    });
    expect(result.current.data).toEqual(PROGRESS_FILTER_OPTIONS);
  });

  it('asks for the students of a video with the page, the search and the filters', async () => {
    const data = buildVideoStudentsData();
    const get = jest.fn().mockResolvedValue({ data: { data } });
    const client = clientWith(get);

    const { result } = renderHook(() =>
      usePapoleVideoStudents(
        client,
        'v-1',
        { page: 2, limit: 20, search: '  ana ' },
        { schoolYearId: 'y-pre2', classId: 'c-pre2a' }
      )
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(get).toHaveBeenCalledWith('/papole-videos/v-1/students', {
      params: {
        page: 2,
        limit: 20,
        search: 'ana',
        schoolYearIds: 'y-pre2',
        classIds: 'c-pre2a',
      },
    });
    expect(result.current.data).toEqual(data);
  });

  it('asks for nothing while there is no video', () => {
    const get = jest.fn();
    const client = clientWith(get);

    const { result } = renderHook(() =>
      usePapoleVideoStudents(client, null, FIRST_PAGE, NO_FILTERS)
    );

    expect(get).not.toHaveBeenCalled();
    expect(result.current.loading).toBe(false);
  });

  it('asks for the overview and for a student', async () => {
    const get = jest.fn((url: string) =>
      Promise.resolve({
        data: {
          data:
            url === '/papole-videos/students'
              ? buildProgressStudentsData()
              : buildStudentVideosData(),
        },
      })
    );
    const client = clientWith(get);

    const overview = renderHook(() =>
      usePapoleProgressStudents(client, FIRST_PAGE, NO_FILTERS)
    );
    const student = renderHook(() => usePapoleStudentVideos(client, 'ui-ana'));

    await waitFor(() => expect(student.result.current.loading).toBe(false));
    await waitFor(() => expect(overview.result.current.loading).toBe(false));
    expect(get).toHaveBeenCalledWith('/papole-videos/students', {
      params: { page: 1, limit: 10 },
    });
    expect(get).toHaveBeenCalledWith('/papole-videos/students/ui-ana', {
      params: {},
    });
    expect(overview.result.current.data).toEqual(buildProgressStudentsData());
    expect(student.result.current.data).toEqual(buildStudentVideosData());
  });

  it('drops the answer to a page no longer asked for', async () => {
    let answerFirst: (value: unknown) => void = () => undefined;
    const second = buildVideoStudentsData([]);
    const get = jest
      .fn()
      .mockReturnValueOnce(
        new Promise((resolve) => {
          answerFirst = resolve;
        })
      )
      .mockResolvedValueOnce({ data: { data: second } });
    const client = clientWith(get);

    const { result, rerender } = renderHook(
      ({ page }) =>
        usePapoleVideoStudents(
          client,
          'v-1',
          { ...FIRST_PAGE, page },
          NO_FILTERS
        ),
      { initialProps: { page: 1 } }
    );
    rerender({ page: 2 });
    await waitFor(() => expect(result.current.data).toEqual(second));

    await act(async () => {
      answerFirst({ data: { data: buildVideoStudentsData() } });
    });

    expect(result.current.data).toEqual(second);
  });

  it('fails and asks again on retry', async () => {
    const data = buildStudentVideosData();
    const get = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce({ data: { data } });
    const client = clientWith(get);

    const { result } = renderHook(() =>
      usePapoleStudentVideos(client, 'ui-ana')
    );
    await waitFor(() => expect(result.current.error).toBe(true));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.data).toEqual(data));
    expect(result.current.error).toBe(false);
  });
});
