import { useCallback, useEffect, useRef, useState } from 'react';
import type { BaseApiClient } from '../../types/api';
import type { PapoleVideoDetail } from '../../types/papoleVideos';

export interface UsePapoleVideoDetailReturn {
  video: PapoleVideoDetail | null;
  loading: boolean;
  error: boolean;
  retry: () => void;
}

/**
 * One video of the staff library (`GET /papole-videos/library/:id`), with
 * its player addresses and its Teacher Guide. An answer for a video no longer
 * shown is dropped.
 *
 * @param apiClient - The host's API client
 * @param videoId - The video
 * @returns The video, while it loads or when it failed
 */
export const usePapoleVideoDetail = (
  apiClient: BaseApiClient,
  videoId: string
): UsePapoleVideoDetailReturn => {
  const [video, setVideo] = useState<PapoleVideoDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const requestRef = useRef(0);

  useEffect(() => {
    const request = ++requestRef.current;
    setLoading(true);
    setError(false);
    setVideo(null);
    apiClient
      .get<{ data: PapoleVideoDetail }>(`/papole-videos/library/${videoId}`)
      .then((response) => {
        if (request === requestRef.current) setVideo(response.data.data);
      })
      .catch(() => {
        if (request === requestRef.current) setError(true);
      })
      .finally(() => {
        if (request === requestRef.current) setLoading(false);
      });
  }, [apiClient, videoId, attempt]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  return { video, loading, error, retry };
};
