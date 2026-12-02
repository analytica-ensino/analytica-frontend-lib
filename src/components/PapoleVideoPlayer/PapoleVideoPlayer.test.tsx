import {
  act,
  createEvent,
  fireEvent,
  render,
  screen,
} from '@testing-library/react';
import '@testing-library/jest-dom';
import {
  PAPOLE_CONTROLS_HIDE_DELAY_MS,
  PapoleVideoPlayer,
  formatPapoleTime,
} from './PapoleVideoPlayer';

const mockIsSwitchingSource = jest.fn(() => false);
const mockUseHlsSource = jest.fn();
let mockVideoSrc: string | undefined = 'video.mp4';

jest.mock('../VideoPlayer/useHlsSource', () => ({
  useHlsSource: (params: unknown) => {
    mockUseHlsSource(params);
    return { videoSrc: mockVideoSrc, isSwitchingSource: mockIsSwitchingSource };
  },
}));

interface MediaState {
  paused: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
}

const media: MediaState = {
  paused: true,
  ended: false,
  currentTime: 0,
  duration: 100,
};

const getVideo = () =>
  screen
    .getByTestId('papole-video-player')
    .querySelector('video') as HTMLVideoElement;
const getControls = () => screen.getByTestId('papole-video-controls');
const getSlider = () => screen.getByRole('slider', { hidden: true });

/** Dispara um pointer event com pointerId (o PointerEvent do jsdom não o repassa). */
const firePointer = (
  type: 'pointerDown' | 'pointerMove' | 'pointerUp' | 'pointerCancel',
  el: HTMLElement,
  init: { clientX?: number; pointerId?: number } = {}
) => {
  const event = createEvent[type](el, { clientX: init.clientX ?? 0 });
  Object.defineProperty(event, 'pointerId', { value: init.pointerId ?? 1 });
  Object.defineProperty(event, 'clientX', { value: init.clientX ?? 0 });
  fireEvent(el, event);
};

/** Simula o vídeo começando a tocar (estado + evento). */
const startPlaying = () => {
  media.paused = false;
  fireEvent.play(getVideo());
};

describe('formatPapoleTime', () => {
  it.each([
    [0, '00:00:00'],
    [5.9, '00:00:05'],
    [125, '00:02:05'],
    [3725, '01:02:05'],
    [Number.NaN, '00:00:00'],
    [Number.POSITIVE_INFINITY, '00:00:00'],
    [-10, '00:00:00'],
  ])('formata %p como %p', (input, expected) => {
    expect(formatPapoleTime(input)).toBe(expected);
  });
});

describe('PapoleVideoPlayer', () => {
  let play: jest.SpyInstance;
  let pause: jest.SpyInstance;

  beforeEach(() => {
    Object.assign(media, {
      paused: true,
      ended: false,
      currentTime: 0,
      duration: 100,
    });
    mockVideoSrc = 'video.mp4';
    mockIsSwitchingSource.mockReturnValue(false);
    mockUseHlsSource.mockClear();
    play = jest
      .spyOn(HTMLMediaElement.prototype, 'play')
      .mockImplementation(() => Promise.resolve());
    pause = jest
      .spyOn(HTMLMediaElement.prototype, 'pause')
      .mockImplementation(() => undefined);
    jest
      .spyOn(HTMLMediaElement.prototype, 'paused', 'get')
      .mockImplementation(() => media.paused);
    jest
      .spyOn(HTMLMediaElement.prototype, 'ended', 'get')
      .mockImplementation(() => media.ended);
    jest
      .spyOn(HTMLMediaElement.prototype, 'duration', 'get')
      .mockImplementation(() => media.duration);
    jest
      .spyOn(HTMLMediaElement.prototype, 'currentTime', 'get')
      .mockImplementation(() => media.currentTime);
    jest
      .spyOn(HTMLMediaElement.prototype, 'currentTime', 'set')
      .mockImplementation((value: number) => {
        media.currentTime = value;
      });
  });

  afterEach(() => {
    jest.restoreAllMocks();
    jest.useRealTimers();
  });

  describe('renderização e fonte', () => {
    it('começa pausado, com play grande e controles visíveis', () => {
      render(<PapoleVideoPlayer src="video.mp4" title="Sapo" poster="p.png" />);

      expect(
        screen.getAllByRole('button', { name: 'Reproduzir' })
      ).toHaveLength(2);
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');
      expect(getVideo()).toHaveAttribute('aria-label', 'Vídeo: Sapo');
      expect(getVideo()).toHaveAttribute('poster', 'p.png');
      expect(getSlider()).toHaveAttribute(
        'aria-valuetext',
        '00:00:00 de 00:00:00'
      );
    });

    it('usa rótulo genérico sem título e aplica className', () => {
      render(<PapoleVideoPlayer src="video.mp4" className="extra" />);
      expect(getVideo()).toHaveAttribute('aria-label', 'Vídeo');
      expect(screen.getByTestId('papole-video-player')).toHaveClass('extra');
    });

    it('MP4: passa src direto ao hook', () => {
      render(<PapoleVideoPlayer src="video.mp4" initialTime={7} />);
      const params = mockUseHlsSource.mock.calls[0][0];
      expect(params).toMatchObject({
        src: 'video.mp4',
        hlsSrc: undefined,
        mediaKey: 'video.mp4',
      });
      expect(params.getStartTime()).toBe(7);
    });

    it('HLS: usa o m3u8 como hlsSrc e o fallback como src', () => {
      render(
        <PapoleVideoPlayer
          src="https://x/master.m3u8?t=1"
          fallbackSrc="f.mp4"
        />
      );
      expect(mockUseHlsSource.mock.calls[0][0]).toMatchObject({
        src: 'f.mp4',
        hlsSrc: 'https://x/master.m3u8?t=1',
      });
    });

    it('HLS sem fallback usa src vazio', () => {
      render(<PapoleVideoPlayer src="a.m3u8" />);
      expect(mockUseHlsSource.mock.calls[0][0].src).toBe('');
    });

    it('aplica muted no elemento', () => {
      const { rerender } = render(<PapoleVideoPlayer src="video.mp4" muted />);
      expect(getVideo().muted).toBe(true);
      rerender(<PapoleVideoPlayer src="video.mp4" muted={false} />);
      expect(getVideo().muted).toBe(false);
    });
  });

  describe('play/pause', () => {
    it('play grande chama video.play e onPlay troca para pausar', () => {
      const onPlay = jest.fn();
      render(<PapoleVideoPlayer src="video.mp4" onPlay={onPlay} />);

      fireEvent.click(screen.getAllByRole('button', { name: 'Reproduzir' })[0]);
      expect(play).toHaveBeenCalledTimes(1);

      startPlaying();
      expect(onPlay).toHaveBeenCalledTimes(1);
      expect(
        screen.getByRole('button', { name: 'Pausar' })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Reproduzir' })
      ).not.toBeInTheDocument();
    });

    it('botão da barra alterna play e pause', () => {
      render(<PapoleVideoPlayer src="video.mp4" />);
      const buttons = screen.getAllByRole('button', { name: 'Reproduzir' });
      fireEvent.click(buttons[1]);
      expect(play).toHaveBeenCalledTimes(1);

      startPlaying();
      fireEvent.click(screen.getByRole('button', { name: 'Pausar' }));
      expect(pause).toHaveBeenCalledTimes(1);
    });

    it('clique no vídeo alterna play/pause com controles visíveis', () => {
      render(<PapoleVideoPlayer src="video.mp4" />);
      fireEvent.click(getVideo());
      expect(play).toHaveBeenCalledTimes(1);
      startPlaying();
      fireEvent.click(getVideo());
      expect(pause).toHaveBeenCalledTimes(1);
    });

    it('onPause recebe segundos e duração', () => {
      const onPause = jest.fn();
      render(<PapoleVideoPlayer src="video.mp4" onPause={onPause} />);
      startPlaying();
      media.paused = true;
      media.currentTime = 42;
      fireEvent.pause(getVideo());
      expect(onPause).toHaveBeenCalledWith(42, 100);
      expect(
        screen.getAllByRole('button', { name: 'Reproduzir' })
      ).toHaveLength(2);
    });

    it('onPause usa duração 0 quando não é finita', () => {
      const onPause = jest.fn();
      media.duration = Number.NaN;
      render(<PapoleVideoPlayer src="video.mp4" onPause={onPause} />);
      fireEvent.pause(getVideo());
      expect(onPause).toHaveBeenCalledWith(0, 0);
    });

    it('não chama onPause no fim nem durante troca de fonte', () => {
      const onPause = jest.fn();
      render(<PapoleVideoPlayer src="video.mp4" onPause={onPause} />);
      media.ended = true;
      fireEvent.pause(getVideo());
      media.ended = false;
      mockIsSwitchingSource.mockReturnValue(true);
      fireEvent.pause(getVideo());
      expect(onPause).not.toHaveBeenCalled();
    });

    it('play rejeitado (autoplay bloqueado) não quebra', async () => {
      play.mockImplementation(() => Promise.reject(new Error('blocked')));
      render(<PapoleVideoPlayer src="video.mp4" />);
      fireEvent.click(getVideo());
      await act(async () => {});
      expect(play).toHaveBeenCalled();
    });

    it('callback que lança é engolido e logado', () => {
      const error = jest.spyOn(console, 'error').mockImplementation(() => {});
      const onPlay = jest.fn(() => {
        throw new Error('boom');
      });
      render(<PapoleVideoPlayer src="video.mp4" onPlay={onPlay} />);
      expect(() => startPlaying()).not.toThrow();
      expect(error).toHaveBeenCalledWith(
        'PapoleVideoPlayer: erro no callback',
        expect.any(Error)
      );
      expect(
        screen.getByRole('button', { name: 'Pausar' })
      ).toBeInTheDocument();
    });
  });

  describe('loadedmetadata, initialTime e autoPlay', () => {
    it('aplica initialTime uma vez e mostra a duração', () => {
      render(<PapoleVideoPlayer src="video.mp4" initialTime={30} />);
      fireEvent.loadedMetadata(getVideo());
      expect(media.currentTime).toBe(30);
      expect(getSlider()).toHaveAttribute(
        'aria-valuetext',
        '00:00:30 de 00:01:40'
      );
      media.currentTime = 50;
      fireEvent.loadedMetadata(getVideo());
      expect(media.currentTime).toBe(50);
    });

    it('perto do fim recomeça do zero', () => {
      render(<PapoleVideoPlayer src="video.mp4" initialTime={99.5} />);
      fireEvent.loadedMetadata(getVideo());
      expect(media.currentTime).toBe(0);
    });

    it('aplica initialTime quando a duração é desconhecida', () => {
      media.duration = Number.POSITIVE_INFINITY;
      render(<PapoleVideoPlayer src="video.mp4" initialTime={500} />);
      fireEvent.loadedMetadata(getVideo());
      expect(media.currentTime).toBe(500);
      expect(getSlider()).toHaveAttribute('aria-valuemax', '0');
    });

    it('autoPlay toca uma vez por fonte e volta a valer ao trocar src', () => {
      const { rerender } = render(
        <PapoleVideoPlayer src="video.mp4" autoPlay />
      );
      fireEvent.loadedMetadata(getVideo());
      fireEvent.loadedMetadata(getVideo());
      expect(play).toHaveBeenCalledTimes(1);

      rerender(<PapoleVideoPlayer src="outro.mp4" autoPlay />);
      fireEvent.loadedMetadata(getVideo());
      expect(play).toHaveBeenCalledTimes(2);
    });

    it('sem autoPlay não toca', () => {
      render(<PapoleVideoPlayer src="video.mp4" />);
      fireEvent.loadedMetadata(getVideo());
      expect(play).not.toHaveBeenCalled();
    });
  });

  describe('timeupdate, fim e erro', () => {
    it('onTimeUpdate recebe posição e duração e atualiza a barra', () => {
      const onTimeUpdate = jest.fn();
      render(<PapoleVideoPlayer src="video.mp4" onTimeUpdate={onTimeUpdate} />);
      media.currentTime = 25;
      fireEvent.timeUpdate(getVideo());
      expect(onTimeUpdate).toHaveBeenCalledWith(25, 100);
      expect(screen.getByTestId('papole-video-progress-fill')).toHaveStyle({
        width: '25%',
      });
      fireEvent.timeUpdate(getVideo());
      expect(onTimeUpdate).toHaveBeenCalledTimes(2);
    });

    it('timeupdate com duração não finita usa 0', () => {
      const onTimeUpdate = jest.fn();
      media.duration = Number.NaN;
      render(<PapoleVideoPlayer src="video.mp4" onTimeUpdate={onTimeUpdate} />);
      media.currentTime = 3;
      fireEvent.timeUpdate(getVideo());
      expect(onTimeUpdate).toHaveBeenCalledWith(3, 0);
    });

    it('ignora timeupdate durante troca de fonte', () => {
      const onTimeUpdate = jest.fn();
      mockIsSwitchingSource.mockReturnValue(true);
      render(<PapoleVideoPlayer src="video.mp4" onTimeUpdate={onTimeUpdate} />);
      fireEvent.timeUpdate(getVideo());
      expect(onTimeUpdate).not.toHaveBeenCalled();
    });

    it('fim: onEnded com duração, barra cheia e play recomeça do zero', () => {
      const onEnded = jest.fn();
      render(<PapoleVideoPlayer src="video.mp4" onEnded={onEnded} />);
      fireEvent.loadedMetadata(getVideo());
      startPlaying();
      media.ended = true;
      media.paused = true;
      fireEvent.ended(getVideo());
      expect(onEnded).toHaveBeenCalledWith(100);
      expect(screen.getByTestId('papole-video-progress-fill')).toHaveStyle({
        width: '100%',
      });

      media.currentTime = 100;
      fireEvent.click(screen.getAllByRole('button', { name: 'Reproduzir' })[0]);
      expect(media.currentTime).toBe(0);
      expect(play).toHaveBeenCalled();
    });

    it('fim com duração não finita reporta 0', () => {
      const onEnded = jest.fn();
      media.duration = Number.NaN;
      render(<PapoleVideoPlayer src="video.mp4" onEnded={onEnded} />);
      fireEvent.ended(getVideo());
      expect(onEnded).toHaveBeenCalledWith(0);
    });

    it('erro real chama onError e volta a pausado', () => {
      const onError = jest.fn();
      render(<PapoleVideoPlayer src="video.mp4" onError={onError} />);
      startPlaying();
      fireEvent.error(getVideo());
      expect(onError).toHaveBeenCalledWith(null);
      expect(
        screen.getAllByRole('button', { name: 'Reproduzir' })
      ).toHaveLength(2);
    });

    it('erro durante troca de fonte ou sem src é ignorado', () => {
      const onError = jest.fn();
      mockIsSwitchingSource.mockReturnValue(true);
      const { unmount } = render(
        <PapoleVideoPlayer src="video.mp4" onError={onError} />
      );
      fireEvent.error(getVideo());
      unmount();

      mockIsSwitchingSource.mockReturnValue(false);
      mockVideoSrc = undefined;
      render(<PapoleVideoPlayer src="video.mp4" onError={onError} />);
      fireEvent.error(getVideo());
      expect(onError).not.toHaveBeenCalled();
    });
  });

  describe('visibilidade dos controles', () => {
    it('somem após o delay tocando e voltam com pointermove/touchstart', () => {
      jest.useFakeTimers();
      render(<PapoleVideoPlayer src="video.mp4" />);
      startPlaying();
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');

      act(() => jest.advanceTimersByTime(PAPOLE_CONTROLS_HIDE_DELAY_MS - 1));
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');
      act(() => jest.advanceTimersByTime(1));
      expect(getControls()).toHaveAttribute('aria-hidden', 'true');
      expect(getControls()).toHaveClass('opacity-0');
      expect(screen.getByTestId('papole-video-player')).toHaveClass(
        'cursor-none'
      );
      expect(getSlider()).toHaveAttribute('tabindex', '-1');

      fireEvent.pointerMove(screen.getByTestId('papole-video-player'));
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');

      act(() => jest.advanceTimersByTime(PAPOLE_CONTROLS_HIDE_DELAY_MS));
      expect(getControls()).toHaveAttribute('aria-hidden', 'true');
      fireEvent.touchStart(screen.getByTestId('papole-video-player'));
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');
    });

    it('clique no vídeo com controles escondidos só os mostra', () => {
      jest.useFakeTimers();
      render(<PapoleVideoPlayer src="video.mp4" />);
      startPlaying();
      act(() => jest.advanceTimersByTime(PAPOLE_CONTROLS_HIDE_DELAY_MS));
      fireEvent.click(getVideo());
      expect(pause).not.toHaveBeenCalled();
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');
    });

    it('pausado ficam sempre visíveis', () => {
      jest.useFakeTimers();
      render(<PapoleVideoPlayer src="video.mp4" />);
      startPlaying();
      media.paused = true;
      fireEvent.pause(getVideo());
      act(() => jest.advanceTimersByTime(PAPOLE_CONTROLS_HIDE_DELAY_MS * 2));
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');
      fireEvent.pointerMove(screen.getByTestId('papole-video-player'));
      act(() => jest.advanceTimersByTime(PAPOLE_CONTROLS_HIDE_DELAY_MS * 2));
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');
    });

    it('não esconde enquanto arrasta a barra', () => {
      jest.useFakeTimers();
      render(<PapoleVideoPlayer src="video.mp4" />);
      startPlaying();
      fireEvent.pointerDown(getSlider(), { clientX: 0, pointerId: 1 });
      act(() => jest.advanceTimersByTime(PAPOLE_CONTROLS_HIDE_DELAY_MS));
      expect(getControls()).toHaveAttribute('aria-hidden', 'false');
    });
  });

  describe('barra de progresso', () => {
    const setupBar = () => {
      render(<PapoleVideoPlayer src="video.mp4" />);
      fireEvent.loadedMetadata(getVideo());
      const slider = getSlider();
      slider.getBoundingClientRect = () =>
        ({ left: 100, width: 200 }) as DOMRect;
      const setPointerCapture = jest.fn();
      const releasePointerCapture = jest.fn();
      Object.assign(slider, { setPointerCapture, releasePointerCapture });
      return { slider, setPointerCapture, releasePointerCapture };
    };

    it('clique e arraste com pointer capture', () => {
      const { slider, setPointerCapture, releasePointerCapture } = setupBar();

      firePointer('pointerDown', slider, { clientX: 150, pointerId: 7 });
      expect(setPointerCapture).toHaveBeenCalledWith(7);
      expect(media.currentTime).toBe(25);

      firePointer('pointerMove', slider, { clientX: 250, pointerId: 7 });
      expect(media.currentTime).toBe(75);

      firePointer('pointerMove', slider, { clientX: 999, pointerId: 7 });
      expect(media.currentTime).toBe(100);
      firePointer('pointerMove', slider, { clientX: 0, pointerId: 7 });
      expect(media.currentTime).toBe(0);

      firePointer('pointerUp', slider, { pointerId: 7 });
      expect(releasePointerCapture).toHaveBeenCalledWith(7);

      firePointer('pointerMove', slider, { clientX: 250 });
      expect(media.currentTime).toBe(0);
      firePointer('pointerUp', slider);
      expect(releasePointerCapture).toHaveBeenCalledTimes(1);
    });

    it('pointercancel encerra o arraste', () => {
      const { slider, releasePointerCapture } = setupBar();
      firePointer('pointerDown', slider, { clientX: 200, pointerId: 2 });
      firePointer('pointerCancel', slider, { pointerId: 2 });
      expect(releasePointerCapture).toHaveBeenCalledWith(2);
    });

    it('ignora barra com largura 0 ou sem duração', () => {
      const { slider } = setupBar();
      slider.getBoundingClientRect = () => ({ left: 0, width: 0 }) as DOMRect;
      firePointer('pointerDown', slider, { clientX: 50 });
      expect(media.currentTime).toBe(0);
    });

    it('sem duração não busca (clique nem teclado)', () => {
      media.duration = Number.NaN;
      render(<PapoleVideoPlayer src="video.mp4" />);
      fireEvent.pointerDown(getSlider(), { clientX: 50 });
      fireEvent.keyDown(getSlider(), { key: 'End' });
      expect(media.currentTime).toBe(0);
    });

    it('teclado: setas ±5s, Home/End e aria-valuetext', () => {
      const { slider } = setupBar();

      fireEvent.keyDown(slider, { key: 'ArrowRight' });
      expect(media.currentTime).toBe(5);
      fireEvent.keyDown(slider, { key: 'ArrowUp' });
      expect(media.currentTime).toBe(10);
      expect(slider).toHaveAttribute('aria-valuenow', '10');
      expect(slider).toHaveAttribute('aria-valuetext', '00:00:10 de 00:01:40');
      fireEvent.keyDown(slider, { key: 'ArrowLeft' });
      expect(media.currentTime).toBe(5);
      fireEvent.keyDown(slider, { key: 'ArrowDown' });
      fireEvent.keyDown(slider, { key: 'ArrowDown' });
      expect(media.currentTime).toBe(0);
      fireEvent.keyDown(slider, { key: 'End' });
      expect(media.currentTime).toBe(100);
      fireEvent.keyDown(slider, { key: 'Home' });
      expect(media.currentTime).toBe(0);

      const notPrevented = fireEvent.keyDown(slider, { key: 'a' });
      expect(notPrevented).toBe(true);
      const prevented = fireEvent.keyDown(slider, { key: 'End' });
      expect(prevented).toBe(false);
    });
  });

  describe('tela cheia e voltar', () => {
    afterEach(() => {
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: null,
      });
    });

    it('entra e sai da tela cheia', () => {
      render(<PapoleVideoPlayer src="video.mp4" />);
      const container = screen.getByTestId('papole-video-player');
      const requestFullscreen = jest.fn(() => Promise.resolve());
      const exitFullscreen = jest.fn(() => Promise.reject(new Error('x')));
      Object.assign(container, { requestFullscreen });
      Object.defineProperty(document, 'exitFullscreen', {
        configurable: true,
        value: exitFullscreen,
      });

      fireEvent.click(screen.getByRole('button', { name: 'Tela cheia' }));
      expect(requestFullscreen).toHaveBeenCalled();

      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: container,
      });
      fireEvent(document, new Event('fullscreenchange'));
      const exitButton = screen.getByRole('button', {
        name: 'Sair da tela cheia',
      });
      fireEvent.click(exitButton);
      expect(exitFullscreen).toHaveBeenCalled();

      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: null,
      });
      fireEvent(document, new Event('fullscreenchange'));
      expect(
        screen.getByRole('button', { name: 'Tela cheia' })
      ).toBeInTheDocument();
    });

    it('outro elemento em tela cheia não marca o player', () => {
      render(<PapoleVideoPlayer src="video.mp4" />);
      Object.defineProperty(document, 'fullscreenElement', {
        configurable: true,
        value: document.body,
      });
      fireEvent(document, new Event('fullscreenchange'));
      expect(
        screen.getByRole('button', { name: 'Tela cheia' })
      ).toBeInTheDocument();
    });

    it('onBack é chamado pelo ícone de TV', () => {
      const onBack = jest.fn();
      render(<PapoleVideoPlayer src="video.mp4" onBack={onBack} />);
      fireEvent.click(
        screen.getByRole('button', { name: 'Voltar para a biblioteca' })
      );
      expect(onBack).toHaveBeenCalledTimes(1);
    });
  });
});
