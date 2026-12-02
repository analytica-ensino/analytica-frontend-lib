import { useCallback, useEffect, useRef, useState } from 'react';
import type { BaseApiClient } from '../../types/api';
import type {
  PapoleProgressFilterOptions,
  PapoleProgressFilters,
  PapoleProgressStudentsData,
  PapoleStudentVideosData,
  PapoleVideoStudentsData,
} from '../../types/papoleVideos';

/** A page of a progress table, as the table asks for it. */
export interface PapoleProgressQuery {
  page: number;
  limit: number;
  search: string;
}

export interface UsePapoleProgressReturn<T> {
  data: T | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
}

/**
 * The class and school year filters as the API takes them: one id each, in
 * the comma-separated lists of the progress routes. Absent means every one.
 *
 * @param filters - The selected school year and class
 * @returns The query params
 */
export const progressFilterParams = (filters: PapoleProgressFilters) => ({
  ...(filters.schoolYearId && { schoolYearIds: filters.schoolYearId }),
  ...(filters.classId && { classIds: filters.classId }),
});

/**
 * One GET of the progress views, kept to the latest request: an answer to an
 * older one (other filters, another page, another video) is dropped.
 *
 * @param apiClient - The host's API client
 * @param url - The route; null to wait (nothing is requested)
 * @param params - The query params, serialized into the effect's key
 * @returns The answer, while it loads or when it failed
 */
const useProgressRequest = <T>(
  apiClient: BaseApiClient,
  url: string | null,
  params: Record<string, string | number>
): UsePapoleProgressReturn<T> => {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(url !== null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const requestRef = useRef(0);
  const paramsKey = JSON.stringify(params);

  useEffect(() => {
    if (url === null) return;
    const request = ++requestRef.current;
    setLoading(true);
    setError(false);
    apiClient
      .get<{ data: T }>(url, { params: JSON.parse(paramsKey) })
      .then((response) => {
        if (request === requestRef.current) setData(response.data.data);
      })
      .catch(() => {
        if (request === requestRef.current) setError(true);
      })
      .finally(() => {
        if (request === requestRef.current) setLoading(false);
      });
  }, [apiClient, url, paramsKey, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return { data, loading, error, retry };
};

/** The query params of a progress table: the page, the search and the filters. */
const tableParams = (
  query: PapoleProgressQuery,
  filters: PapoleProgressFilters
) => ({
  page: query.page,
  limit: query.limit,
  ...(query.search.trim() && { search: query.search.trim() }),
  ...progressFilterParams(filters),
});

/**
 * The school years and classes the teacher or manager may filter by
 * (`GET /papole-videos/students/filters`).
 *
 * @param apiClient - The host's API client
 * @returns The options
 */
export const usePapoleProgressFilterOptions = (apiClient: BaseApiClient) =>
  useProgressRequest<PapoleProgressFilterOptions>(
    apiClient,
    '/papole-videos/students/filters',
    {}
  );

/**
 * The students of the caller's scope and how they watched one video
 * (`GET /papole-videos/:id/students`), a page at a time.
 *
 * @param apiClient - The host's API client
 * @param videoId - The video; null while the modal is closed
 * @param query - The page and the search
 * @param filters - The school year and class
 * @returns The video, the summary and the page
 */
export const usePapoleVideoStudents = (
  apiClient: BaseApiClient,
  videoId: string | null,
  query: PapoleProgressQuery,
  filters: PapoleProgressFilters
) =>
  useProgressRequest<PapoleVideoStudentsData>(
    apiClient,
    videoId ? `/papole-videos/${videoId}/students` : null,
    tableParams(query, filters)
  );

/**
 * Every student of the caller's scope, with how many videos they watched
 * (`GET /papole-videos/students`), a page at a time.
 *
 * @param apiClient - The host's API client
 * @param query - The page and the search
 * @param filters - The school year and class
 * @returns The cards and the page
 */
export const usePapoleProgressStudents = (
  apiClient: BaseApiClient,
  query: PapoleProgressQuery,
  filters: PapoleProgressFilters
) =>
  useProgressRequest<PapoleProgressStudentsData>(
    apiClient,
    '/papole-videos/students',
    tableParams(query, filters)
  );

/**
 * Every video released to one student, with how they watched it
 * (`GET /papole-videos/students/:userInstitutionId`).
 *
 * @param apiClient - The host's API client
 * @param userInstitutionId - The student; null while the modal is closed
 * @returns The student, the summary and the videos
 */
export const usePapoleStudentVideos = (
  apiClient: BaseApiClient,
  userInstitutionId: string | null
) =>
  useProgressRequest<PapoleStudentVideosData>(
    apiClient,
    userInstitutionId ? `/papole-videos/students/${userInstitutionId}` : null,
    {}
  );
