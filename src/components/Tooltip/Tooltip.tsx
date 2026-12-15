import {
  Children,
  cloneElement,
  isValidElement,
  ReactElement,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import Text from '../Text/Text';
import { cn } from '../../utils/utils';

/**
 * Tooltip position options
 */
type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

/**
 * Tooltip component props interface
 */
export interface TooltipProps {
  /** Content to display in the tooltip */
  content: ReactNode;
  /** Element that triggers the tooltip */
  children: ReactNode;
  /** Position of the tooltip relative to the trigger */
  position?: TooltipPosition;
  /** Additional className for the tooltip container */
  className?: string;
  /** Additional className for the tooltip content */
  contentClassName?: string;
  /** Whether the tooltip is disabled */
  disabled?: boolean;
  /**
   * Render the tooltip inside a React Portal attached to document.body.
   * Use this when the trigger lives inside an ancestor with `overflow:hidden`
   * (e.g. scroll containers) that would otherwise clip the tooltip.
   */
  usePortal?: boolean;
}

/**
 * Position classes for tooltip placement (non-portal mode, CSS-only)
 */
const POSITION_CLASSES: Record<TooltipPosition, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

const TOOLTIP_GAP_PX = 8;

/**
 * Compute fixed-position coordinates relative to the viewport for a given
 * trigger element and desired tooltip position.
 */
const computePortalCoords = (
  triggerRect: DOMRect,
  position: TooltipPosition,
  tooltipRect: { width: number; height: number }
): { top: number; left: number } => {
  switch (position) {
    case 'bottom':
      return {
        top: triggerRect.bottom + TOOLTIP_GAP_PX,
        left: triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2,
      };
    case 'left':
      return {
        top: triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2,
        left: triggerRect.left - tooltipRect.width - TOOLTIP_GAP_PX,
      };
    case 'right':
      return {
        top: triggerRect.top + triggerRect.height / 2 - tooltipRect.height / 2,
        left: triggerRect.right + TOOLTIP_GAP_PX,
      };
    case 'top':
    default:
      return {
        top: triggerRect.top - tooltipRect.height - TOOLTIP_GAP_PX,
        left: triggerRect.left + triggerRect.width / 2 - tooltipRect.width / 2,
      };
  }
};

/** How long a portal tooltip waits, after the pointer leaves, before closing. */
const TOOLTIP_HOVER_CLOSE_DELAY_MS = 150;

/** The least room the portal tooltip keeps from the viewport edges. */
const VIEWPORT_MARGIN_PX = 8;

/**
 * CSS mode: hides the tooltip on screen. A trigger that keeps the focus after
 * a click would otherwise show its tooltip next to the hovered one's.
 */
let hideShownTooltip: (() => void) | null = null;

/** Where the portal tooltip ended up, after fitting it in the viewport. */
type PortalPlacement = { top: number; left: number; side: TooltipPosition };

/**
 * Keeps the portal tooltip inside the viewport: moves it sideways off an
 * edge and, when "top" or "bottom" has no room, opens on the other side.
 * A long text centered on a trigger near the edge used to start off-screen.
 */
const fitPortalCoords = (
  coords: { top: number; left: number },
  triggerRect: DOMRect,
  position: TooltipPosition,
  tooltipRect: { width: number; height: number }
): PortalPlacement => {
  const maxLeft = window.innerWidth - tooltipRect.width - VIEWPORT_MARGIN_PX;
  const maxTop = window.innerHeight - tooltipRect.height - VIEWPORT_MARGIN_PX;
  let { top } = coords;
  if (position === 'top' && top < VIEWPORT_MARGIN_PX) {
    top = triggerRect.bottom + TOOLTIP_GAP_PX;
  } else if (position === 'bottom' && top > maxTop) {
    top = triggerRect.top - tooltipRect.height - TOOLTIP_GAP_PX;
  }
  top = Math.max(VIEWPORT_MARGIN_PX, Math.min(top, maxTop));
  const vertical = position === 'top' || position === 'bottom';
  let side = position;
  if (vertical) side = top >= triggerRect.bottom ? 'bottom' : 'top';
  return {
    top,
    left: Math.max(VIEWPORT_MARGIN_PX, Math.min(coords.left, maxLeft)),
    side,
  };
};

/**
 * An invisible strip over the gap between the trigger and the portal
 * tooltip, on the side the tooltip opened. The pointer crossing the gap is
 * already over the tooltip, however slowly it moves (WCAG 1.4.13).
 */
const HOVER_BRIDGE_CLASSES: Record<TooltipPosition, string> = {
  bottom:
    "before:absolute before:content-[''] before:inset-x-0 before:-top-2 before:h-2",
  top: "before:absolute before:content-[''] before:inset-x-0 before:-bottom-2 before:h-2",
  left: "before:absolute before:content-[''] before:inset-y-0 before:-right-2 before:w-2",
  right:
    "before:absolute before:content-[''] before:inset-y-0 before:-left-2 before:w-2",
};

// `w-max` keeps a short text on one line; the `max-w` makes a long one wrap
// instead of running past the viewport.
const TOOLTIP_CONTENT_CLASSES = cn(
  'w-max max-w-[min(20rem,calc(100vw-1rem))] whitespace-normal break-words',
  'px-4 py-2 rounded-lg',
  'bg-background-dark text-white',
  'text-sm font-medium',
  'shadow-[0px_3px_10px_0px_rgba(38,38,38,0.2)]',
  'transition-opacity duration-150'
);

/**
 * Tooltip component - Displays contextual information on hover/focus
 *
 * By default uses a CSS-only approach with `group-hover/tooltip` for performance.
 * When `usePortal` is true, the tooltip is rendered in a React Portal so it
 * escapes ancestors with `overflow:hidden`.
 *
 * @example
 * ```tsx
 * <Tooltip content="Desempenho baseado nas atividades">
 *   <Info size={18} weight="bold" className="text-text-950 cursor-pointer" />
 * </Tooltip>
 * ```
 */
export function Tooltip({
  content,
  children,
  position = 'top',
  className,
  contentClassName,
  disabled = false,
  usePortal = false,
}: Readonly<TooltipProps>) {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  // Um id por instância: com um id fixo, dois tooltips na tela compartilhavam
  // o mesmo alvo de `aria-describedby` e o leitor lia o texto errado.
  const tooltipId = `tooltip-${useId()}`;
  const [open, setOpen] = useState(false);
  /** CSS mode: whether the trigger is hovered or holds focus. */
  const [active, setActive] = useState(false);
  /**
   * CSS mode: hidden by Escape, by the pointer leaving a clicked trigger or by
   * another tooltip, until the trigger is hovered or focused again.
   */
  const [dismissed, setDismissed] = useState(false);
  const [coords, setCoords] = useState<PortalPlacement>({
    top: 0,
    left: 0,
    side: position,
  });

  /**
   * Portal mode: leaving the trigger closes after a short wait, so the
   * pointer can cross the gap onto the tooltip and keep it open there
   * (WCAG 1.4.13: content on hover stays while the pointer is over it).
   */
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cancelClose = useCallback(() => {
    if (closeTimerRef.current === null) return;
    clearTimeout(closeTimerRef.current);
    closeTimerRef.current = null;
  }, []);
  const scheduleClose = useCallback(() => {
    cancelClose();
    closeTimerRef.current = setTimeout(() => {
      closeTimerRef.current = null;
      setOpen(false);
    }, TOOLTIP_HOVER_CLOSE_DELAY_MS);
  }, [cancelClose]);

  const updatePosition = useCallback(() => {
    if (!triggerRef.current || !tooltipRef.current) return;
    const triggerRect = triggerRef.current.getBoundingClientRect();
    const tooltipRect = {
      width: tooltipRef.current.offsetWidth,
      height: tooltipRef.current.offsetHeight,
    };
    setCoords(
      fitPortalCoords(
        computePortalCoords(triggerRect, position, tooltipRect),
        triggerRect,
        position,
        tooltipRect
      )
    );
  }, [position]);

  useLayoutEffect(() => {
    if (!usePortal || !open) return;
    updatePosition();
    const onViewportChange = () => updatePosition();
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [usePortal, open, updatePosition, content]);

  /**
   * Attach hover/focus listeners via the DOM API (not JSX props) so the
   * wrapper element stays semantically non-interactive. This satisfies the
   * SonarQube `S6848`/`jsx-a11y/no-static-element-interactions` rule which
   * fires on static elements (`<span>`/`<div>`) that carry interactive JSX
   * handlers (`onMouseEnter`/`onFocus`/etc.).
   *
   * `disabled` is a dependency because a disabled tooltip renders no trigger:
   * when it turns on later, the listeners must be attached to the new node.
   */
  useEffect(() => {
    if (!usePortal || disabled) return;
    const node = triggerRef.current;
    if (!node) return;

    const handleOpen = () => {
      cancelClose();
      setOpen(true);
    };
    const handleClose = () => {
      cancelClose();
      setOpen(false);
    };

    node.addEventListener('mouseenter', handleOpen);
    node.addEventListener('mouseleave', scheduleClose);
    node.addEventListener('focusin', handleOpen);
    node.addEventListener('focusout', handleClose);

    // Turned on while the trigger already holds the focus or the pointer
    // (a label the header starts cutting): no event will come, so open now.
    if (node.contains(document.activeElement) || node.matches(':hover')) {
      setOpen(true);
    }

    return () => {
      node.removeEventListener('mouseenter', handleOpen);
      node.removeEventListener('mouseleave', scheduleClose);
      node.removeEventListener('focusin', handleOpen);
      node.removeEventListener('focusout', handleClose);
      cancelClose();
      setOpen(false);
    };
  }, [usePortal, disabled, cancelClose, scheduleClose]);

  /** Portal mode: the pointer over the open tooltip keeps it open. */
  useEffect(() => {
    if (!usePortal || !open) return;
    const node = tooltipRef.current;
    if (!node) return;

    node.addEventListener('mouseenter', cancelClose);
    node.addEventListener('mouseleave', scheduleClose);

    return () => {
      node.removeEventListener('mouseenter', cancelClose);
      node.removeEventListener('mouseleave', scheduleClose);
    };
  }, [usePortal, open, cancelClose, scheduleClose]);

  /** CSS mode: track hover/focus through the DOM API (same reason as above). */
  useEffect(() => {
    if (usePortal || disabled) return;
    const node = wrapperRef.current;
    if (!node) return;

    // Whether the pointer pressed the trigger: tells the focus a click leaves
    // behind from the keyboard's.
    let pressed = false;
    const handlePointerDown = () => {
      pressed = true;
    };
    const hide = () => setDismissed(true);
    const release = () => {
      if (hideShownTooltip === hide) hideShownTooltip = null;
    };
    const handleEnter = () => {
      if (hideShownTooltip !== hide) hideShownTooltip?.();
      hideShownTooltip = hide;
      setActive(true);
      setDismissed(false);
    };
    const handleMouseLeave = () => {
      const focused = node.contains(document.activeElement);
      // Focused by the keyboard: the tooltip belongs to the focus, not to the
      // pointer passing by.
      if (focused && !pressed) return;
      release();
      setActive(false);
      // A click leaves the focus on the trigger, and the focus alone would
      // keep the tooltip open after the pointer is gone.
      setDismissed(focused);
      pressed = focused;
    };
    const handleFocusOut = () => {
      pressed = false;
      // Still hovered: it stays on screen until another tooltip opens.
      if (!node.matches(':hover')) release();
      setActive(false);
      setDismissed(false);
    };

    node.addEventListener('pointerdown', handlePointerDown);
    node.addEventListener('mouseenter', handleEnter);
    node.addEventListener('mouseleave', handleMouseLeave);
    node.addEventListener('focusin', handleEnter);
    node.addEventListener('focusout', handleFocusOut);

    return () => {
      node.removeEventListener('pointerdown', handlePointerDown);
      node.removeEventListener('mouseenter', handleEnter);
      node.removeEventListener('mouseleave', handleMouseLeave);
      node.removeEventListener('focusin', handleEnter);
      node.removeEventListener('focusout', handleFocusOut);
      release();
      setActive(false);
      setDismissed(false);
    };
  }, [usePortal, disabled]);

  /**
   * WCAG 1.4.13: conteúdo que aparece no hover/foco precisa ser dispensável
   * sem mover o ponteiro nem o foco. Escape fecha o tooltip visível; o
   * listener só existe enquanto ele está aberto.
   */
  const isShowing = usePortal ? open : active;
  useEffect(() => {
    if (!isShowing) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (usePortal) {
        setOpen(false);
      } else {
        setDismissed(true);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isShowing, usePortal]);

  // In portal mode the wrapper stays while disabled: dropping it would
  // remount the trigger whenever the tooltip turns on or off, and a focused
  // trigger would lose the focus.
  if (disabled && !usePortal) {
    return <>{children}</>;
  }

  if (usePortal) {
    const showing = open && !disabled;
    return (
      <Text
        as="span"
        ref={triggerRef}
        className={cn('relative inline-flex', className)}
        aria-describedby={showing ? tooltipId : undefined}
      >
        {children}
        {showing &&
          typeof document !== 'undefined' &&
          createPortal(
            <div
              ref={tooltipRef}
              id={tooltipId}
              role="tooltip"
              style={{
                position: 'fixed',
                top: coords.top,
                left: coords.left,
                zIndex: 9999,
              }}
              className={cn(
                TOOLTIP_CONTENT_CLASSES,
                HOVER_BRIDGE_CLASSES[coords.side],
                contentClassName
              )}
            >
              {content}
            </div>,
            document.body
          )}
      </Text>
    );
  }

  // O tooltip CSS fica sempre no DOM: ligado ao gatilho por
  // `aria-describedby`, o leitor anuncia o conteúdo junto do elemento focado
  // (antes ele era só visual). Com um único elemento, a descrição vai nele;
  // com texto solto ou vários filhos, no wrapper.
  const onlyChild = Children.count(children) === 1 ? children : null;
  const describableChild = isValidElement<{ 'aria-describedby'?: string }>(
    onlyChild
  )
    ? (onlyChild as ReactElement<{ 'aria-describedby'?: string }>)
    : null;
  const trigger = describableChild
    ? cloneElement(describableChild, {
        'aria-describedby': [
          describableChild.props['aria-describedby'],
          tooltipId,
        ]
          .filter(Boolean)
          .join(' '),
      })
    : children;

  return (
    <div
      ref={wrapperRef}
      // Named group: with a plain `group`, any `group` ancestor (such as the
      // video player) showed the tooltip when it was hovered.
      className={cn('relative inline-flex group/tooltip', className)}
      aria-describedby={describableChild ? undefined : tooltipId}
    >
      {trigger}

      {/* Tooltip content - shown on hover/focus via CSS */}
      <div
        id={tooltipId}
        role="tooltip"
        className={cn(
          'absolute z-50',
          TOOLTIP_CONTENT_CLASSES,
          'opacity-0 invisible',
          'group-hover/tooltip:opacity-100 group-hover/tooltip:visible',
          'group-focus-within/tooltip:opacity-100 group-focus-within/tooltip:visible',
          POSITION_CLASSES[position],
          dismissed && '!opacity-0 !invisible',
          contentClassName
        )}
      >
        {content}
      </div>
    </div>
  );
}

export default Tooltip;
