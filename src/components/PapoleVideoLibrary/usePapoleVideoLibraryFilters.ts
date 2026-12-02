import { useEffect, useMemo, useState } from 'react';
import type { PapoleVideoLibraryFilters } from '../../types/papoleVideos';

/** How long the search waits for the typing to stop. */
const SEARCH_DEBOUNCE_MS = 300;

/** The filters that take several values. */
export type PapoleVideoFilterKey = Exclude<
  keyof PapoleVideoLibraryFilters,
  'search'
>;

export interface UsePapoleVideoLibraryFiltersReturn {
  /** What is typed in the search box */
  searchInput: string;
  setSearchInput: (value: string) => void;
  collectionIds: string[];
  experienceFields: string[];
  bnccCodes: string[];
  /** Replaces the chosen values of a filter */
  setValues: (key: PapoleVideoFilterKey, values: string[]) => void;
  /** Takes one value out of a filter (an active filter's chip) */
  removeValue: (key: PapoleVideoFilterKey, value: string) => void;
  /** What the library is asked for: the search once typing stops */
  filters: PapoleVideoLibraryFilters;
}

/**
 * The "Filtrar acervo" state of the video library: the collections, the
 * experience fields and the BNCC codes chosen, and a search that only reaches
 * the library once the typing stops.
 *
 * @returns The fields and the filters to load the library with
 */
export const usePapoleVideoLibraryFilters =
  (): UsePapoleVideoLibraryFiltersReturn => {
    const [searchInput, setSearchInput] = useState('');
    const [search, setSearch] = useState('');
    const [chosen, setChosen] = useState<
      Record<PapoleVideoFilterKey, string[]>
    >({ collectionIds: [], experienceFields: [], bnccCodes: [] });

    useEffect(() => {
      const timeout = setTimeout(
        () => setSearch(searchInput),
        SEARCH_DEBOUNCE_MS
      );
      return () => clearTimeout(timeout);
    }, [searchInput]);

    const setValues = (key: PapoleVideoFilterKey, values: string[]) =>
      setChosen((previous) => ({ ...previous, [key]: values }));

    const removeValue = (key: PapoleVideoFilterKey, value: string) =>
      setChosen((previous) => ({
        ...previous,
        [key]: previous[key].filter((item) => item !== value),
      }));

    const filters = useMemo(() => ({ search, ...chosen }), [search, chosen]);

    return {
      searchInput,
      setSearchInput,
      ...chosen,
      setValues,
      removeValue,
      filters,
    };
  };
