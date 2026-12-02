import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { cn } from '../../../utils/utils';

export interface UseLibraryOverlayReturn {
  /** The item open over the library; null when none */
  openId: string | null;
  /** Opens an item, remembering the control it was opened from */
  open: (id: string) => void;
  /** Closes the item and puts the focus back on that control */
  close: () => void;
}

/**
 * Which item of a staff library screen is open over the whole screen (a book
 * in preview, a video), and the way back to the card it came from.
 *
 * @returns The open item and the actions to open and close it
 */
export const useLibraryOverlay = (): UseLibraryOverlayReturn => {
  const [openId, setOpenId] = useState<string | null>(null);
  const openerRef = useRef<HTMLElement | null>(null);

  const open = useCallback((id: string) => {
    openerRef.current = document.activeElement as HTMLElement | null;
    setOpenId(id);
  }, []);

  const close = useCallback(() => {
    setOpenId(null);
    // Back to the card the item was opened from
    requestAnimationFrame(() => openerRef.current?.focus());
  }, []);

  return { openId, open, close };
};

export interface LibraryOverlayProps {
  /** What the dialog is, for screen readers */
  readonly label: string;
  readonly onClose: () => void;
  readonly className?: string;
  readonly 'data-testid'?: string;
  readonly children: ReactNode;
}

/**
 * The layer an item of a staff library screen opens in, over the whole
 * screen: it takes the focus, holds the page's scroll while open and closes
 * on Escape. An Escape pressed in fullscreen (a player) only leaves the
 * fullscreen, and one pressed in a modal opened over it (a `<dialog>`) only
 * closes that modal.
 */
export const LibraryOverlay = ({
  label,
  onClose,
  className,
  'data-testid': testId,
  children,
}: LibraryOverlayProps) => {
  const overlayRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    overlayRef.current?.focus();
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = overflow;
    };
  }, []);

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || document.fullscreenElement) return;
        // The Modal is rendered inside the overlay, so its Escape bubbles here
        if ((event.target as Element).closest('dialog')) return;
        onClose();
      }}
      className={cn(
        'fixed inset-0 z-50 bg-background focus:outline-none',
        className
      )}
      data-testid={testId}
    >
      {children}
    </div>
  );
};
