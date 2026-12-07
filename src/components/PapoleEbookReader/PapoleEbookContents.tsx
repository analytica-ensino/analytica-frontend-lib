import { useEffect, useRef } from 'react';
import { cn } from '../../utils/utils';
import { CloseButtonReadingFluency } from '../CloseButtonReadingFluency/CloseButtonReadingFluency';
import type { EbookTocEntry } from '../EbookReader/useEbookBook';

/** What Tab can reach inside the contents. */
const TAB_STOPS =
  'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Keeps Tab and Shift+Tab going round the contents: from the last stop back
 * to the first and the other way, and back in from anywhere outside.
 * @param event - The Tab key press
 * @param dialog - The contents
 */
const keepTabInside = (event: KeyboardEvent, dialog: HTMLElement) => {
  const stops = Array.from(dialog.querySelectorAll<HTMLElement>(TAB_STOPS));
  const current = stops.findIndex((stop) => stop === document.activeElement);
  const target = current + (event.shiftKey ? -1 : 1);
  // Inside and away from the ends, the browser moves the focus as usual.
  if (current >= 0 && target >= 0 && target < stops.length) return;
  event.preventDefault();
  stops.at(event.shiftKey ? -1 : 0)?.focus();
};

export interface PapoleEbookContentsProps {
  /** Id of the panel, for the toggle's `aria-controls` */
  readonly id: string;
  /** Title of the book, at the top of the panel */
  readonly title: string;
  /** The book's own contents */
  readonly toc: EbookTocEntry[];
  /** Target of the entry being read, highlighted */
  readonly activeTarget?: string;
  /** Opens the page of an entry; the panel closes after it */
  readonly onSelect: (target: string) => void;
  /** The X, Esc and a tap outside the sheet */
  readonly onClose: () => void;
}

/**
 * The book's contents ("sumário") in the Papolê reader (AE-3392).
 *
 * On a computer (a wide screen with a mouse) it is a green panel over the
 * bottom right of the reader, above the footer; on tablets and phones, touch
 * screens even when wide, a sheet from the bottom over a dark overlay, which
 * a tap closes. Choosing an entry opens its page. Focus starts on the entry
 * being read and stays inside while it is open (Tab goes round it); Esc
 * closes. The reader pauses its page keys meanwhile (`pauseKeyboard`).
 */
export const PapoleEbookContents = ({
  id,
  title,
  toc,
  activeTarget,
  onSelect,
  onClose,
}: PapoleEbookContentsProps) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const current =
      listRef.current?.querySelector<HTMLButtonElement>(
        '[aria-current="true"]'
      ) ?? listRef.current?.querySelector<HTMLButtonElement>('button');
    current?.focus();
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      } else if (event.key === 'Tab' && dialogRef.current) {
        keepTabInside(event, dialogRef.current);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center lg:pointer-fine:absolute lg:pointer-fine:inset-auto lg:pointer-fine:right-[14px] lg:pointer-fine:bottom-[86px] lg:pointer-fine:block">
      {/* The overlay of the sheet: a tap closes it. The X is the way for
          the keyboard and screen readers, so this one stays out of both. */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="papole-ebook-contents-backdrop"
        className="absolute inset-0 cursor-default bg-black/50 lg:pointer-fine:hidden"
        onClick={onClose}
      />
      <div
        ref={dialogRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label="Sumário"
        className="relative flex max-h-[80dvh] w-full max-w-[600px] flex-col gap-4 rounded-t-[50px] bg-secondary-500 px-6 pt-4 pb-8 shadow-[0_0_20px_rgba(38,38,38,0.1)] lg:pointer-fine:max-h-[60dvh] lg:pointer-fine:w-[412px] lg:pointer-fine:rounded-[50px]"
      >
        <div className="flex justify-end">
          <CloseButtonReadingFluency
            aria-label="Fechar o sumário"
            iconSize={30}
            onClick={onClose}
          />
        </div>
        <p className="font-quicksand text-base leading-none font-bold text-text-100 uppercase">
          {title}
        </p>
        <ul ref={listRef} className="flex min-h-0 flex-col overflow-y-auto">
          {toc.map((entry) => {
            const isActive = entry.target === activeTarget;
            return (
              <li key={entry.target}>
                <button
                  type="button"
                  aria-current={isActive ? 'true' : undefined}
                  onClick={() => onSelect(entry.target)}
                  className={cn(
                    'flex w-full cursor-pointer items-center rounded-[28px] p-3 text-left font-quicksand text-sm leading-none font-semibold text-text-100 uppercase',
                    'hover:bg-secondary-600 focus-visible:outline-2 focus-visible:outline-primary-200',
                    isActive && 'bg-secondary-600'
                  )}
                >
                  {entry.label}
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
};
