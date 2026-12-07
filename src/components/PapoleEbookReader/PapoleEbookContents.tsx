import { useEffect, useRef } from 'react';
import { cn } from '../../utils/utils';
import { CloseButtonReadingFluency } from '../CloseButtonReadingFluency/CloseButtonReadingFluency';
import type { EbookTocEntry } from '../EbookReader/useEbookBook';

/** What Tab can reach inside the contents. */
const TAB_STOPS =
  'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])';

/**
 * Moves the focus to the next stop of the contents, or to the previous one
 * with Shift, going round at the ends and back in from anywhere outside. The
 * contents move it themselves on every Tab: Safari's Tab skips buttons by
 * default, so leaving it to the browser lets the focus out.
 * @param event - The Tab key press
 * @param dialog - The contents
 */
const moveTab = (event: KeyboardEvent, dialog: HTMLElement) => {
  const stops = Array.from(dialog.querySelectorAll<HTMLElement>(TAB_STOPS));
  const step = event.shiftKey ? -1 : 1;
  let index = stops.findIndex((stop) => stop === document.activeElement);
  // From outside, Tab lands on the first stop and Shift+Tab on the last.
  if (index < 0) index = event.shiftKey ? 0 : -1;
  event.preventDefault();
  stops[(index + step + stops.length) % stops.length]?.focus();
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
  /** The X, Esc and a tap outside the contents */
  readonly onClose: () => void;
}

/**
 * The book's contents ("sumário") in the Papolê reader (AE-3392).
 *
 * On a computer (a wide screen with a mouse) it is a green panel over the
 * bottom right of the reader, above the footer; on tablets and phones, touch
 * screens even when wide, a sheet from the bottom. Either way it is modal:
 * an overlay (dark under the sheet, clear under the panel) keeps the reader
 * out of reach and a tap on it closes the contents. Choosing an entry opens
 * its page. Focus starts on the entry being read and stays inside while it
 * is open (Tab goes round it); Esc closes. The reader pauses its page keys
 * meanwhile (`pauseKeyboard`).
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
        moveTab(event, dialogRef.current);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <>
      {/* The overlay over the whole screen, dark under the sheet and clear
          under the panel: the reader stays out of reach and a tap closes
          the contents. The X is the way for the keyboard and screen
          readers, so this one stays out of both. */}
      <button
        type="button"
        tabIndex={-1}
        aria-hidden="true"
        data-testid="papole-ebook-contents-backdrop"
        className="fixed inset-0 z-40 cursor-default bg-black/50 lg:pointer-fine:bg-transparent"
        onClick={onClose}
      />
      {/* The sheet sits at the bottom of the screen; the panel, over the
          reader's bottom right (the reader is its positioned parent). */}
      <div
        ref={dialogRef}
        id={id}
        role="dialog"
        aria-modal="true"
        aria-label="Sumário"
        className="fixed inset-x-0 bottom-0 z-50 mx-auto flex max-h-[80dvh] w-full max-w-[600px] flex-col gap-4 rounded-t-[50px] bg-secondary-500 px-6 pt-4 pb-8 shadow-[0_0_20px_rgba(38,38,38,0.1)] lg:pointer-fine:absolute lg:pointer-fine:inset-x-auto lg:pointer-fine:right-[14px] lg:pointer-fine:bottom-[86px] lg:pointer-fine:mx-0 lg:pointer-fine:max-h-[60dvh] lg:pointer-fine:w-[412px] lg:pointer-fine:rounded-[50px]"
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
    </>
  );
};
