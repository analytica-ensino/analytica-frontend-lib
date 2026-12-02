import { useCallback, useEffect, useRef, useState } from 'react';
import type { BaseApiClient } from '../../types/api';
import type {
  PapoleVideoCard,
  PapoleVideoLibraryFacets,
  PapoleVideoLibraryFilters,
  PapoleVideoLibraryPage,
} from '../../types/papoleVideos';
import { PAPOLE_VIDEO_LIBRARY_PAGE_SIZE } from './papoleVideoLibrary.utils';

export interface UsePapoleVideoLibraryReturn {
  items: PapoleVideoCard[];
  total: number;
  /** The options of each filter, with their counts; null before the first answer */
  facets: PapoleVideoLibraryFacets | null;
  loading: boolean;
  error: boolean;
  /** The page shown */
  page: number;
  totalPages: number;
  /** Shows another page in place of the videos on screen */
  goToPage: (page: number) => void;
  retry: () => void;
}

/** A filter of several values, as the API takes it: comma-separated. */
const joined = (values: string[]) => values.join(',');

/**
 * The staff video library (`GET /papole-videos/library`): the Papolê videos
 * of the school years the teacher or manager sees, searched and filtered, a
 * page at a time. A change of filters starts over from the first page; an
 * answer to older filters is dropped.
 *
 * @param apiClient - The host's API client
 * @param filters - Search, collections, experience fields and BNCC codes
 * @returns The page of videos, the counts of the filters and the paging
 */
export const usePapoleVideoLibrary = (
  apiClient: BaseApiClient,
  filters: PapoleVideoLibraryFilters
): UsePapoleVideoLibraryReturn => {
  const [items, setItems] = useState<PapoleVideoCard[]>([]);
  const [total, setTotal] = useState(0);
  const [facets, setFacets] = useState<PapoleVideoLibraryFacets | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const requestRef = useRef(0);

  const search = filters.search.trim();
  const collectionIds = joined(filters.collectionIds);
  const experienceFields = joined(filters.experienceFields);
  const bnccCodes = joined(filters.bnccCodes);

  const fetchPage = useCallback(
    async (pageToLoad: number) => {
      const request = ++requestRef.current;
      setLoading(true);
      setError(false);
      try {
        const response = await apiClient.get<{ data: PapoleVideoLibraryPage }>(
          '/papole-videos/library',
          {
            params: {
              page: pageToLoad,
              limit: PAPOLE_VIDEO_LIBRARY_PAGE_SIZE,
              ...(search && { search }),
              ...(collectionIds && { collectionIds }),
              ...(experienceFields && { experienceFields }),
              ...(bnccCodes && { bnccCodes }),
            },
          }
        );
        if (request !== requestRef.current) return;
        const data = response.data.data;
        setItems(data.items);
        setTotal(data.total);
        setFacets(data.facets);
        setPage(pageToLoad);
      } catch {
        if (request === requestRef.current) setError(true);
      } finally {
        if (request === requestRef.current) setLoading(false);
      }
    },
    [apiClient, search, collectionIds, experienceFields, bnccCodes]
  );

  useEffect(() => {
    fetchPage(1);
  }, [fetchPage, attempt]);

  const totalPages = Math.max(
    1,
    Math.ceil(total / PAPOLE_VIDEO_LIBRARY_PAGE_SIZE)
  );
  const goToPage = useCallback(
    (pageToShow: number) => {
      fetchPage(pageToShow);
    },
    [fetchPage]
  );
  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return {
    items,
    total,
    facets,
    loading,
    error,
    page,
    totalPages,
    goToPage,
    retry,
  };
};
