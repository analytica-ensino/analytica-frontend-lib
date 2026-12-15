import {
  useRef,
  useState,
  useEffect,
  useCallback,
  MouseEvent,
  KeyboardEvent,
  FocusEvent,
  ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { PlayIcon } from '@phosphor-icons/react/dist/csr/Play';
import { PauseIcon } from '@phosphor-icons/react/dist/csr/Pause';
import { SpeakerHighIcon } from '@phosphor-icons/react/dist/csr/SpeakerHigh';
import { SpeakerSlashIcon } from '@phosphor-icons/react/dist/csr/SpeakerSlash';
import { ArrowsOutIcon } from '@phosphor-icons/react/dist/csr/ArrowsOut';
import { ArrowsInIcon } from '@phosphor-icons/react/dist/csr/ArrowsIn';
import { CornersOutIcon } from '@phosphor-icons/react/dist/csr/CornersOut';
import { CornersInIcon } from '@phosphor-icons/react/dist/csr/CornersIn';
import { GaugeIcon } from '@phosphor-icons/react/dist/csr/Gauge';
import { ClosedCaptioningIcon } from '@phosphor-icons/react/dist/csr/ClosedCaptioning';
import { PictureInPictureIcon } from '@phosphor-icons/react/dist/csr/PictureInPicture';
import { cn } from '../../utils/utils';
import IconButton from '../IconButton/IconButton';
import Text from '../Text/Text';
import { useMobile } from '../../hooks/useMobile';
import {
  UNMUTE_FALLBACK_VOLUME,
  useMediaVolumePreference,
} from '../../store/mediaPreferencesStore';
import DownloadButton, {
  DownloadContent,
} from '../DownloadButton/DownloadButton';
import { useCaptionPosition } from './useCaptionPosition';
import { useHlsSource } from './useHlsSource';
import { Tooltip } from '../Tooltip/Tooltip';

interface PlayerTooltipProps {
  readonly label: string;
  /** Key shown as a keycap next to the text (Figma AE-3310). */
  readonly shortcut?: string;
  /**
   * Which edge of the button the tooltip lines up with. The player clips what
   * leaves it, so the buttons at its ends cannot have a centered tooltip.
   */
  readonly align?: 'start' | 'center' | 'end';
  readonly children: ReactNode;
}

const TOOLTIP_ALIGN_CLASSES = {
  start: 'left-0 translate-x-0',
  center: '',
  end: 'left-auto right-0 translate-x-0',
};

/**
 * Tooltip for the player buttons, with the keyboard shortcut next to the text.
 * Sits above the button without a portal, so it also shows in fullscreen.
 */
const PlayerTooltip = ({
  label,
  shortcut,
  align = 'center',
  children,
}: PlayerTooltipProps) => (
  <Tooltip
    content={
      // Without `color`, Text would apply `text-text-950` and override the
      // tooltip's white.
      <Text
        as="span"
        size="xs"
        color="text-white"
        className="flex items-center gap-2"
      >
        {label}
        {shortcut && (
          <kbd className="rounded border border-white/60 px-1.5 text-xs font-normal leading-5">
            {shortcut}
          </kbd>
        )}
      </Text>
    }
    contentClassName={cn('px-2 py-1 text-xs', TOOLTIP_ALIGN_CLASSES[align])}
  >
    {children}
  </Tooltip>
);
import QualityMenu from './QualityMenu';

// Constants for timeout durations
const CONTROLS_HIDE_TIMEOUT = 3000; // 3 seconds for normal control hiding
const LEAVE_HIDE_TIMEOUT = 1000; // 1 second when mouse leaves the video area
const INIT_DELAY = 100; // ms delay to initialize controls on mount

/** Actions available to whoever decides what happens at the end of the video. */
export interface VideoEndControls {
  /** Plays the same video again from the start. */
  replay: () => void;
  /** Goes back to 0:00 and waits for play. */
  rewind: () => void;
}

/**
 * A request to play from a given moment, e.g. a scene picked in a Teacher
 * Guide. Each request is applied once, when its `id` changes, so the same
 * second can be asked for again with a new id.
 */
export interface VideoSeekRequest {
  /** Where to play from, in seconds */
  seconds: number;
  /** Tells one request from the next */
  id: number;
}

/**
 * VideoPlayer component props interface
 */
interface VideoPlayerProps {
  /** Video source URL */
  src: string;
  /**
   * HLS master playlist (`master.m3u8`). When given it plays instead of `src`,
   * with a quality menu; `src` stays the fallback if HLS fails. Without it the
   * player plays `src` exactly as before.
   */
  hlsSrc?: string;
  /** Video poster/thumbnail URL */
  poster?: string;
  /** Subtitles URL */
  subtitles?: string;
  /** Video title */
  title?: string;
  /** Video subtitle/description */
  subtitle?: string;
  /**
   * Hides the header bar that carries the title and subtitle, for designs
   * where the video sits under a heading of its own. The title is still used
   * to label the player for screen readers.
   */
  hideHeader?: boolean;
  /** Initial playback time in seconds */
  initialTime?: number;
  /**
   * Callback fired when video time updates. Receives the current second and
   * the media's duration, which is only known once metadata has loaded (0
   * before that), so consumers that store it must treat it as optional.
   */
  onTimeUpdate?: (seconds: number, duration?: number) => void;
  /** Callback fired with progress percentage (0-100) */
  onProgress?: (progress: number) => void;
  /**
   * Callback fired when playback pauses — by the student, by the end of the
   * video or by the page losing focus. Receives the current second and the
   * media's duration (0 before metadata loads).
   */
  onPause?: (seconds: number, duration: number) => void;
  /** Callback fired when video completes (>95% watched) */
  onVideoComplete?: () => void;
  /** Callback fired when playback actually reaches the end of the video */
  onEnded?: (controls: VideoEndControls) => void;
  /**
   * Tries to start playback once the media is ready. If the browser blocks it,
   * the player stays paused with its center play button visible.
   */
  autoPlay?: boolean;
  /**
   * The page is about to swap the media (it is still reading the next item's
   * resume point). A play pressed meanwhile is meant for the next item: it
   * waits for it instead of starting the current one.
   */
  mediaPending?: boolean;
  /** Rendered over the video, inside the container that goes fullscreen */
  overlay?: ReactNode;
  /** Whether the page is showing the player in cinema mode */
  isCinemaMode?: boolean;
  /** Offers the cinema mode button and the T shortcut when provided */
  onToggleCinemaMode?: () => void;
  /** Additional CSS classes */
  className?: string;
  /** Auto-save progress to localStorage */
  autoSave?: boolean;
  /** localStorage key for saving progress */
  storageKey?: string;
  /** User ID used to scope localStorage keys — prevents progress leaking between users */
  userId?: string;
  /** Download content URLs for lesson materials */
  downloadContent?: DownloadContent;
  /** Show download button in header */
  showDownloadButton?: boolean;
  /** Callback fired when download starts */
  onDownloadStart?: (contentType: string) => void;
  /** Callback fired when download completes */
  onDownloadComplete?: (contentType: string) => void;
  /** Callback fired when download fails */
  onDownloadError?: (contentType: string, error: Error) => void;
  /**
   * Pauses the video when the tab is hidden or the window loses focus. On by
   * default. Ignored while `allowPictureInPicture` is on, since the floating
   * window must keep playing outside the tab. The lesson screens only turn it
   * off when the institution has `lessonPictureInPicture`.
   */
  pauseOnBackground?: boolean;
  /**
   * Shows the picture-in-picture button, in browsers that support it, and
   * keeps the video playing on leaving the tab. The lesson screens pass the
   * institution's `lessonPictureInPicture` here.
   */
  allowPictureInPicture?: boolean;
  /** Moves the video to a moment and plays from there (see `VideoSeekRequest`) */
  seekRequest?: VideoSeekRequest;
  /**
   * Goes fullscreen and plays, each time the number changes, e.g. a "Modo
   * sala" button that projects the video to the class. Already in fullscreen,
   * it only plays.
   */
  fullscreenRequest?: number;
}

const SPACE_ACTIVATED_SELECTOR = [
  'button',
  'a[href]',
  'summary',
  'label',
  ...[
    'button',
    'link',
    'radio',
    'checkbox',
    'switch',
    'tab',
    'option',
    'menuitem',
    'menuitemradio',
  ].map((role) => `[role="${role}"]`),
].join(',');

/**
 * Shortcuts work across the whole page, except while typing, on browser or
 * accessibility key combinations, and behind a modal without the player.
 * Sliders don't count as typing: only the arrows belong to them.
 */
const shouldIgnoreShortcut = (
  event: globalThis.KeyboardEvent,
  video: HTMLVideoElement
): boolean => {
  if (
    event.defaultPrevented ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey
  ) {
    return true;
  }

  const target = event.target as Element;
  const isEditing = target.closest?.(
    'input:not([type="range"]),textarea,select,[contenteditable=""],[contenteditable="true"]'
  );
  if (isEditing) return true;

  return Array.from(document.querySelectorAll('[aria-modal="true"]')).some(
    (modal) => !modal.contains(video)
  );
};

/** Vendor (Safari) presentation-mode API on the video element. */
type PresentationModeVideo = HTMLVideoElement & {
  webkitSupportsPresentationMode?: (mode: string) => boolean;
  webkitPresentationMode?: string;
  webkitSetPresentationMode?: (mode: string) => void;
};

/**
 * Whether the browser can open this video in a floating window: the standard
 * API (Chrome, Edge, recent Safari) or Safari's presentation mode. Firefox has
 * neither — its PiP is a browser feature with no page API — so it gets no
 * button.
 */
const supportsPictureInPicture = (video: HTMLVideoElement): boolean => {
  if (
    document.pictureInPictureEnabled &&
    typeof video.requestPictureInPicture === 'function'
  ) {
    return true;
  }
  return Boolean(
    (video as PresentationModeVideo).webkitSupportsPresentationMode?.(
      'picture-in-picture'
    )
  );
};

/**
 * Format seconds to MM:SS display format
 * @param seconds - Time in seconds
 * @returns Formatted time string
 */
const formatTime = (seconds: number): string => {
  if (!seconds || Number.isNaN(seconds)) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Progress and volume sliders: the thumb follows the theme, in the color of
 * the filled track, instead of the browser's default blue.
 */
const SLIDER_CLASSES = cn(
  'h-1 bg-neutral-600 rounded-full appearance-none cursor-pointer',
  'focus:outline-none focus:ring-2 focus:ring-primary-500',
  '[&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:size-4',
  '[&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-primary-700',
  '[&::-moz-range-thumb]:size-4 [&::-moz-range-thumb]:border-0',
  '[&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:bg-primary-700'
);

/**
 * Progress bar component props
 */
interface ProgressBarProps {
  currentTime: number;
  duration: number;
  progressPercentage: number;
  onSeek: (time: number) => void;
}

/**
 * Progress bar subcomponent
 */
const ProgressBar = ({
  currentTime,
  duration,
  progressPercentage,
  onSeek,
  className = 'px-4 pb-2',
}: ProgressBarProps & { className?: string }) => (
  <div className={className}>
    <input
      type="range"
      min={0}
      max={duration || 100}
      value={currentTime}
      onChange={(e) => onSeek(Number.parseFloat(e.target.value))}
      className={cn('w-full', SLIDER_CLASSES)}
      aria-label="Progresso do vídeo"
      style={{
        background: `linear-gradient(to right, var(--color-primary-700) ${progressPercentage}%, var(--color-secondary-300) ${progressPercentage}%)`,
      }}
    />
  </div>
);

/**
 * Volume controls component props
 */
interface VolumeControlsProps {
  volume: number;
  isMuted: boolean;
  onVolumeChange: (volume: number) => void;
  onToggleMute: () => void;
  iconSize?: number;
  showSlider?: boolean;
}

/**
 * Volume controls subcomponent
 */
const VolumeControls = ({
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  iconSize = 24,
  showSlider = true,
}: VolumeControlsProps) => (
  <div className="flex items-center gap-2">
    <PlayerTooltip label={isMuted ? 'Desmutar' : 'Mutar'} shortcut="M">
      <IconButton
        icon={
          isMuted ? (
            <SpeakerSlashIcon size={iconSize} />
          ) : (
            <SpeakerHighIcon size={iconSize} />
          )
        }
        onClick={onToggleMute}
        // The label states the ACTION, `aria-pressed` states the STATE — and it is
        // what makes screen readers announce a "toggle button". Without
        // `aria-pressed` there's no way to tell if it's muted without pressing
        // the button and hearing the label change.
        aria-label={isMuted ? 'Ativar áudio' : 'Desativar áudio'}
        aria-pressed={isMuted}
        className="!bg-transparent !text-white hover:!bg-white/20"
      />
    </PlayerTooltip>

    {showSlider && (
      <input
        type="range"
        min={0}
        max={100}
        value={Math.round(volume * 100)}
        onChange={(e) => onVolumeChange(Number.parseInt(e.target.value))}
        className={cn('w-20', SLIDER_CLASSES)}
        aria-label="Volume"
        // O papel de "controle deslizante" já vem do `type="range"`. O que
        // falta é a unidade: sem `aria-valuetext` o leitor fala o número cru
        // ("100") em vez de "100 por cento".
        aria-valuetext={`${Math.round(volume * 100)} por cento`}
        style={{
          background: `linear-gradient(to right, var(--color-primary-700) ${volume * 100}%, var(--color-secondary-300) ${volume * 100}%)`,
        }}
      />
    )}
  </div>
);

/**
 * Speed menu component props
 */
interface SpeedMenuProps {
  showSpeedMenu: boolean;
  playbackRate: number;
  onToggleMenu: () => void;
  onSpeedChange: (speed: number) => void;
  isFullscreen: boolean;
  iconSize?: number;
  isTinyMobile?: boolean;
}

/**
 * Speed menu subcomponent
 */
const SpeedMenu = ({
  showSpeedMenu,
  playbackRate,
  onToggleMenu,
  onSpeedChange,
  isFullscreen,
  iconSize = 24,
  isTinyMobile = false,
}: SpeedMenuProps) => {
  const buttonRef = useRef<HTMLButtonElement>(null);
  const speedMenuContainerRef = useRef<HTMLDivElement>(null);
  const speedMenuRef = useRef<HTMLDivElement>(null);

  const getMenuPosition = () => {
    if (!buttonRef.current) return { top: 0, left: 0 };
    const rect = buttonRef.current.getBoundingClientRect();

    // Adjust positioning for tiny mobile screens
    const menuHeight = isTinyMobile ? 150 : 180;
    const menuWidth = isTinyMobile ? 60 : 80;
    const padding = isTinyMobile ? 4 : 8;

    return {
      // Fixed coords are viewport-based — no scroll offsets.
      top: Math.max(padding, rect.top - menuHeight),
      left: Math.max(padding, rect.right - menuWidth),
    };
  };

  // `getBoundingClientRect` obriga o browser a recalcular o layout na hora.
  // Medir só quando o menu vai abrir evita esse reflow síncrono em todo render
  // do player — e o player re-renderiza acompanhando o tempo do vídeo, no
  // mesmo thread que decodifica a mídia.
  const position = showSpeedMenu ? getMenuPosition() : { top: 0, left: 0 };

  useEffect(() => {
    const handleClickOutside = (event: Event) => {
      const target = event.target as Node;

      // Check if click is outside both the container and the menu
      const isOutsideContainer =
        speedMenuContainerRef.current &&
        !speedMenuContainerRef.current.contains(target);
      const isOutsideMenu =
        speedMenuRef.current && !speedMenuRef.current.contains(target);

      // Only close if click is outside both refs (null-safe checks)
      if (isOutsideContainer && isOutsideMenu) {
        onToggleMenu();
      }
    };

    if (showSpeedMenu) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showSpeedMenu, onToggleMenu]);

  // On open, focus goes to the checked speed so the screen reader announces
  // the current choice. The timeout waits for the (possibly portaled) menu;
  // not a rAF, which the player cannot rely on (see the init fallback below).
  useEffect(() => {
    if (!showSpeedMenu) return;
    const timer = setTimeout(() => {
      speedMenuRef.current
        ?.querySelector<HTMLElement>('[aria-checked="true"]')
        ?.focus();
    }, 0);
    return () => clearTimeout(timer);
  }, [showSpeedMenu]);

  /** Closes the menu and hands the focus back to the button that opened it. */
  const closeAndReturnFocus = () => {
    onToggleMenu();
    buttonRef.current?.focus();
  };

  /**
   * Menu keyboard: arrows/Home/End move between speeds (roving focus),
   * Escape closes, Tab leaves. Handled keys stop here so they don't reach the
   * player's own shortcuts; preventDefault on Escape keeps a Modal open.
   */
  const handleMenuKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const items = Array.from(
      speedMenuRef.current?.querySelectorAll<HTMLElement>(
        '[role="menuitemradio"]'
      ) ?? []
    );
    const currentIndex = items.indexOf(document.activeElement as HTMLElement);
    const nextIndexByKey: Record<string, number> = {
      ArrowDown: (currentIndex + 1) % items.length,
      ArrowUp: (currentIndex - 1 + items.length) % items.length,
      Home: 0,
      End: items.length - 1,
    };

    if (event.key in nextIndexByKey) {
      event.preventDefault();
      event.stopPropagation();
      items[nextIndexByKey[event.key]]?.focus();
    } else if (event.key === 'Escape') {
      event.preventDefault();
      event.stopPropagation();
      closeAndReturnFocus();
    } else if (event.key === 'Tab') {
      // Move focus to the button first, without preventDefault: the native
      // Tab/Shift+Tab then continues from it instead of from the portaled
      // menu at the end of <body>, which unmounts right after
      buttonRef.current?.focus();
      onToggleMenu();
    }
  };

  const menuContent = (
    <div
      ref={speedMenuRef}
      role="menu"
      aria-label="Velocidade de reprodução"
      // Focusable by script only: focus lives on the speeds (roving tabindex)
      tabIndex={-1}
      onKeyDown={handleMenuKeyDown}
      className={
        isFullscreen
          ? 'absolute bottom-12 right-0 bg-background border border-border-100 rounded-lg shadow-lg p-2 min-w-24 z-[9999]'
          : 'fixed bg-background border border-border-100 rounded-lg shadow-lg p-2 min-w-24 z-[9999]'
      }
      style={
        isFullscreen
          ? undefined
          : {
              top: `${position.top}px`,
              left: `${position.left}px`,
            }
      }
    >
      {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => (
        <button
          key={speed}
          type="button"
          role="menuitemradio"
          aria-checked={playbackRate === speed}
          // Roving tabindex: arrows move between speeds, Tab leaves the menu
          tabIndex={-1}
          onClick={(event) => {
            onSpeedChange(speed);
            // Only a keyboard choice (detail 0) hands the focus back: after a
            // mouse choice the focused button would keep its tooltip open and
            // the controls showing once the pointer leaves (AE-3416)
            if (event.detail === 0) buttonRef.current?.focus();
          }}
          className={`block w-full text-left px-3 py-1 text-sm rounded hover:bg-border-50 transition-colors ${
            playbackRate === speed
              ? 'bg-primary-950 text-secondary-100 font-medium'
              : 'text-text-950'
          }`}
        >
          {speed}x
        </button>
      ))}
    </div>
  );

  // SSR-safe portal content
  const portalContent =
    showSpeedMenu &&
    globalThis.window !== undefined &&
    globalThis.document !== undefined &&
    !!globalThis.document?.body
      ? createPortal(menuContent, globalThis.document.body)
      : null;

  return (
    <div className="relative" ref={speedMenuContainerRef}>
      <PlayerTooltip label="Velocidade de reprodução">
        <IconButton
          ref={buttonRef}
          icon={<GaugeIcon size={iconSize} />}
          onClick={onToggleMenu}
          aria-label="Velocidade de reprodução"
          aria-haspopup="menu"
          aria-expanded={showSpeedMenu}
          className="!bg-transparent !text-white hover:!bg-white/20"
        />
      </PlayerTooltip>
      {showSpeedMenu && (isFullscreen ? menuContent : portalContent)}
    </div>
  );
};

/**
 * Video player component with controls and progress tracking
 * Integrates with backend lesson progress system
 *
 * @param props - VideoPlayer component props
 * @returns Video player element with controls
 */
const VideoPlayer = ({
  src,
  hlsSrc,
  poster,
  subtitles,
  title,
  subtitle: subtitleText,
  hideHeader = false,
  initialTime = 0,
  onTimeUpdate,
  onProgress,
  onPause,
  onVideoComplete,
  onEnded,
  autoPlay = false,
  mediaPending = false,
  overlay,
  isCinemaMode = false,
  onToggleCinemaMode,
  className,
  autoSave = true,
  storageKey = 'video-progress',
  userId,
  downloadContent,
  showDownloadButton = false,
  onDownloadStart,
  onDownloadComplete,
  onDownloadError,
  pauseOnBackground = true,
  allowPictureInPicture = false,
  seekRequest,
  fullscreenRequest,
}: VideoPlayerProps) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  // Read when hls.js starts loading: by then the resume getter is set below.
  const getStartTimeRef = useRef<() => number | undefined>(() => undefined);
  const hlsSource = useHlsSource({
    videoRef,
    src,
    hlsSrc,
    mediaKey: storageKey ?? src,
    getStartTime: () => getStartTimeRef.current(),
  });
  const { isSwitchingSource } = hlsSource;
  const { isUltraSmallMobile, isTinyMobile } = useMobile();
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  // Volume e mudo vivem em um store persistido (não em estado local): o valor
  // escolhido pelo usuário precisa sobreviver à troca de vídeo/aula e valer
  // para qualquer player montado depois — inclusive o podcast —, em vez de
  // voltar a 100% a cada mídia.
  const { volume, isMuted, setVolume, setIsMuted } = useMediaVolumePreference();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isPictureInPicture, setIsPictureInPicture] = useState(false);
  const [canPictureInPicture, setCanPictureInPicture] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [hasCompleted, setHasCompleted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(false);
  const [subtitlesValidation, setSubtitlesValidation] = useState<
    'idle' | 'validating' | 'valid' | 'invalid'
  >('idle');

  /**
   * Estado da retomada desta mídia: `pending` enquanto a posição salva ainda
   * precisa ser aplicada, `done` depois que o `<video>` já a aceitou.
   *
   * É um ref, e não estado, porque é exatamente o que impede o restore de
   * rodar de novo no meio da reprodução (ver `applyResumeTime`).
   */
  const resumeStateRef = useRef<'pending' | 'done'>('pending');
  /** Espelho de `hasStarted` legível de dentro dos callbacks de mídia. */
  const hasStartedRef = useRef(false);
  /** Ensures a single autoplay attempt per media. */
  const autoPlayAttemptedRef = useRef(false);
  /**
   * Autoplay held back because the tab was hidden: it runs when the student
   * comes back, so the next lesson never starts playing unseen.
   */
  const pendingAutoPlayRef = useRef(false);
  /**
   * Play pressed while the element still holds the previous media: starting
   * it would play the old video, and loading the new one would drop the play
   * anyway. It runs once the new media loads (see `handleLoadedMetadata`).
   */
  const requestedPlayRef = useRef(false);
  const mediaPendingRef = useRef(mediaPending);
  useEffect(() => {
    mediaPendingRef.current = mediaPending;
  }, [mediaPending]);

  // Reset completion flag when changing videos.
  //
  // `storageKey` is part of the identity here because two different items can
  // legitimately share the same `src` (for example, two lessons built from the
  // same recording). Keying the reset on `src` alone left `hasCompleted` set
  // when the consumer swapped to such an item, and `onVideoComplete` never
  // fired again for it.
  useEffect(() => {
    setHasCompleted(false);
    setHasStarted(false);
    hasStartedRef.current = false;
    autoPlayAttemptedRef.current = false;
    pendingAutoPlayRef.current = false;
    // The page may swap the media without remounting (lesson queue): loading a
    // new source pauses the element without a `pause` event, so the playback
    // state would keep showing the previous video. A play the student already
    // asked for this media keeps showing until it runs.
    setIsPlaying(requestedPlayRef.current);
    setCurrentTime(0);
    setDuration(0);
    // Mídia nova, retomada nova: é a troca de mídia — e só ela — que libera
    // um novo restore de posição.
    resumeStateRef.current = 'pending';
  }, [src, storageKey]);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [showSpeedMenu, setShowSpeedMenu] = useState(false);
  const [showQualityMenu, setShowQualityMenu] = useState(false);
  const lastSaveTimeRef = useRef(0);
  const trackRef = useRef<HTMLTrackElement>(null);
  const controlsTimeoutRef = useRef<number | null>(null);
  const lastMousePositionRef = useRef({ x: 0, y: 0 });

  /**
   * Check if user is currently interacting with controls
   */
  const isUserInteracting = useCallback(() => {
    // Check if the speed or the quality menu is open
    if (showSpeedMenu || showQualityMenu) {
      return true;
    }

    // Check if any control element has focus
    const activeElement = document.activeElement;
    const videoContainer = videoRef.current?.parentElement;

    if (activeElement && videoContainer?.contains(activeElement)) {
      // Ignore the video element itself - it should not prevent control hiding
      if (activeElement === videoRef.current) {
        return false;
      }

      // Check if focused element is a control (button, input, etc.)
      const isControl = activeElement.matches('button, input, [tabindex]');
      if (isControl) {
        return true;
      }
    }

    return false;
  }, [showSpeedMenu, showQualityMenu]);

  /**
   * Clear controls timeout
   */
  const clearControlsTimeout = useCallback(() => {
    if (controlsTimeoutRef.current) {
      clearTimeout(controlsTimeoutRef.current);
      controlsTimeoutRef.current = null;
    }
  }, []);

  /**
   * Show controls and set auto-hide timer
   */
  const showControlsWithTimer = useCallback(() => {
    setShowControls(true);
    clearControlsTimeout();

    // In fullscreen mode, only hide if video is playing
    if (isFullscreen) {
      if (isPlaying) {
        controlsTimeoutRef.current = globalThis.setTimeout(() => {
          setShowControls(false);
        }, CONTROLS_HIDE_TIMEOUT) as unknown as number;
      }
    } else {
      // In normal mode, always set a timer to hide controls
      controlsTimeoutRef.current = globalThis.setTimeout(() => {
        setShowControls(false);
      }, CONTROLS_HIDE_TIMEOUT) as unknown as number;
    }
  }, [isFullscreen, isPlaying, clearControlsTimeout]);

  /**
   * Handle mouse move with position detection
   */
  const handleMouseMove = useCallback(
    (event: MouseEvent) => {
      const currentX = event.clientX;
      const currentY = event.clientY;
      const lastPos = lastMousePositionRef.current;

      // Check if mouse actually moved (minimum 5px threshold)
      const hasMoved =
        Math.abs(currentX - lastPos.x) > 5 ||
        Math.abs(currentY - lastPos.y) > 5;

      if (hasMoved) {
        lastMousePositionRef.current = { x: currentX, y: currentY };
        showControlsWithTimer();
      }
    },
    [showControlsWithTimer]
  );

  /**
   * Handle mouse enter to show controls with appropriate timer logic
   */
  const handleMouseEnter = useCallback(() => {
    showControlsWithTimer();
  }, [showControlsWithTimer]);

  /**
   * Handle mouse leave to hide controls faster
   */
  const handleMouseLeave = useCallback(() => {
    const userInteracting = isUserInteracting();
    clearControlsTimeout();

    // Hide controls when mouse leaves, except when in fullscreen or user is interacting
    if (!isFullscreen && !userInteracting) {
      // Use shorter timeout when mouse leaves
      controlsTimeoutRef.current = globalThis.setTimeout(() => {
        setShowControls(false);
      }, LEAVE_HIDE_TIMEOUT) as unknown as number;
    }
  }, [isFullscreen, clearControlsTimeout, isUserInteracting]);

  /**
   * Apply the saved volume/mute preference to the video element.
   *
   * `src` is a dependency so a newly loaded video also starts at the volume the
   * user last chose, including when the consumer swaps the source in place
   * instead of remounting the player.
   */
  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.volume = volume;
      videoRef.current.muted = isMuted;
    }
  }, [volume, isMuted, src]);

  /**
   * Keep the preference in sync with volume changes we did not originate
   * (native fullscreen controls on iOS, media keys, browser-level volume).
   *
   * Registered after the effect above so the browser's own restore, which
   * happens while the element is created, cannot overwrite the stored value.
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onVolumeChange = () => {
      setVolume(video.volume);
      setIsMuted(video.muted || video.volume === 0);
    };

    video.addEventListener('volumechange', onVolumeChange);

    return () => {
      video.removeEventListener('volumechange', onVolumeChange);
    };
  }, [setVolume, setIsMuted]);

  /** Latest `onPause`, read by the media listener without re-binding it. */
  const onPauseRef = useRef(onPause);
  useEffect(() => {
    onPauseRef.current = onPause;
  }, [onPause]);

  /**
   * Synchronize isPlaying state with media events
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const onPlay = () => {
      setIsPlaying(true);
      setHasStarted(true);
      hasStartedRef.current = true;
    };
    const handlePause = () => {
      setIsPlaying(false);
      // A quality switch pauses the element while it swaps sources; that is
      // not the student pausing.
      if (isSwitchingSource()) return;
      onPauseRef.current?.(
        video.currentTime,
        Number.isFinite(video.duration) ? video.duration : 0
      );
    };
    const onEnded = () => setIsPlaying(false);

    video.addEventListener('play', onPlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('ended', onEnded);

    return () => {
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('ended', onEnded);
    };
  }, [isSwitchingSource]);

  /**
   * Set iOS/Safari inline playback attributes imperatively
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // Ensure inline playback on iOS/Safari
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
  }, []);

  /**
   * Handle controls auto-hide when play state changes
   */
  useEffect(() => {
    if (isPlaying) {
      // Start timer when video starts playing
      showControlsWithTimer();
    } else {
      // Keep controls visible when paused only in fullscreen
      clearControlsTimeout();
      if (isFullscreen) {
        setShowControls(true);
      } else {
        // In normal mode (not fullscreen), initialize timer even when paused
        // This ensures controls will hide properly from the start
        showControlsWithTimer();
      }
    }
  }, [isPlaying, isFullscreen, showControlsWithTimer, clearControlsTimeout]);

  /**
   * Handle fullscreen state changes from browser events
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleFullscreenChange = () => {
      const isCurrentlyFullscreen = !!document.fullscreenElement;
      setIsFullscreen(isCurrentlyFullscreen);

      // Show controls when entering fullscreen, hide after timeout if playing
      if (isCurrentlyFullscreen) {
        showControlsWithTimer();
      }
    };

    // Safari iOS-specific fullscreen event handlers
    const handleWebkitBeginFullscreen = () => {
      setIsFullscreen(true);
      showControlsWithTimer();
    };

    const handleWebkitEndFullscreen = () => {
      setIsFullscreen(false);
    };

    // Standard fullscreen events
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    // Safari iOS fullscreen events
    video.addEventListener(
      'webkitbeginfullscreen',
      handleWebkitBeginFullscreen
    );
    video.addEventListener('webkitendfullscreen', handleWebkitEndFullscreen);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      video.removeEventListener(
        'webkitbeginfullscreen',
        handleWebkitBeginFullscreen
      );
      video.removeEventListener(
        'webkitendfullscreen',
        handleWebkitEndFullscreen
      );
    };
  }, [showControlsWithTimer]);

  /**
   * Initialize controls behavior on component mount
   * This ensures controls work correctly from the first load
   */
  useEffect(() => {
    const init = () => {
      if (!isFullscreen) {
        showControlsWithTimer();
      }
    };
    // Prefer rAF to avoid arbitrary timing if available; fall back to INIT_DELAY.
    let raf1 = 0,
      raf2 = 0,
      tid: number | undefined;
    if (globalThis.requestAnimationFrame === undefined) {
      tid = globalThis.setTimeout(init, INIT_DELAY) as unknown as number;
      return () => {
        if (tid) clearTimeout(tid);
      };
    } else {
      raf1 = requestAnimationFrame(() => {
        raf2 = requestAnimationFrame(init);
      });
      return () => {
        cancelAnimationFrame(raf1);
        cancelAnimationFrame(raf2);
      };
    }
  }, []); // Run only once on mount

  /**
   * Get initial time from props or localStorage
   */
  const getInitialTime = useCallback((): number | undefined => {
    if (!autoSave || !storageKey) {
      return Number.isFinite(initialTime) && initialTime >= 0
        ? initialTime
        : undefined;
    }

    const scopedKey = userId ? `${storageKey}-${userId}` : storageKey;
    const saved = Number(
      localStorage.getItem(`${scopedKey}-${src}`) || Number.NaN
    );
    const hasValidInitial = Number.isFinite(initialTime) && initialTime >= 0;
    const hasValidSaved = Number.isFinite(saved) && saved >= 0;

    if (hasValidInitial) return initialTime;
    if (hasValidSaved) return saved;
    return undefined;
  }, [autoSave, storageKey, userId, src, initialTime]);

  /**
   * Última versão de `getInitialTime`, lida sem amarrar a retomada à
   * identidade do callback.
   */
  const getInitialTimeRef = useRef(getInitialTime);
  useEffect(() => {
    getInitialTimeRef.current = getInitialTime;
  }, [getInitialTime]);
  getStartTimeRef.current = () => getInitialTimeRef.current();

  /**
   * Aplica a posição de retomada — no máximo uma vez por mídia, sempre antes
   * de a reprodução começar.
   *
   * O que estava acontecendo: `initialTime` é realimentado pelo consumidor com
   * o valor que ele recebe de `onTimeUpdate` (a página da aula guarda o
   * `lastWatchedTimestamp` e devolve a cada 2s). Com o restore num efeito
   * dependente de `getInitialTime` — que muda junto com `initialTime` —, cada
   * atualização dessas virava uma escrita em `video.currentTime` no meio da
   * reprodução. Toda escrita em `currentTime` é um seek: o browser descarta o
   * buffer decodificado e volta a bufferizar daquele ponto. Resultado, um
   * engasgo a cada 2 segundos num arquivo que não tem defeito nenhum.
   *
   * Por isso a retomada agora é um evento da mídia, não uma reação a props:
   * `resumeStateRef` só volta a `pending` quando `src`/`storageKey` mudam.
   */
  const applyResumeTime = useCallback(() => {
    const video = videoRef.current;
    if (!video || resumeStateRef.current === 'done') return;
    // The element still holds the previous lesson's media: React already
    // removed `src` and the HLS source of the new one attaches later. Seeking
    // now would move the old media and use up this lesson's resume point;
    // `loadedmetadata` of the new media applies it.
    if (video.readyState >= 1 && !video.getAttribute('src')) return;

    // Depois que o aluno deu play, a posição dele é a que vale — não a salva.
    if (hasStartedRef.current) {
      resumeStateRef.current = 'done';
      return;
    }

    const start = getInitialTimeRef.current();
    const isUsable =
      start !== undefined &&
      Number.isFinite(start) &&
      start > 0 &&
      // Retomar no fim deixaria o vídeo parado no último frame, com cara de
      // travado; nesse caso é melhor começar do zero.
      (!Number.isFinite(video.duration) || start < video.duration - 0.5);

    if (!isUsable) {
      resumeStateRef.current = 'done';
      return;
    }

    video.currentTime = start;
    setCurrentTime(start);

    // Sem metadados o browser trata a atribuição como "posição inicial padrão"
    // e alguns a descartam no load; só damos a retomada por concluída quando
    // existe uma linha de tempo de verdade. Até lá, `loadedmetadata` repete.
    if (video.readyState >= 1) {
      resumeStateRef.current = 'done';
    }
  }, []);

  // Tentativa na montagem/troca de mídia: cobre o caso em que os metadados já
  // chegaram (vídeo em cache, player remontado) e o evento não vai mais vir.
  useEffect(() => {
    applyResumeTime();
  }, [applyResumeTime, src, storageKey]);

  /**
   * Save progress to localStorage periodically
   */
  const saveProgress = useCallback(
    (time: number) => {
      if (!autoSave || !storageKey) return;

      const now = Date.now();
      if (now - lastSaveTimeRef.current > 5000) {
        const scopedKey = userId ? `${storageKey}-${userId}` : storageKey;
        localStorage.setItem(`${scopedKey}-${src}`, time.toString());
        lastSaveTimeRef.current = now;
      }
    },
    [autoSave, storageKey, userId, src]
  );

  /**
   * Handle play/pause toggle
   */
  const togglePlayPause = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;

    // Pressed again before the new media loaded: the student changed their
    // mind.
    if (requestedPlayRef.current) {
      requestedPlayRef.current = false;
      setIsPlaying(false);
      return;
    }

    if (!video.paused) {
      video.pause();
      return;
    }

    // The page is swapping the media, or the new HLS source has not attached
    // yet (`src` already gone, the previous media still loaded).
    const holdsPreviousMedia =
      mediaPendingRef.current ||
      (video.readyState >= 1 && !video.getAttribute('src'));
    if (holdsPreviousMedia) {
      requestedPlayRef.current = true;
      setIsPlaying(true);
      return;
    }

    try {
      await video.play();
    } catch {
      // Playback prevented (e.g., autoplay policy); keep state unchanged.
    }
  }, []);

  /**
   * Handle volume change
   */
  const handleVolumeChange = useCallback(
    (newVolume: number) => {
      const video = videoRef.current;
      if (!video) return;

      const volumeValue = newVolume / 100; // Convert 0-100 to 0-1
      video.volume = volumeValue;
      setVolume(volumeValue);

      // Auto mute/unmute based on volume
      const shouldMute = volumeValue === 0;
      const shouldUnmute = volumeValue > 0 && isMuted;

      if (shouldMute) {
        video.muted = true;
        setIsMuted(true);
      } else if (shouldUnmute) {
        video.muted = false;
        setIsMuted(false);
      }
    },
    [isMuted, setVolume, setIsMuted]
  );

  /**
   * Handle mute toggle
   */
  const toggleMute = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;

    if (isMuted) {
      // Unmute: restore volume or set to 50% if it was 0
      const restoreVolume = volume > 0 ? volume : UNMUTE_FALLBACK_VOLUME;
      video.volume = restoreVolume;
      video.muted = false;
      setVolume(restoreVolume);
      setIsMuted(false);
    } else {
      // Mute: set volume to 0 and mute
      video.muted = true;
      setIsMuted(true);
    }
  }, [isMuted, volume, setVolume, setIsMuted]);

  /**
   * Handle video seek
   */
  const handleSeek = useCallback((newTime: number) => {
    const video = videoRef.current;
    if (video && Number.isFinite(newTime)) {
      video.currentTime = newTime;
      // A barra é um input controlado: sem o valor exato aqui, o `timeupdate`
      // (que só reporta o segundo cheio) devolveria o thumb para o passo
      // anterior durante o arraste.
      setCurrentTime(newTime);
    }
  }, []);

  /**
   * Detect if running on Safari iOS
   */
  const isSafariIOS = useCallback((): boolean => {
    const ua = navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/.test(ua);
    const isWebKit = /WebKit/.test(ua);
    const isNotChrome = !/CriOS|Chrome/.test(ua);
    return isIOS && isWebKit && isNotChrome;
  }, []);

  /**
   * Handle fullscreen toggle
   */
  const toggleFullscreen = useCallback(() => {
    const video = videoRef.current;
    const container = video?.parentElement;
    if (!video || !container) return;

    // Safari iOS requires using webkitEnterFullscreen on video element
    if (isSafariIOS()) {
      // Type assertion for Safari-specific API
      const videoElement = video as HTMLVideoElement & {
        webkitEnterFullscreen?: () => void;
        webkitExitFullscreen?: () => void;
        webkitDisplayingFullscreen?: boolean;
      };

      if (!isFullscreen && videoElement.webkitEnterFullscreen) {
        videoElement.webkitEnterFullscreen();
      } else if (isFullscreen && videoElement.webkitExitFullscreen) {
        videoElement.webkitExitFullscreen();
      }
    } else if (!isFullscreen && container.requestFullscreen) {
      // Standard fullscreen API for other browsers. The returned promise can
      // reject (e.g. document not active after a tab switch); swallow it.
      container.requestFullscreen().catch(() => {});
    } else if (isFullscreen && document.exitFullscreen) {
      document.exitFullscreen().catch(() => {});
    }
  }, [isFullscreen, isSafariIOS]);

  // The requests already applied. The ones the player mounts with count as
  // applied: a request is something that happens after the player is on screen.
  const appliedSeekIdRef = useRef(seekRequest?.id);
  const appliedFullscreenRef = useRef(fullscreenRequest);

  /**
   * Applies a new seek request: plays from the asked second
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!seekRequest || !video || seekRequest.id === appliedSeekIdRef.current) {
      return;
    }
    appliedSeekIdRef.current = seekRequest.id;
    handleSeek(seekRequest.seconds);
    if (video.paused) video.play()?.catch(() => {});
  }, [seekRequest, handleSeek]);

  /**
   * Applies a new fullscreen request: fullscreen, playing
   */
  useEffect(() => {
    const video = videoRef.current;
    if (
      fullscreenRequest === undefined ||
      !video ||
      fullscreenRequest === appliedFullscreenRef.current
    ) {
      return;
    }
    appliedFullscreenRef.current = fullscreenRequest;
    if (!isFullscreen) toggleFullscreen();
    if (video.paused) video.play()?.catch(() => {});
  }, [fullscreenRequest, isFullscreen, toggleFullscreen]);

  /**
   * Handle playback speed change
   */
  const handleSpeedChange = useCallback((speed: number) => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
      setPlaybackRate(speed);
      setShowSpeedMenu(false);
    }
  }, []);

  /**
   * Toggle speed menu visibility
   */
  const toggleSpeedMenu = useCallback(() => {
    setShowSpeedMenu(!showSpeedMenu);
  }, [showSpeedMenu]);

  /**
   * Toggle captions visibility
   */
  const toggleCaptions = useCallback(() => {
    if (
      !trackRef.current?.track ||
      !subtitles ||
      subtitlesValidation !== 'valid'
    )
      return;

    const newShowCaptions = !showCaptions;
    setShowCaptions(newShowCaptions);

    // Control track mode programmatically - we already validated subtitles above
    trackRef.current.track.mode = newShowCaptions ? 'showing' : 'hidden';
  }, [showCaptions, subtitles, subtitlesValidation]);

  /**
   * Check video completion and fire callback
   */
  const checkVideoCompletion = useCallback(
    (progressPercent: number) => {
      if (progressPercent >= 95 && !hasCompleted) {
        setHasCompleted(true);
        onVideoComplete?.();
      }
    },
    [hasCompleted, onVideoComplete]
  );

  /**
   * Handle time update
   */
  const handleTimeUpdate = useCallback(() => {
    const video = videoRef.current;
    // Mid source change the element reports 0: not real progress.
    if (!video || isSwitchingSource()) return;

    const current = video.currentTime;

    // `timeupdate` dispara ~4x por segundo, e a UI só mostra segundos inteiros
    // (`formatTime` trunca). Re-renderizar o player a cada evento gastaria
    // três renders inúteis por segundo no mesmo thread que decodifica o vídeo
    // — custo que aparece como queda de frames. Sai apenas quando o segundo
    // exibido muda de fato; `handleSeek` cuida da precisão ao arrastar.
    setCurrentTime((previous) =>
      Math.floor(previous) === Math.floor(current) ? previous : current
    );

    // Save progress periodically
    saveProgress(current);

    // Fire callbacks
    onTimeUpdate?.(current, duration);

    if (duration > 0) {
      const progressPercent = (current / duration) * 100;
      onProgress?.(progressPercent);
      checkVideoCompletion(progressPercent);
    }
  }, [
    duration,
    saveProgress,
    onTimeUpdate,
    onProgress,
    checkVideoCompletion,
    isSwitchingSource,
  ]);

  /**
   * Handle loaded metadata
   */
  const handleLoadedMetadata = useCallback(() => {
    if (!videoRef.current) return;

    setDuration(videoRef.current.duration);
    // Loading a media sets the element back to 1x; the speed the student
    // picked carries over to the next one, as the menu still shows it. Only
    // when the load did reset it: a quality switch restores its own.
    if (
      videoRef.current.playbackRate === videoRef.current.defaultPlaybackRate &&
      videoRef.current.playbackRate !== playbackRate
    ) {
      videoRef.current.playbackRate = playbackRate;
    }
    // Agora existe linha de tempo: é aqui que o seek de retomada realmente
    // pega, e é a última vez que ele acontece nesta mídia.
    applyResumeTime();

    // The play the student pressed while this media was on its way, after
    // resuming like the autoplay below (which it replaces).
    if (requestedPlayRef.current) {
      requestedPlayRef.current = false;
      autoPlayAttemptedRef.current = true;
      togglePlayPause();
      return;
    }

    // After resuming, so it doesn't start from zero and then jump. If the
    // browser blocks it, `togglePlayPause` absorbs the rejection and the
    // center play button stays visible.
    if (autoPlay && !autoPlayAttemptedRef.current) {
      autoPlayAttemptedRef.current = true;
      // In picture-in-picture the student still sees the video, so it plays.
      if (document.hidden && !document.pictureInPictureElement) {
        pendingAutoPlayRef.current = true;
      } else {
        togglePlayPause();
      }
    }
  }, [applyResumeTime, autoPlay, togglePlayPause, playbackRate]);

  const handleLoadedMetadataRef = useRef(handleLoadedMetadata);
  useEffect(() => {
    handleLoadedMetadataRef.current = handleLoadedMetadata;
  }, [handleLoadedMetadata]);

  // A new item can reuse the file already loaded (two lessons built from the
  // same recording). Setting the same `src` does not reload the element, so no
  // `loadedmetadata` comes: start the new item from the beginning and run the
  // same start-up (resume, autoplay) here. A different `src` resets
  // `readyState` before this runs, and the real event takes over.
  const isFirstMediaRef = useRef(true);
  useEffect(() => {
    if (isFirstMediaRef.current) {
      isFirstMediaRef.current = false;
      return;
    }
    const video = videoRef.current;
    // Only when the element really keeps the media it has. With HLS the source
    // is decided after this runs: meanwhile React has removed `src`, but the
    // element still holds the previous lesson's media, which must not take
    // the new lesson's resume point and autoplay.
    if (!video || video.readyState < 1 || !video.getAttribute('src')) return;
    video.currentTime = 0;
    setCurrentTime(0);
    setDuration(video.duration);
    handleLoadedMetadataRef.current();
  }, [src, storageKey]);

  // Runs the autoplay held back while the tab was hidden, unless the student
  // already started the video some other way.
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden || !pendingAutoPlayRef.current) return;
      pendingAutoPlayRef.current = false;
      if (videoRef.current?.paused && !hasStartedRef.current) {
        togglePlayPause();
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);
    return () =>
      document.removeEventListener('visibilitychange', handleVisibility);
  }, [togglePlayPause]);

  /**
   * Hands the end-of-video actions to the consumer. `hasCompleted` is not
   * reset: replaying does not fire `onVideoComplete` again.
   */
  const handleEnded = useCallback(() => {
    const rewind = () => {
      const video = videoRef.current;
      if (!video) return;
      video.pause();
      video.currentTime = 0;
      setCurrentTime(0);
    };
    const replay = async () => {
      rewind();
      try {
        await videoRef.current?.play();
      } catch {
        // Blocked by the browser: the center play button stays visible.
      }
    };

    onEnded?.({ replay, rewind });
  }, [onEnded]);

  /**
   * Validate subtitles URL before showing the button
   */
  useEffect(() => {
    const controller = new AbortController();

    const validateSubtitles = async () => {
      // If no subtitles, mark as idle
      if (!subtitles) {
        setSubtitlesValidation('idle');
        return;
      }

      // Start validation
      setSubtitlesValidation('validating');

      try {
        // Check if it's a data URL (inline VTT)
        if (subtitles.startsWith('data:')) {
          setSubtitlesValidation('valid');
          return;
        }

        // Fetch the subtitles file to validate it
        const response = await fetch(subtitles, {
          method: 'HEAD',
          signal: controller.signal,
        });

        if (response.ok) {
          // Optionally check content type
          const contentType = response.headers.get('content-type');
          const isValidType =
            !contentType ||
            contentType.includes('text/vtt') ||
            contentType.includes('text/plain') ||
            contentType.includes('application/octet-stream');

          if (isValidType) {
            setSubtitlesValidation('valid');
          } else {
            setSubtitlesValidation('invalid');
            console.warn(
              `Subtitles URL has invalid content type: ${contentType}`
            );
          }
        } else {
          setSubtitlesValidation('invalid');
          console.warn(
            `Subtitles URL returned status: ${response.status} ${response.statusText}`
          );
        }
      } catch (error) {
        // Ignore AbortError - it's expected when cleaning up
        if (error instanceof Error && error.name === 'AbortError') {
          return;
        }
        console.warn('Subtitles URL validation failed:', error);
        setSubtitlesValidation('invalid');
      }
    };

    validateSubtitles();

    // Cleanup: abort ongoing fetch to prevent stale updates
    return () => {
      controller.abort();
    };
  }, [subtitles]);

  /**
   * Initialize track mode when track is available
   */
  useEffect(() => {
    if (trackRef.current?.track) {
      // Set initial mode based on showCaptions state and subtitle availability
      trackRef.current.track.mode =
        showCaptions && subtitles && subtitlesValidation === 'valid'
          ? 'showing'
          : 'hidden';
    }
  }, [subtitles, showCaptions, subtitlesValidation]);

  /**
   * Detects picture-in-picture support and keeps the button state in sync
   * with the floating window, which can also be closed from its own controls.
   * Play and pause done in the window already reach the player through the
   * `<video>` play/pause listeners.
   */
  useEffect(() => {
    const video = videoRef.current;
    if (!allowPictureInPicture || !video) {
      setCanPictureInPicture(false);
      return;
    }

    setCanPictureInPicture(supportsPictureInPicture(video));

    const handleEnter = () => setIsPictureInPicture(true);
    const handleLeave = () => setIsPictureInPicture(false);
    const handlePresentationModeChange = () =>
      setIsPictureInPicture(
        (video as PresentationModeVideo).webkitPresentationMode ===
          'picture-in-picture'
      );

    video.addEventListener('enterpictureinpicture', handleEnter);
    video.addEventListener('leavepictureinpicture', handleLeave);
    video.addEventListener(
      'webkitpresentationmodechanged',
      handlePresentationModeChange
    );

    return () => {
      video.removeEventListener('enterpictureinpicture', handleEnter);
      video.removeEventListener('leavepictureinpicture', handleLeave);
      video.removeEventListener(
        'webkitpresentationmodechanged',
        handlePresentationModeChange
      );
    };
  }, [allowPictureInPicture]);

  /**
   * Opens or closes the floating window. Uses the standard API when present
   * and falls back to Safari's presentation mode. The returned promises can
   * reject (no user gesture, document not active); there is nothing to do
   * then, the button just stays as it was.
   */
  const togglePictureInPicture = useCallback(() => {
    const video = videoRef.current as PresentationModeVideo | null;
    if (!video) return;

    if (
      document.pictureInPictureEnabled &&
      typeof video.requestPictureInPicture === 'function'
    ) {
      if (document.pictureInPictureElement === video) {
        document.exitPictureInPicture().catch(() => {});
      } else {
        video.requestPictureInPicture().catch(() => {});
      }
      return;
    }

    if (video.webkitSetPresentationMode) {
      video.webkitSetPresentationMode(
        video.webkitPresentationMode === 'picture-in-picture'
          ? 'inline'
          : 'picture-in-picture'
      );
    }
  }, []);

  /**
   * Pauses the video when the tab is hidden or the window loses focus, unless
   * picture-in-picture is allowed.
   */
  const pausesInBackground = pauseOnBackground && !allowPictureInPicture;

  useEffect(() => {
    const pauseVideo = () => {
      if (isPlaying && videoRef.current) {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) pauseVideo();
    };

    if (pausesInBackground) {
      document.addEventListener('visibilitychange', handleVisibilityChange);
      globalThis.addEventListener('blur', pauseVideo);
    }

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      globalThis.removeEventListener('blur', pauseVideo);
      // Clean up timers on unmount
      clearControlsTimeout();
    };
  }, [isPlaying, clearControlsTimeout, pausesInBackground]);

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  /**
   * Get responsive icon size based on screen size
   */
  const getIconSize = useCallback(() => {
    if (isTinyMobile) return 18;
    if (isUltraSmallMobile) return 20;
    return 24;
  }, [isTinyMobile, isUltraSmallMobile]);

  /**
   * Get responsive padding classes for controls
   */
  const getControlsPadding = useCallback(() => {
    if (isTinyMobile) return 'px-2 pb-2 pt-1';
    if (isUltraSmallMobile) return 'px-3 pb-3 pt-1';
    return 'px-4 pb-4';
  }, [isTinyMobile, isUltraSmallMobile]);

  /**
   * Get responsive gap classes for controls
   */
  const getControlsGap = useCallback(() => {
    if (isTinyMobile) return 'gap-1';
    if (isUltraSmallMobile) return 'gap-2';
    return 'gap-4';
  }, [isTinyMobile, isUltraSmallMobile]);

  /**
   * Get responsive padding for progress bar
   */
  const getProgressBarPadding = useCallback(() => {
    if (isTinyMobile) return 'px-2 pb-1';
    if (isUltraSmallMobile) return 'px-3 pb-1';
    return 'px-4 pb-2';
  }, [isTinyMobile, isUltraSmallMobile]);

  /**
   * Get responsive positioning classes for center play button
   */
  const getCenterPlayButtonPosition = useCallback(() => {
    if (isTinyMobile) return 'items-center justify-center -translate-y-12';
    if (isUltraSmallMobile) return 'items-center justify-center -translate-y-8';
    return 'items-center justify-center';
  }, [isTinyMobile, isUltraSmallMobile]);

  /**
   * Barra de controles visível.
   *
   * A barra some por `opacity-0`, mas continua no DOM e focável — dá para
   * chegar nela por Tab enquanto está invisível. Aí as teclas até funcionam
   * (as setas mudam o volume, por exemplo), só que nada aparece na tela e a
   * impressão é de que o controle está quebrado.
   *
   * Manter a barra acesa enquanto o foco estiver dentro dela resolve sem
   * torná-la inalcançável: escondê-la de verdade (`invisible`) impediria o Tab
   * de entrar, e aí não haveria foco para revelá-la de volta.
   */
  const [controlsHaveFocus, setControlsHaveFocus] = useState(false);
  const controlsVisible = showControls || controlsHaveFocus;
  const bottomControlsRef = useRef<HTMLDivElement>(null);

  /**
   * The speed and quality options live in a portal, and React brings their
   * focus up to the bar. A mouse choice closes the menu with the option still
   * focused, and removing a focused element fires no blur: without this the
   * bar would stay lit for good once the pointer leaves (AE-3416).
   */
  useEffect(() => {
    if (showSpeedMenu || showQualityMenu) return;
    if (!bottomControlsRef.current?.contains(document.activeElement)) {
      setControlsHaveFocus(false);
    }
  }, [showSpeedMenu, showQualityMenu]);

  /** Handlers de foco da barra; `onBlur` só apaga ao sair do subtree. */
  const controlsFocusProps = {
    onFocus: () => setControlsHaveFocus(true),
    onBlur: (event: FocusEvent<HTMLDivElement>) => {
      if (!event.currentTarget.contains(event.relatedTarget)) {
        setControlsHaveFocus(false);
      }
    },
  };

  /**
   * Calculate bottom controls opacity based on state
   */
  const getBottomControlsOpacity = useCallback(() => {
    return controlsVisible ? 'opacity-100' : 'opacity-0';
  }, [controlsVisible]);

  /**
   * Seek video backward
   */
  const seekBackward = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime -= 10;
    }
  }, []);

  /**
   * Seek video forward
   */
  const seekForward = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.currentTime += 10;
    }
  }, []);

  /**
   * Increase volume
   */
  const increaseVolume = useCallback(() => {
    handleVolumeChange(Math.min(100, volume * 100 + 10));
  }, [handleVolumeChange, volume]);

  /**
   * Decrease volume
   */
  const decreaseVolume = useCallback(() => {
    handleVolumeChange(Math.max(0, volume * 100 - 10));
  }, [handleVolumeChange, volume]);

  /**
   * Single shortcut listener, on `document`, so it works with focus anywhere
   * on the page and also in fullscreen.
   */
  const hasOverlay = Boolean(overlay);
  const hasValidSubtitles =
    Boolean(subtitles) && subtitlesValidation === 'valid';
  useEffect(() => {
    const handleKeyDown = (e: globalThis.KeyboardEvent) => {
      const video = videoRef.current;
      if (!video || shouldIgnoreShortcut(e, video)) return;

      const target = e.target as Element;
      const isOnVideo = target === video;
      // The countdown covers the player: playing now would restart the video behind it.
      const playback = hasOverlay ? () => undefined : togglePlayPause;
      const spaceBelongsToTarget = target.closest?.(SPACE_ACTIVATED_SELECTOR);

      const videoFocusKeys: Record<string, () => void | Promise<void>> = {
        Enter: playback,
        ArrowLeft: seekBackward,
        ArrowRight: seekForward,
        ArrowUp: increaseVolume,
        ArrowDown: decreaseVolume,
      };
      const pageKeys: Record<string, () => void | Promise<void>> = {
        m: toggleMute,
        f: toggleFullscreen,
        // Cinema mode is a layout of the page, which fullscreen hides (AE-3417)
        ...(onToggleCinemaMode && !isFullscreen && { t: onToggleCinemaMode }),
        ...(hasValidSubtitles && { c: toggleCaptions }),
        ...(!spaceBelongsToTarget && { ' ': playback }),
      };

      const handler =
        (isOnVideo ? videoFocusKeys[e.key] : undefined) ??
        pageKeys[e.key.toLowerCase()];
      if (!handler) return;

      e.preventDefault();
      // Holding a key only repeats the arrows, never toggles play or fullscreen.
      if (e.repeat && !e.key.startsWith('Arrow')) return;

      showControlsWithTimer();
      handler();
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    hasOverlay,
    hasValidSubtitles,
    toggleCaptions,
    onToggleCinemaMode,
    isFullscreen,
    showControlsWithTimer,
    togglePlayPause,
    seekBackward,
    seekForward,
    increaseVolume,
    decreaseVolume,
    toggleMute,
    toggleFullscreen,
  ]);

  const groupedSubTitleValid = subtitles && subtitlesValidation === 'valid';
  const showPoster = Boolean(poster) && !hasStarted;

  useCaptionPosition({
    trackRef,
    controlsVisible,
    enabled: Boolean(groupedSubTitleValid) && showCaptions,
    isUltraSmallMobile,
    isTinyMobile,
  });

  return (
    <div className={cn('flex flex-col', className)}>
      {/* Integrated Header */}
      {!hideHeader && (title || subtitleText) && (
        <div className="bg-subject-1 px-8 py-4 flex items-end justify-between min-h-20">
          <div className="flex flex-col gap-1">
            {title && (
              <Text
                as="h2"
                size="lg"
                weight="bold"
                color="text-text-900"
                className="leading-5 tracking-wide"
              >
                {title}
              </Text>
            )}
            {subtitleText && (
              <Text
                as="p"
                size="sm"
                weight="normal"
                color="text-text-600"
                className="leading-5"
              >
                {subtitleText}
              </Text>
            )}
          </div>

          {/* Download Button */}
          {showDownloadButton && downloadContent && (
            <DownloadButton
              content={downloadContent}
              lessonTitle={title}
              onDownloadStart={onDownloadStart}
              onDownloadComplete={onDownloadComplete}
              onDownloadError={onDownloadError}
              className="flex-shrink-0"
            />
          )}
        </div>
      )}

      {/* Video Container */}
      <section
        className={cn(
          'relative w-full flex-1 min-h-0 overflow-hidden group',
          // Cinema mode: black bars on the sides of the video (Figma AE-3309).
          isCinemaMode ? 'bg-black' : 'bg-background',
          // Without the header, the video is the top of the player too.
          hideHeader && !isFullscreen ? 'rounded-xl' : 'rounded-b-xl',
          // Hide cursor when controls are hidden and video is playing
          isPlaying && !showControls
            ? 'cursor-none group-hover:cursor-default'
            : 'cursor-default'
        )}
        aria-label={
          title ? `Reprodutor de vídeo: ${title}` : 'Reprodutor de vídeo'
        }
        onMouseMove={handleMouseMove}
        onMouseEnter={handleMouseEnter}
        onTouchStart={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
      >
        {/* Video Element */}
        <video
          ref={videoRef}
          src={hlsSource.videoSrc}
          crossOrigin="anonymous"
          className="w-full h-full object-contain analytica-video"
          controlsList="nodownload"
          playsInline
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onEnded={handleEnded}
          onClick={togglePlayPause}
          tabIndex={0}
          aria-label={title ? `Vídeo: ${title}` : 'Vídeo'}
        >
          <track
            ref={trackRef}
            kind="captions"
            src={
              groupedSubTitleValid
                ? subtitles
                : 'data:text/vtt;charset=utf-8,WEBVTT'
            }
            srcLang="pt-br"
            label={
              groupedSubTitleValid
                ? 'Legendas em Português'
                : 'Sem legendas disponíveis'
            }
            default={false}
          />
        </video>

        {showPoster && (
          <img
            src={poster}
            alt={title ? `Capa: ${title}` : 'Capa do vídeo'}
            // In cinema mode the strip is wider than 16:9: the poster must not
            // be cropped, and the sides stay black as in the video.
            className={cn(
              'absolute inset-0 w-full h-full',
              isCinemaMode ? 'object-contain' : 'object-cover'
            )}
            aria-hidden="true"
          />
        )}

        {/* Center Play Button */}
        {!isPlaying && (
          <div
            className={cn(
              'absolute inset-0 flex bg-black/30 transition-opacity',
              getCenterPlayButtonPosition()
            )}
          >
            <IconButton
              icon={<PlayIcon size={32} weight="regular" className="ml-1" />}
              onClick={togglePlayPause}
              aria-label="Reproduzir vídeo"
              className="!bg-transparent !text-white !w-auto !h-auto hover:!bg-transparent hover:!text-gray-200"
            />
          </div>
        )}

        {/* Top Controls */}
        {/* Bottom Controls */}
        <div
          className={cn(
            'absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/90 to-transparent transition-opacity',
            getBottomControlsOpacity()
          )}
          ref={bottomControlsRef}
          {...controlsFocusProps}
        >
          {/* Progress Bar */}
          <ProgressBar
            currentTime={currentTime}
            duration={duration}
            progressPercentage={progressPercentage}
            onSeek={handleSeek}
            className={getProgressBarPadding()}
          />

          {/* Control Buttons */}
          <div
            className={cn(
              'flex items-center justify-between',
              getControlsPadding()
            )}
          >
            {/* Left Controls */}
            <div className={cn('flex items-center', getControlsGap())}>
              {/* Play/Pause */}
              <PlayerTooltip
                label={isPlaying ? 'Pausar' : 'Tocar'}
                shortcut="Espaço"
                align="start"
              >
                <IconButton
                  icon={
                    isPlaying ? (
                      <PauseIcon size={getIconSize()} />
                    ) : (
                      <PlayIcon size={getIconSize()} />
                    )
                  }
                  onClick={togglePlayPause}
                  aria-label={isPlaying ? 'Pausar' : 'Reproduzir'}
                  className="!bg-transparent !text-white hover:!bg-white/20"
                />
              </PlayerTooltip>

              {/* Volume */}
              <VolumeControls
                volume={volume}
                isMuted={isMuted}
                onVolumeChange={handleVolumeChange}
                onToggleMute={toggleMute}
                iconSize={getIconSize()}
                showSlider={!isUltraSmallMobile}
              />

              {/* Captions - Only show after validation is complete and valid */}
              {groupedSubTitleValid && (
                <PlayerTooltip label="Legenda" shortcut="C">
                  <IconButton
                    icon={<ClosedCaptioningIcon size={getIconSize()} />}
                    onClick={toggleCaptions}
                    // Same as mute: action in the label, state in
                    // `aria-pressed` — otherwise the only sign that subtitles
                    // are on is the icon color.
                    aria-label={
                      showCaptions ? 'Ocultar legendas' : 'Exibir legendas'
                    }
                    aria-pressed={showCaptions}
                    className={cn(
                      '!bg-transparent hover:!bg-white/20',
                      showCaptions ? '!text-primary-400' : '!text-white'
                    )}
                  />
                </PlayerTooltip>
              )}
            </div>

            {/* Right Controls */}
            <div className="flex items-center gap-4">
              {/* Time Display */}
              <Text size="sm" weight="medium" color="text-white">
                {formatTime(currentTime)} / {formatTime(duration)}
              </Text>

              {/* Speed Control */}
              <SpeedMenu
                showSpeedMenu={showSpeedMenu}
                playbackRate={playbackRate}
                onToggleMenu={toggleSpeedMenu}
                onSpeedChange={handleSpeedChange}
                iconSize={getIconSize()}
                isTinyMobile={isTinyMobile}
                isFullscreen={isFullscreen}
              />

              {/* Quality (HLS only) */}
              <QualityMenu
                qualities={hlsSource.qualities}
                selected={hlsSource.selectedQuality}
                onSelect={hlsSource.selectQuality}
                isFullscreen={isFullscreen}
                iconSize={getIconSize()}
                onOpenChange={setShowQualityMenu}
              />

              {/* Cinema mode is a layout of the page, which fullscreen hides
                  (AE-3417) */}
              {onToggleCinemaMode && !isFullscreen && (
                <PlayerTooltip
                  label={isCinemaMode ? 'Modo padrão' : 'Modo cinema'}
                  shortcut="T"
                >
                  <IconButton
                    icon={
                      isCinemaMode ? (
                        <CornersInIcon size={getIconSize()} />
                      ) : (
                        <CornersOutIcon size={getIconSize()} />
                      )
                    }
                    onClick={onToggleCinemaMode}
                    aria-label={isCinemaMode ? 'Modo padrão' : 'Modo cinema'}
                    aria-pressed={isCinemaMode}
                    className="!bg-transparent !text-white hover:!bg-white/20"
                  />
                </PlayerTooltip>
              )}

              <PlayerTooltip
                label={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
                shortcut="F"
                align="end"
              >
                <IconButton
                  icon={
                    isFullscreen ? (
                      <ArrowsInIcon size={getIconSize()} />
                    ) : (
                      <ArrowsOutIcon size={getIconSize()} />
                    )
                  }
                  onClick={toggleFullscreen}
                  aria-label={
                    isFullscreen ? 'Desativar tela cheia' : 'Ativar tela cheia'
                  }
                  className="!bg-transparent !text-white hover:!bg-white/20"
                />
              </PlayerTooltip>

              {/* Picture-in-picture: last button, only where supported */}
              {canPictureInPicture && (
                <PlayerTooltip label="Janela flutuante" align="end">
                  <IconButton
                    icon={<PictureInPictureIcon size={getIconSize()} />}
                    onClick={togglePictureInPicture}
                    aria-label={
                      isPictureInPicture
                        ? 'Sair da janela flutuante'
                        : 'Abrir em janela flutuante'
                    }
                    aria-pressed={isPictureInPicture}
                    className={cn(
                      '!bg-transparent hover:!bg-white/20',
                      isPictureInPicture ? '!text-primary-400' : '!text-white'
                    )}
                  />
                </PlayerTooltip>
              )}
            </div>
          </div>
        </div>

        {overlay}
      </section>
    </div>
  );
};

export default VideoPlayer;
