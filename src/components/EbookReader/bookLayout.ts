/** Book pages are portrait, 2:3. */
export const PAGE_RATIO = 1.5;

/** Shortest (by default) and tallest page, in pixels. */
export const PAGE_MIN_HEIGHT = 320;
export const PAGE_MAX_HEIGHT = 900;

/**
 * Shortest page of the Papolê's book (AE-3392). Lower than the default: on a
 * phone on its side the whole page fits the screen, smaller, instead of
 * scrolling inside it.
 */
export const PAPOLE_MIN_PAGE_HEIGHT = 240;

/** Space kept around the book inside the reader, in pixels. */
export const BOOK_GUTTER = 32;

export interface BookSize {
  /** Width of one page, in pixels */
  pageWidth: number;
  /** Height of one page, in pixels */
  pageHeight: number;
  /** Two pages side by side (computer and landscape tablet) or one (phone) */
  spread: boolean;
}

/**
 * Size of the pages for the space the reader has: as tall as it fits, and two
 * pages side by side when both fit the width. Sizes round down, so the book
 * never overflows the space by a pixel.
 * @param width - Width available for the book, in pixels
 * @param height - Height available for the book, in pixels
 * @param allowSpread - False keeps one page on screen, whatever the space
 * @param minHeight - Shortest page: on a shorter space the book scrolls
 * @returns Page size and whether to show a spread
 */
export const measureBook = (
  width: number,
  height: number,
  allowSpread = true,
  minHeight = PAGE_MIN_HEIGHT
): BookSize => {
  const available = width - BOOK_GUTTER;
  const tallest = Math.max(minHeight, Math.min(height, PAGE_MAX_HEIGHT));
  const pageWidth = Math.floor(tallest / PAGE_RATIO);
  if (allowSpread && available >= 2 * pageWidth) {
    return {
      pageWidth,
      pageHeight: Math.floor(pageWidth * PAGE_RATIO),
      spread: true,
    };
  }
  const narrow = Math.max(1, Math.min(available, pageWidth));
  return {
    pageWidth: narrow,
    pageHeight: Math.floor(narrow * PAGE_RATIO),
    spread: false,
  };
};

/**
 * Indexes of the pages on screen. A spread shows two pages, paired as
 * page-flip pairs them: the cover alone, then two by two. After an even
 * number of pages the back cover is alone; after an odd one it shares the
 * last spread with the last page.
 * @param index - Index of the current page (page-flip's `getCurrentPageIndex`)
 * @param count - Number of pages, covers included
 * @param spread - Two pages side by side
 */
export const visiblePages = (
  index: number,
  count: number,
  spread: boolean
): number[] => {
  const showsTwo = spread && index > 0 && index < count - 1;
  return showsTwo ? [index, index + 1] : [index];
};

/**
 * Whether the back cover is on screen: the end of the book, where there is
 * no next page. It is not always the current page: after an odd number of
 * pages it sits beside the last one.
 * @param index - Index of the current page
 * @param count - Number of pages, covers included
 * @param spread - Two pages side by side
 */
export const showsBackCover = (
  index: number,
  count: number,
  spread: boolean
): boolean =>
  count > 1 && visiblePages(index, count, spread).includes(count - 1);

/**
 * Counter shown between the arrows: "Capa", "1–2 de 24", "3 de 24",
 * "Contracapa". Covers are not counted, also when the back cover shares the
 * last spread ("23 de 23").
 * @param index - Index of the current page
 * @param count - Number of pages, covers included
 * @param spread - Two pages side by side
 */
export const pageLabel = (
  index: number,
  count: number,
  spread: boolean
): string => {
  if (index === 0) return 'Capa';
  if (index === count - 1) return 'Contracapa';
  const inner = count - 2;
  const pages = visiblePages(index, count, spread).filter(
    (page) => page <= inner
  );
  return pages.length === 2
    ? `${pages[0]}–${pages[1]} de ${inner}`
    : `${index} de ${inner}`;
};

/**
 * Reading progress for the bar under the controls, from the first to the
 * last page. The back cover on screen is the end of the book, 100%, also
 * when it shares the last spread (after an odd number of pages): the same
 * criterion that hides the "next" arrow.
 * @param index - Index of the current page
 * @param count - Number of pages
 * @param spread - Two pages side by side
 * @returns Percentage, 0–100
 */
export const readingProgress = (
  index: number,
  count: number,
  spread: boolean
): number => {
  if (count <= 1) return 0;
  if (showsBackCover(index, count, spread)) return 100;
  return Math.round((100 * index) / (count - 1));
};
