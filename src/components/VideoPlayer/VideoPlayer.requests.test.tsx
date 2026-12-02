import { act, render } from '@testing-library/react';
import '@testing-library/jest-dom';
import VideoPlayer from './VideoPlayer';

const getVideo = (container: HTMLElement) =>
  container.querySelector('video') as HTMLVideoElement;

/**
 * The page asks the player to play from a moment (a scene of a Teacher
 * Guide) or to go fullscreen (the classroom mode). Each request is applied
 * once, when it changes; the one the player mounts with is not.
 */
describe('VideoPlayer: seek and fullscreen requests', () => {
  let play: jest.SpyInstance;
  let paused: jest.SpyInstance;
  let requestFullscreen: jest.Mock;

  beforeEach(() => {
    localStorage.clear();
    play = jest
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockResolvedValue(undefined);
    paused = jest
      .spyOn(HTMLMediaElement.prototype, 'paused', 'get')
      .mockReturnValue(true);
    jest
      .spyOn(HTMLMediaElement.prototype, 'duration', 'get')
      .mockReturnValue(220);
    requestFullscreen = jest.fn().mockResolvedValue(undefined);
    Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
      configurable: true,
      value: requestFullscreen,
    });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    Reflect.deleteProperty(HTMLElement.prototype, 'requestFullscreen');
  });

  describe('seekRequest', () => {
    it('plays from the asked second on a new request', () => {
      const { container, rerender } = render(
        <VideoPlayer src="a.mp4" autoSave={false} />
      );

      rerender(
        <VideoPlayer
          src="a.mp4"
          autoSave={false}
          seekRequest={{ seconds: 74, id: 1 }}
        />
      );

      expect(getVideo(container).currentTime).toBe(74);
      expect(play).toHaveBeenCalledTimes(1);
    });

    it('asks for the same second again with a new id', () => {
      const { container, rerender } = render(
        <VideoPlayer
          src="a.mp4"
          autoSave={false}
          seekRequest={{ seconds: 0, id: 0 }}
        />
      );
      const video = getVideo(container);

      rerender(
        <VideoPlayer
          src="a.mp4"
          autoSave={false}
          seekRequest={{ seconds: 36, id: 1 }}
        />
      );
      video.currentTime = 90;
      rerender(
        <VideoPlayer
          src="a.mp4"
          autoSave={false}
          seekRequest={{ seconds: 36, id: 2 }}
        />
      );

      expect(video.currentTime).toBe(36);
      expect(play).toHaveBeenCalledTimes(2);
    });

    it('does not apply the request it mounts with, nor the same one twice', () => {
      const request = { seconds: 74, id: 1 };
      const { container, rerender } = render(
        <VideoPlayer src="a.mp4" autoSave={false} seekRequest={request} />
      );

      rerender(
        <VideoPlayer
          src="a.mp4"
          autoSave={false}
          seekRequest={{ ...request }}
        />
      );

      expect(getVideo(container).currentTime).toBe(0);
      expect(play).not.toHaveBeenCalled();
    });

    it('only moves a video that is already playing', () => {
      paused.mockReturnValue(false);
      const { container, rerender } = render(
        <VideoPlayer src="a.mp4" autoSave={false} />
      );

      rerender(
        <VideoPlayer
          src="a.mp4"
          autoSave={false}
          seekRequest={{ seconds: 14, id: 1 }}
        />
      );

      expect(getVideo(container).currentTime).toBe(14);
      expect(play).not.toHaveBeenCalled();
    });
  });

  describe('fullscreenRequest', () => {
    it('goes fullscreen on the player and plays on a new request', () => {
      const { container, rerender } = render(
        <VideoPlayer src="a.mp4" autoSave={false} fullscreenRequest={0} />
      );

      rerender(
        <VideoPlayer src="a.mp4" autoSave={false} fullscreenRequest={1} />
      );

      expect(requestFullscreen).toHaveBeenCalledTimes(1);
      expect(requestFullscreen.mock.contexts[0]).toBe(
        getVideo(container).parentElement
      );
      expect(play).toHaveBeenCalledTimes(1);
    });

    it('only plays when the player is already fullscreen', async () => {
      const { container, rerender } = render(
        <VideoPlayer src="a.mp4" autoSave={false} fullscreenRequest={0} />
      );
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        get: () => getVideo(container).parentElement,
      });
      await act(async () => {
        document.dispatchEvent(new Event('fullscreenchange'));
      });

      rerender(
        <VideoPlayer src="a.mp4" autoSave={false} fullscreenRequest={1} />
      );

      expect(requestFullscreen).not.toHaveBeenCalled();
      expect(play).toHaveBeenCalledTimes(1);
      Reflect.deleteProperty(document, 'fullscreenElement');
    });

    it('does nothing on mount nor when the request stays the same', () => {
      const { rerender } = render(
        <VideoPlayer src="a.mp4" autoSave={false} fullscreenRequest={3} />
      );

      rerender(
        <VideoPlayer src="a.mp4" autoSave={false} fullscreenRequest={3} />
      );

      expect(requestFullscreen).not.toHaveBeenCalled();
      expect(play).not.toHaveBeenCalled();
    });
  });
});
