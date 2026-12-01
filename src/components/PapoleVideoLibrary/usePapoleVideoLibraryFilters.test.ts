import { act, renderHook } from '@testing-library/react';
import { usePapoleVideoLibraryFilters } from './usePapoleVideoLibraryFilters';

describe('usePapoleVideoLibraryFilters', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('starts with nothing chosen', () => {
    const { result } = renderHook(() => usePapoleVideoLibraryFilters());

    expect(result.current.filters).toEqual({
      search: '',
      collectionIds: [],
      experienceFields: [],
      bnccCodes: [],
    });
  });

  it('only passes the search on once the typing stops', () => {
    const { result } = renderHook(() => usePapoleVideoLibraryFilters());

    act(() => result.current.setSearchInput('cor'));
    expect(result.current.searchInput).toBe('cor');
    expect(result.current.filters.search).toBe('');

    act(() => jest.advanceTimersByTime(300));
    expect(result.current.filters.search).toBe('cor');
  });

  it('replaces the values of one filter without touching the others', () => {
    const { result } = renderHook(() => usePapoleVideoLibraryFilters());

    act(() => result.current.setValues('collectionIds', ['c-1', 'c-2']));
    act(() => result.current.setValues('bnccCodes', ['EI03ET02']));

    expect(result.current.collectionIds).toEqual(['c-1', 'c-2']);
    expect(result.current.filters).toMatchObject({
      collectionIds: ['c-1', 'c-2'],
      experienceFields: [],
      bnccCodes: ['EI03ET02'],
    });
  });

  it('takes one value out of a filter', () => {
    const { result } = renderHook(() => usePapoleVideoLibraryFilters());

    act(() => result.current.setValues('experienceFields', ['ET', 'TS']));
    act(() => result.current.removeValue('experienceFields', 'ET'));

    expect(result.current.experienceFields).toEqual(['TS']);
  });
});
