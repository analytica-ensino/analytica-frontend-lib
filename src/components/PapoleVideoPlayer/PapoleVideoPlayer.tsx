import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { CornersInIcon } from '@phosphor-icons/react/dist/csr/CornersIn';
import { CornersOutIcon } from '@phosphor-icons/react/dist/csr/CornersOut';
import { cn } from '../../utils/utils';
import Button from '../Button/Button';
import Text from '../Text/Text';
import {
  PauseIconReadingFluency,
  PlayIconReadingFluency,
  VideosIconReadingFluency,
} from '../ReadingFluencyIcons';
import { useHlsSource } from '../VideoPlayer/useHlsSource';

/** Quanto tempo sem mexer o mouse/tocar até os controles sumirem (tocando). */
export const PAPOLE_CONTROLS_HIDE_DELAY_MS = 3000;

/** Passo das setas do teclado na barra de progresso, em segundos. */
const SEEK_STEP_SECONDS = 5;

const HLS_URL_PATTERN = /\.m3u8(\?|#|$)/i;

export interface PapoleVideoPlayerProps {
  /** URL do vídeo: HLS (`.m3u8`) ou MP4. */
  src: string;
  /** MP4 usado quando o HLS falha (ou quando o navegador não toca HLS). */
  fallbackSrc?: string;
  /** Imagem mostrada antes do primeiro quadro. */
  poster?: string;
  /** Título do vídeo, usado só na acessibilidade (`aria-label`). */
  title?: string;
  /** Posição (segundos) para retomar. Aplicada uma vez, quando o vídeo fica pronto. */
  initialTime?: number;
  /** Começa a tocar sozinho ao carregar. **Default:** `false`. */
  autoPlay?: boolean;
  /** Toca sem som (usado nos testes). */
  muted?: boolean;
  /** Classes extras do container. */
  className?: string;
  /** O vídeo começou/voltou a tocar. */
  onPlay?: () => void;
  /** O vídeo pausou (não dispara no fim; ver `onEnded`). */
  onPause?: (seconds: number, duration: number) => void;
  /** A posição mudou durante a reprodução. */
  onTimeUpdate?: (seconds: number, duration: number) => void;
  /** O vídeo terminou. Ele fica parado no fim; nunca avança para outro. */
  onEnded?: (duration: number) => void;
  /** O vídeo não abriu. A tela de erro é de quem usa o player. */
  onError?: (error: MediaError | null) => void;
  /** Ícone de TV: volta para a biblioteca. */
  onBack?: () => void;
}

/**
 * Formata segundos como `HH:MM:SS` (o "00:00:00" da arte).
 *
 * @param totalSeconds - Segundos (valores inválidos ou negativos viram 0)
 * @returns Tempo formatado
 */
export const formatPapoleTime = (totalSeconds: number): string => {
  const safe = Number.isFinite(totalSeconds)
    ? Math.max(0, Math.floor(totalSeconds))
    : 0;
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
};

/**
 * Chama um callback de quem usa sem deixar um erro dele quebrar a reprodução.
 *
 * @param fn - Callback (opcional)
 * @param args - Argumentos repassados
 */
const safeCall = <A extends unknown[]>(
  fn: ((...args: A) => void) | undefined,
  ...args: A
) => {
  try {
    fn?.(...args);
  } catch (error) {
    console.error('PapoleVideoPlayer: erro no callback', error);
  }
};

const TIME_CLASSES =
  'font-quicksand w-[60px] shrink-0 text-center leading-[18px] tabular-nums';

/**
 * Player de vídeo do Papolê (biblioteca de vídeos infantil, AE-3379).
 *
 * Reaproveita a mesma infraestrutura de HLS do `VideoPlayer` das aulas
 * (`useHlsSource`: hls.js sob demanda, HLS nativo no Safari e MP4 de
 * fallback), mas com a arte e o comportamento do Papolê:
 * - vídeo ocupando a área toda, sobre fundo `secondary-700`;
 * - barra no rodapé, sobre o degradê verde: ícone de TV (volta para a
 *   biblioteca), play/pause dourado, tempo atual, progresso, tempo total e
 *   tela cheia;
 * - os controles aparecem ao mexer o mouse ou tocar na tela e somem após
 *   `PAPOLE_CONTROLS_HIDE_DELAY_MS` enquanto o vídeo toca; pausado, ficam
 *   sempre visíveis, com o play grande no centro;
 * - ao terminar o vídeo fica parado; nunca avança para outro.
 *
 * Cores pelos tokens do tema `papole-aluno-light`.
 */
export const PapoleVideoPlayer = ({
  src,
  fallbackSrc,
  poster,
  title,
  initialTime,
  autoPlay = false,
  muted = false,
  className,
  onPlay,
  onPause,
  onTimeUpdate,
  onEnded,
  onError,
  onBack,
}: PapoleVideoPlayerProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initialTimeAppliedRef = useRef(false);
  const autoPlayAttemptedRef = useRef(false);
  const isSeekingRef = useRef(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const isHls = HLS_URL_PATTERN.test(src);
  const hlsSource = useHlsSource({
    videoRef,
    src: isHls ? (fallbackSrc ?? '') : src,
    hlsSrc: isHls ? src : undefined,
    mediaKey: src,
    getStartTime: () => initialTime,
  });
  const { isSwitchingSource } = hlsSource;

  // Outro vídeo: retomada e autoplay valem de novo.
  useEffect(() => {
    initialTimeAppliedRef.current = false;
    autoPlayAttemptedRef.current = false;
    setCurrentTime(0);
    setDuration(0);
    setIsPlaying(false);
  }, [src]);

  const clearHideTimer = useCallback(() => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
  }, []);

  /** Mostra os controles e, se estiver tocando, agenda o sumiço. */
  const revealControls = useCallback(() => {
    setControlsVisible(true);
    clearHideTimer();
    const video = videoRef.current;
    if (video && !video.paused && !video.ended) {
      hideTimerRef.current = setTimeout(() => {
        if (!isSeekingRef.current) setControlsVisible(false);
      }, PAPOLE_CONTROLS_HIDE_DELAY_MS);
    }
  }, [clearHideTimer]);

  // Pausado: controles sempre visíveis. Tocando: começa a contar o sumiço.
  useEffect(() => {
    if (isPlaying) {
      revealControls();
    } else {
      clearHideTimer();
      setControlsVisible(true);
    }
  }, [isPlaying, revealControls, clearHideTimer]);

  useEffect(() => clearHideTimer, [clearHideTimer]);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted]);

  useEffect(() => {
    const handleChange = () =>
      setIsFullscreen(
        document.fullscreenElement != null &&
          document.fullscreenElement === containerRef.current
      );
    document.addEventListener('fullscreenchange', handleChange);
    return () => document.removeEventListener('fullscreenchange', handleChange);
  }, []);

  const play = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.ended) video.currentTime = 0;
    video.play()?.catch(() => {
      // Autoplay bloqueado ou mídia indisponível: fica pausado, com o play.
    });
  }, []);

  const togglePlayPause = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused || video.ended) {
      play();
    } else {
      video.pause();
    }
  }, [play]);

  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (!video) return;
    setDuration(Number.isFinite(video.duration) ? video.duration : 0);

    if (
      !initialTimeAppliedRef.current &&
      initialTime != null &&
      initialTime > 0
    ) {
      // Retomar perto do fim recomeçaria já terminado: começa do início.
      const safeDuration = Number.isFinite(video.duration) ? video.duration : 0;
      if (!safeDuration || initialTime < safeDuration - 1) {
        video.currentTime = initialTime;
        setCurrentTime(initialTime);
      }
    }
    initialTimeAppliedRef.current = true;

    if (autoPlay && !autoPlayAttemptedRef.current) {
      autoPlayAttemptedRef.current = true;
      play();
    }
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (!video || isSwitchingSource()) return;
    setCurrentTime(video.currentTime);
    const total = Number.isFinite(video.duration) ? video.duration : 0;
    if (total !== duration) setDuration(total);
    safeCall(onTimeUpdate, video.currentTime, total);
  };

  const handlePlay = () => {
    setIsPlaying(true);
    safeCall(onPlay);
  };

  const handlePause = () => {
    setIsPlaying(false);
    const video = videoRef.current;
    if (!video || video.ended || isSwitchingSource()) return;
    safeCall(
      onPause,
      video.currentTime,
      Number.isFinite(video.duration) ? video.duration : 0
    );
  };

  const handleEnded = () => {
    setIsPlaying(false);
    const video = videoRef.current;
    const total = video && Number.isFinite(video.duration) ? video.duration : 0;
    setCurrentTime(total);
    safeCall(onEnded, total);
  };

  const handleError = () => {
    // Troca de fonte (fallback para o MP4) não é erro para quem usa.
    if (isSwitchingSource() || !hlsSource.videoSrc) return;
    setIsPlaying(false);
    safeCall(onError, videoRef.current?.error ?? null);
  };

  /** Clique/toque no vídeo: com os controles escondidos, só os mostra. */
  const handleSurfaceClick = () => {
    if (!controlsVisible) {
      revealControls();
      return;
    }
    togglePlayPause();
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    } else {
      container.requestFullscreen?.().catch(() => {});
    }
  };

  // Barra de progresso: clique, arraste e teclado.
  const seekTo = (seconds: number) => {
    const video = videoRef.current;
    if (!video || !duration) return;
    const next = Math.min(Math.max(seconds, 0), duration);
    video.currentTime = next;
    setCurrentTime(next);
  };

  const seekToPointer = (clientX: number) => {
    const bar = progressRef.current;
    if (!bar || !duration) return;
    const rect = bar.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.min(Math.max((clientX - rect.left) / rect.width, 0), 1);
    seekTo(ratio * duration);
  };

  const handleProgressPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    isSeekingRef.current = true;
    event.currentTarget.setPointerCapture?.(event.pointerId);
    seekToPointer(event.clientX);
  };

  const handleProgressPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isSeekingRef.current) return;
    seekToPointer(event.clientX);
  };

  const handleProgressPointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (!isSeekingRef.current) return;
    isSeekingRef.current = false;
    event.currentTarget.releasePointerCapture?.(event.pointerId);
    revealControls();
  };

  const handleProgressKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const keyActions: Record<string, () => void> = {
      ArrowRight: () => seekTo(currentTime + SEEK_STEP_SECONDS),
      ArrowUp: () => seekTo(currentTime + SEEK_STEP_SECONDS),
      ArrowLeft: () => seekTo(currentTime - SEEK_STEP_SECONDS),
      ArrowDown: () => seekTo(currentTime - SEEK_STEP_SECONDS),
      Home: () => seekTo(0),
      End: () => seekTo(duration),
    };
    const action = keyActions[event.key];
    if (!action) return;
    event.preventDefault();
    action();
    revealControls();
  };

  const progressPercent =
    duration > 0 ? Math.min((currentTime / duration) * 100, 100) : 0;
  const showControls = controlsVisible || !isPlaying;
  const FullscreenIcon = isFullscreen ? CornersInIcon : CornersOutIcon;

  return (
    <div
      ref={containerRef}
      data-testid="papole-video-player"
      className={cn(
        'relative h-full w-full overflow-hidden bg-secondary-700',
        !showControls && 'cursor-none',
        className
      )}
      onPointerMove={revealControls}
      onTouchStart={revealControls}
    >
      <video
        ref={videoRef}
        src={hlsSource.videoSrc}
        poster={poster}
        muted={muted}
        playsInline
        crossOrigin="anonymous"
        controlsList="nodownload"
        className="h-full w-full object-cover"
        aria-label={title ? `Vídeo: ${title}` : 'Vídeo'}
        onClick={handleSurfaceClick}
        onLoadedMetadata={handleLoadedMetadata}
        onTimeUpdate={handleTimeUpdate}
        onPlay={handlePlay}
        onPause={handlePause}
        onEnded={handleEnded}
        onError={handleError}
      />

      {!isPlaying && (
        <Button
          variant="raw"
          aria-label="Reproduzir"
          onClick={play}
          className="absolute left-1/2 top-1/2 flex size-32 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full focus-visible:outline-4 focus-visible:outline-primary-200"
        >
          <PlayIconReadingFluency size={108} />
        </Button>
      )}

      <div
        data-testid="papole-video-controls"
        aria-hidden={!showControls}
        className={cn(
          'absolute inset-x-0 bottom-0 flex items-center gap-6 bg-gradient-to-t from-secondary-700 to-transparent px-6 py-2 transition-opacity duration-300',
          showControls ? 'opacity-100' : 'pointer-events-none opacity-0'
        )}
      >
        <Button
          variant="raw"
          aria-label="Voltar para a biblioteca"
          tabIndex={showControls ? 0 : -1}
          onClick={() => safeCall(onBack)}
          className="flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-2xl focus-visible:outline-4 focus-visible:outline-primary-200"
        >
          <VideosIconReadingFluency size={64} />
        </Button>

        <div className="flex h-16 min-w-0 flex-1 items-center gap-2">
          <Button
            variant="raw"
            aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
            tabIndex={showControls ? 0 : -1}
            onClick={togglePlayPause}
            className="flex size-16 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-4 focus-visible:outline-primary-200"
          >
            {isPlaying ? (
              <PauseIconReadingFluency size={54} />
            ) : (
              <PlayIconReadingFluency size={54} />
            )}
          </Button>

          <Text
            as="span"
            size="sm"
            weight="bold"
            color="text-secondary-100"
            className={TIME_CLASSES}
          >
            {formatPapoleTime(currentTime)}
          </Text>

          <div
            ref={progressRef}
            role="slider"
            tabIndex={showControls ? 0 : -1}
            aria-label="Progresso do vídeo"
            aria-valuemin={0}
            aria-valuemax={Math.floor(duration)}
            aria-valuenow={Math.floor(currentTime)}
            aria-valuetext={`${formatPapoleTime(currentTime)} de ${formatPapoleTime(duration)}`}
            onPointerDown={handleProgressPointerDown}
            onPointerMove={handleProgressPointerMove}
            onPointerUp={handleProgressPointerUp}
            onPointerCancel={handleProgressPointerUp}
            onKeyDown={handleProgressKeyDown}
            className="flex h-6 min-w-0 flex-1 cursor-pointer touch-none items-center rounded-[13px] focus-visible:outline-2 focus-visible:outline-primary-200"
          >
            <div className="h-2 w-full overflow-hidden rounded-[13px] bg-background-100">
              <div
                data-testid="papole-video-progress-fill"
                className="h-full rounded-[13px] bg-primary-500 shadow-[0_1px_4px_rgba(12,12,13,0.05)]"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>

          <Text
            as="span"
            size="sm"
            weight="bold"
            color="text-secondary-100"
            className={TIME_CLASSES}
          >
            {formatPapoleTime(duration)}
          </Text>
        </div>

        <Button
          variant="raw"
          aria-label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
          tabIndex={showControls ? 0 : -1}
          onClick={toggleFullscreen}
          className="flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-2xl text-secondary-100 hover:bg-secondary-100/10 focus-visible:outline-4 focus-visible:outline-primary-200"
        >
          <FullscreenIcon size={32} weight="bold" />
        </Button>
      </div>
    </div>
  );
};

export default PapoleVideoPlayer;
