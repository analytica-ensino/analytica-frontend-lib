import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '../../utils/utils';
import { ButtonReadingFluency } from '../Button/Button';
import { IconButtonReadingFluency } from '../IconButtonReadingFluency/IconButtonReadingFluency';
import {
  ContentsIconReadingFluency,
  LibraryIconReadingFluency,
  NextIconReadingFluency,
  VoiceIconReadingFluency,
} from '../ReadingFluencyIcons';
import {
  PAPOLE_MIN_PAGE_HEIGHT,
  pageLabel,
  readingProgress,
  showsBackCover,
} from '../EbookReader/bookLayout';
import { sanitizeEbookCss } from '../EbookReader/sanitizeEbookCss';
import { sanitizeEbookHtml } from '../EbookReader/sanitizeEbookHtml';
import {
  EBOOK_FORMAT,
  type EbookContent,
  type EbookPageChange,
} from '../EbookReader/types';
import { useEbookBook } from '../EbookReader/useEbookBook';
import { useEbookNarration } from '../EbookReader/useEbookNarration';
import { PapoleEbookContents } from './PapoleEbookContents';

/** Pink of the library book in the reader's footer (the menu's book is purple). */
export const PAPOLE_READER_LIBRARY_COLOR = '#EF99A4';

export interface PapoleEbookReaderProps {
  /** The processed version to show */
  readonly content: EbookContent;
  /** Title of the book: the reader's label and the top of the contents */
  readonly title: string;
  /** Section (`data-section`) or element id to open at */
  readonly initialSection?: string;
  /**
   * Called whenever the pages on screen change, with the section to resume at
   * and every section on screen: what the reading telemetry reports.
   */
  readonly onPageChange?: (page: EbookPageChange) => void;
  /** The library book of the footer; hidden without it */
  readonly onBack?: () => void;
  /** Called each time the last page (the back cover) comes into view */
  readonly onReachEnd?: () => void;
  readonly className?: string;
}

export { PAPOLE_MIN_PAGE_HEIGHT } from '../EbookReader/bookLayout';

/**
 * Size of the footer's buttons: smaller on phones, the Figma "xl" from `sm`.
 * The phone size fits the whole footer in 320px, both arrows included: the
 * library (44), the arrows (2 × 56) and the tools (2 × 52), the gaps (4 × 6)
 * and the padding (2 × 12) add up to 308px.
 * On a short landscape screen `ebookReader.css` keeps the phone size.
 */
const ARROW_BUTTON_CLASSES =
  'papole-ebook-reader__button h-14 w-14 px-0 sm:h-[70px] sm:w-[161px]';
const ICON_BUTTON_CLASSES =
  'papole-ebook-reader__button h-14 w-13 px-0 sm:h-[70px] sm:w-[87px]';

/**
 * The book reader of the Papolê's library (AE-3392): the same book, page turns
 * and narration as the `EbookReader`, around it the Papolê's art.
 *
 * - On top, where the reading is: "CAPA", "3 DE 24", "CONTRACAPA".
 * - Below the book, the progress bar and the footer: the pink library book
 *   (back to the library) on the left, the big yellow arrows in the middle
 *   (only "next" on the cover, only "previous" on the back cover) and, on the
 *   right, the parrot that reads the book aloud and the contents.
 * - The contents open over the reader ({@link PapoleEbookContents}).
 *
 * On a short landscape screen (a phone on its side) the footer becomes a rail
 * at the right of the book, so the book keeps the height (`ebookReader.css`).
 *
 * The student records reading through `onPageChange`, as in the `EbookReader`.
 * No details panel, layout switch or audio description switch: the Figma has
 * none, and the narration keeps the image descriptions on.
 */
export const PapoleEbookReader = ({
  content,
  title,
  initialSection,
  onPageChange,
  onBack,
  onReachEnd,
  className,
}: PapoleEbookReaderProps) => {
  const contentRef = useRef<HTMLDivElement>(null);
  const contentsToggleRef = useRef<HTMLButtonElement>(null);
  const contentsId = useId();
  const [contentsOpen, setContentsOpen] = useState(false);

  const html = useMemo(
    () => sanitizeEbookHtml(content.html, content.assetBaseUrl),
    [content.html, content.assetBaseUrl]
  );
  const css = useMemo(
    () => sanitizeEbookCss(content.css, content.assetBaseUrl),
    [content.css, content.assetBaseUrl]
  );

  const book = useEbookBook({
    contentRef,
    html,
    initialSection,
    onPageChange,
    minPageHeight: PAPOLE_MIN_PAGE_HEIGHT,
    // The open contents keep the keyboard: Page Down scrolls the list.
    pauseKeyboard: contentsOpen,
  });
  // No audio description switch here: the descriptions are always read,
  // whatever the student chose in the other readers.
  const narration = useEbookNarration({
    narration: content.narration,
    assetBaseUrl: content.assetBaseUrl,
    contentRef,
    book,
    alwaysAudioDescription: true,
  });

  const isBook = book.layout === 'book';
  // The end of the book: the back cover on screen, alone or, after an odd
  // number of pages, beside the last one.
  const atBackCover =
    isBook && showsBackCover(book.pageIndex, book.pageCount, book.spread);
  const canGoBack = isBook && book.pageIndex > 0;
  const canGoForward = isBook && !atBackCover;

  // Arriving at the back cover is the end of the book, once per arrival.
  const onReachEndRef = useRef(onReachEnd);
  onReachEndRef.current = onReachEnd;
  useEffect(() => {
    if (atBackCover) onReachEndRef.current?.();
  }, [atBackCover]);

  const closeContents = () => {
    setContentsOpen(false);
    contentsToggleRef.current?.focus();
  };

  const label = isBook
    ? pageLabel(book.pageIndex, book.pageCount, book.spread)
    : null;

  return (
    <section
      aria-label={title}
      data-layout={book.layout}
      data-variant="papole"
      className={cn('ebook-reader relative bg-secondary-700', className)}
    >
      <p
        aria-live="polite"
        data-testid="papole-ebook-reader-page"
        className="papole-ebook-reader__label min-h-6 shrink-0 px-4 pt-4 text-center font-quicksand text-xl leading-none font-bold text-text-100 uppercase sm:min-h-[30px] sm:pt-[30px] sm:text-2xl"
      >
        {label}
      </p>

      {/* The frame keeps the book inside: the book's CSS reaches
          `.ebook-content` and below, never this element. */}
      <div className="ebook-reader__frame" data-testid="ebook-reader-frame">
        <div
          className={`${EBOOK_FORMAT.STAGE_CLASS} ebook-reader__stage`}
          data-theme="light"
        >
          <style>{css}</style>
          <div
            ref={contentRef}
            className="ebook-reader__content"
            data-testid="ebook-reader-content"
          />
        </div>
      </div>

      {isBook && (
        <div
          aria-hidden="true"
          className="papole-ebook-reader__progress mx-4 h-2 shrink-0 overflow-hidden rounded-[13px] bg-background-100 sm:mx-8"
        >
          <div
            data-testid="papole-ebook-reader-progress"
            className="h-full rounded-[13px] bg-primary-500 shadow-[0_1px_4px_rgba(12,12,13,0.05)] transition-[width]"
            style={{
              width: `${readingProgress(book.pageIndex, book.pageCount, book.spread)}%`,
            }}
          />
        </div>
      )}

      <div className="papole-ebook-reader__controls grid min-h-[72px] shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-1.5 px-3 pb-1 sm:min-h-[88px] sm:gap-2 sm:px-8">
        <div className="flex justify-start">
          {onBack && (
            <button
              type="button"
              aria-label="Voltar para a biblioteca"
              onClick={onBack}
              className="papole-ebook-reader__back flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-2xl focus-visible:outline-4 focus-visible:outline-primary-200 sm:size-[54px]"
            >
              <LibraryIconReadingFluency
                bookColor={PAPOLE_READER_LIBRARY_COLOR}
                className="papole-ebook-reader__back-icon size-10 sm:size-[50px]"
              />
            </button>
          )}
        </div>

        <div className="papole-ebook-reader__arrows flex items-center gap-1.5 sm:gap-2">
          {canGoBack && (
            <ButtonReadingFluency
              aria-label="Página anterior"
              onClick={book.previous}
              className={ARROW_BUTTON_CLASSES}
            >
              <NextIconReadingFluency className="rotate-180" />
            </ButtonReadingFluency>
          )}
          {canGoForward && (
            <ButtonReadingFluency
              aria-label="Próxima página"
              onClick={book.next}
              className={ARROW_BUTTON_CLASSES}
            >
              <NextIconReadingFluency />
            </ButtonReadingFluency>
          )}
        </div>

        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          {narration.hasNarration && (
            <IconButtonReadingFluency
              aria-label={
                narration.isPlaying ? 'Parar de ouvir' : 'Ouvir o livro'
              }
              aria-pressed={narration.isPlaying}
              onClick={narration.toggle}
              className={ICON_BUTTON_CLASSES}
            >
              <VoiceIconReadingFluency className="papole-ebook-reader__tool-icon h-auto w-10 sm:w-[61px]" />
            </IconButtonReadingFluency>
          )}
          {book.toc.length > 0 && (
            <IconButtonReadingFluency
              ref={contentsToggleRef}
              aria-label="Sumário"
              aria-expanded={contentsOpen}
              aria-controls={contentsOpen ? contentsId : undefined}
              onClick={() => setContentsOpen((open) => !open)}
              className={ICON_BUTTON_CLASSES}
            >
              <ContentsIconReadingFluency className="papole-ebook-reader__tool-icon size-10 sm:size-[61px]" />
            </IconButtonReadingFluency>
          )}
        </div>
      </div>

      {contentsOpen && (
        <PapoleEbookContents
          id={contentsId}
          title={title}
          toc={book.toc}
          activeTarget={book.activeTocTarget}
          onSelect={(target) => {
            book.goTo(target);
            closeContents();
          }}
          onClose={closeContents}
        />
      )}
    </section>
  );
};

export default PapoleEbookReader;
