import { act, renderHook, waitFor } from '@testing-library/react';
import { usePapoleVideoLibrary } from './usePapoleVideoLibrary';
import type { BaseApiClient } from '../../types/api';
import type { PapoleVideoLibraryFilters } from '../../types/papoleVideos';
import { buildLibraryPage, buildVideoCard } from './papoleVideoLibrary.mock';

const NO_FILTERS: PapoleVideoLibraryFilters = {
  search: '',
  collectionIds: [],
  experienceFields: [],
  bnccCodes: [],
};

const answer = (page: ReturnType<typeof buildLibraryPage>) => ({
  data: { data: page },
});

const clientWith = (get: jest.Mock) => ({ get }) as unknown as BaseApiClient;

describe('usePapoleVideoLibrary', () => {
  it('loads the first page without filters', async () => {
    const page = buildLibraryPage([buildVideoCard()]);
    const get = jest.fn().mockResolvedValue(answer(page));
    const client = clientWith(get);

    const { result } = renderHook(() =>
      usePapoleVideoLibrary(client, NO_FILTERS)
    );

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(get).toHaveBeenCalledWith('/papole-videos/library', {
      params: { page: 1, limit: 24 },
    });
    expect(result.current).toMatchObject({
      items: page.items,
      total: 1,
      facets: page.facets,
      page: 1,
      totalPages: 1,
      error: false,
    });
  });

  it('sends the search trimmed and each filter comma-separated', async () => {
    const get = jest.fn().mockResolvedValue(answer(buildLibraryPage([])));

    const client = clientWith(get);
    renderHook(() =>
      usePapoleVideoLibrary(client, {
        search: '  cores ',
        collectionIds: ['c-1', 'c-2'],
        experienceFields: ['ET'],
        bnccCodes: ['EI03ET02', 'EI03TS02'],
      })
    );

    await waitFor(() =>
      expect(get).toHaveBeenCalledWith('/papole-videos/library', {
        params: {
          page: 1,
          limit: 24,
          search: 'cores',
          collectionIds: 'c-1,c-2',
          experienceFields: 'ET',
          bnccCodes: 'EI03ET02,EI03TS02',
        },
      })
    );
  });

  it('shows another page and counts the pages', async () => {
    const get = jest
      .fn()
      .mockResolvedValueOnce(
        answer(buildLibraryPage([buildVideoCard()], { total: 50 }))
      )
      .mockResolvedValueOnce(
        answer(
          buildLibraryPage([buildVideoCard({ id: 'v-25' })], {
            total: 50,
            page: 2,
          })
        )
      );
    const client = clientWith(get);
    const { result } = renderHook(() =>
      usePapoleVideoLibrary(client, NO_FILTERS)
    );
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.totalPages).toBe(3);

    act(() => result.current.goToPage(2));

    await waitFor(() => expect(result.current.page).toBe(2));
    expect(get).toHaveBeenLastCalledWith('/papole-videos/library', {
      params: { page: 2, limit: 24 },
    });
    expect(result.current.items.map((item) => item.id)).toEqual(['v-25']);
  });

  it('drops the answer to older filters', async () => {
    let answerOld: (value: unknown) => void = () => {};
    const get = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answerOld = resolve;
          })
      )
      .mockResolvedValueOnce(
        answer(buildLibraryPage([buildVideoCard({ id: 'new' })]))
      );
    const client = clientWith(get);
    const { result, rerender } = renderHook(
      ({ filters }) => usePapoleVideoLibrary(client, filters),
      { initialProps: { filters: NO_FILTERS } }
    );

    rerender({ filters: { ...NO_FILTERS, bnccCodes: ['EI03ET02'] } });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      answerOld(answer(buildLibraryPage([buildVideoCard({ id: 'old' })])));
    });

    expect(result.current.items.map((item) => item.id)).toEqual(['new']);
  });

  it('reports a failure and loads again on retry', async () => {
    const get = jest
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce(answer(buildLibraryPage([buildVideoCard()])));
    const client = clientWith(get);
    const { result } = renderHook(() =>
      usePapoleVideoLibrary(client, NO_FILTERS)
    );
    await waitFor(() => expect(result.current.error).toBe(true));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.items).toHaveLength(1));
    expect(result.current.error).toBe(false);
  });
});
