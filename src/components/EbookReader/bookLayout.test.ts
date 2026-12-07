import {
  measureBook,
  pageLabel,
  readingProgress,
  showsBackCover,
  visiblePages,
} from './bookLayout';

/** EB40: cover, 24 inner pages, back cover. */
const COUNT = 26;

describe('measureBook', () => {
  it('shows a spread when two pages fit the width', () => {
    expect(measureBook(1440, 800)).toEqual({
      pageWidth: 533,
      pageHeight: 799,
      spread: true,
    });
  });

  it('shows one page on a phone, as wide as the screen allows', () => {
    expect(measureBook(375, 700)).toEqual({
      pageWidth: 343,
      pageHeight: 514,
      spread: false,
    });
  });

  it('keeps one page, as tall as it fits, when spreads are not allowed', () => {
    expect(measureBook(1440, 800, false)).toEqual({
      pageWidth: 533,
      pageHeight: 799,
      spread: false,
    });
  });

  it('caps the page height on very tall screens', () => {
    expect(measureBook(4000, 2000).pageHeight).toBe(900);
  });

  it('never makes the book taller than the space', () => {
    expect(measureBook(1440, 715).pageHeight).toBeLessThanOrEqual(715);
  });

  it('keeps a minimum page height on very short screens', () => {
    expect(measureBook(4000, 100)).toEqual({
      pageWidth: 213,
      pageHeight: 319,
      spread: true,
    });
  });

  it('takes a lower minimum, for a reader that fits short screens', () => {
    expect(measureBook(844, 280, true, 240)).toEqual({
      pageWidth: 186,
      pageHeight: 279,
      spread: true,
    });
    expect(measureBook(4000, 100, true, 240).pageHeight).toBe(240);
  });
});

describe('visiblePages', () => {
  it.each([
    [0, true, [0]],
    [1, true, [1, 2]],
    [23, true, [23, 24]],
    [25, true, [25]],
    [5, false, [5]],
  ])('page %i with spread=%s shows %j', (index, spread, expected) => {
    expect(visiblePages(index, COUNT, spread)).toEqual(expected);
  });
});

describe('an odd number of pages (cover, 5 pages, back cover)', () => {
  const ODD = 7;

  it('pairs the back cover with the last page, as page-flip does', () => {
    expect(visiblePages(5, ODD, true)).toEqual([5, 6]);
    expect(visiblePages(5, ODD, false)).toEqual([5]);
  });

  it('counts only the inner pages of the last spread', () => {
    expect(pageLabel(5, ODD, true)).toBe('5 de 5');
    expect(pageLabel(3, ODD, true)).toBe('3–4 de 5');
  });

  it('knows the back cover is on screen beside the last page', () => {
    expect(showsBackCover(5, ODD, true)).toBe(true);
    expect(showsBackCover(5, ODD, false)).toBe(false);
    expect(showsBackCover(6, ODD, false)).toBe(true);
    expect(showsBackCover(3, ODD, true)).toBe(false);
  });
});

describe('showsBackCover', () => {
  it.each([
    [25, true, true],
    [23, true, false],
    [25, false, true],
    [24, false, false],
  ])('page %i with spread=%s: %s', (index, spread, expected) => {
    expect(showsBackCover(index, COUNT, spread)).toBe(expected);
  });

  it('is never the end of a single page', () => {
    expect(showsBackCover(0, 1, true)).toBe(false);
  });
});

describe('pageLabel', () => {
  it.each([
    [0, true, 'Capa'],
    [25, true, 'Contracapa'],
    [1, true, '1–2 de 24'],
    [23, true, '23–24 de 24'],
    [5, false, '5 de 24'],
  ])('page %i with spread=%s reads "%s"', (index, spread, expected) => {
    expect(pageLabel(index, COUNT, spread)).toBe(expected);
  });
});

describe('readingProgress', () => {
  it.each([
    [0, false, 0],
    [13, false, 52],
    [13, true, 52],
    [23, true, 92],
    [25, false, 100],
  ])(
    'page %i with spread=%s is %i%% of the book',
    (index, spread, expected) => {
      expect(readingProgress(index, COUNT, spread)).toBe(expected);
    }
  );

  it('is complete when the back cover shares the last spread', () => {
    // Seven pages: cover, [1,2], [3,4], [5,6]: the back cover is page 6.
    expect(readingProgress(5, 7, true)).toBe(100);
    expect(readingProgress(5, 7, false)).toBe(83);
  });

  it('is zero for a single page', () => {
    expect(readingProgress(0, 1, true)).toBe(0);
  });
});
