import { act, renderHook, waitFor } from '@testing-library/react';
import { usePapoleVideoDetail } from './usePapoleVideoDetail';
import type { BaseApiClient } from '../../types/api';
import { buildVideoDetail } from './papoleVideoLibrary.mock';

const clientWith = (get: jest.Mock) => ({ get }) as unknown as BaseApiClient;
const answer = (video: ReturnType<typeof buildVideoDetail>) => ({
  data: { data: video },
});

describe('usePapoleVideoDetail', () => {
  it('loads the video of the staff library', async () => {
    const video = buildVideoDetail();
    const get = jest.fn().mockResolvedValue(answer(video));
    const client = clientWith(get);

    const { result } = renderHook(() => usePapoleVideoDetail(client, 'v-1'));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(get).toHaveBeenCalledWith('/papole-videos/library/v-1');
    expect(result.current.video).toEqual(video);
    expect(result.current.error).toBe(false);
  });

  it('drops the answer for a video no longer shown', async () => {
    let answerFirst: (value: unknown) => void = () => {};
    const second = buildVideoDetail({ id: 'v-2', title: 'A chuva que pinta' });
    const get = jest
      .fn()
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            answerFirst = resolve;
          })
      )
      .mockResolvedValueOnce(answer(second));
    const client = clientWith(get);
    const { result, rerender } = renderHook(
      ({ id }) => usePapoleVideoDetail(client, id),
      { initialProps: { id: 'v-1' } }
    );

    rerender({ id: 'v-2' });
    await waitFor(() => expect(result.current.video?.id).toBe('v-2'));
    await act(async () => {
      answerFirst(answer(buildVideoDetail()));
    });

    expect(result.current.video?.title).toBe('A chuva que pinta');
  });

  it('reports a failure and loads again on retry', async () => {
    const get = jest
      .fn()
      .mockRejectedValueOnce(new Error('404'))
      .mockResolvedValueOnce(answer(buildVideoDetail()));
    const client = clientWith(get);
    const { result } = renderHook(() => usePapoleVideoDetail(client, 'v-1'));
    await waitFor(() => expect(result.current.error).toBe(true));

    act(() => result.current.retry());

    await waitFor(() => expect(result.current.video?.id).toBe('v-1'));
    expect(result.current.error).toBe(false);
    expect(get).toHaveBeenCalledTimes(2);
  });
});
