import { act, fireEvent, render, screen } from '@testing-library/react';
import {
  GUIDE,
  ebookContent as content,
  initBook,
  installEbookDoubles,
  lastFlip,
  resetEbookDoubles,
} from '../../testing/ebookReaderDoubles';
import { AUDIO_DESCRIPTION_STORAGE_KEY } from '../EbookReader/useEbookNarration';
import PapoleEbookReader, {
  PAPOLE_MIN_PAGE_HEIGHT,
  PAPOLE_READER_LIBRARY_COLOR,
} from './PapoleEbookReader';

jest.mock('page-flip', () => ({
  PageFlip: jest.requireActual('../../testing/ebookReaderDoubles').FakePageFlip,
}));

/** The test book has 7 pages: the covers and 5 inside. */
const BACK_COVER = 6;

const NARRATION = {
  '3': {
    section: 'caso',
    file: 'audio/narration.mp3',
    start: 0,
    end: 10,
    segments: [{ segment: 'p3-1', start: 0, end: 9 }],
  },
};

const turnTo = (index: number) => act(() => lastFlip().flip(index));

const pageLabel = () => screen.getByTestId('papole-ebook-reader-page');

describe('PapoleEbookReader', () => {
  beforeAll(installEbookDoubles);

  beforeEach(resetEbookDoubles);

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('draws the sanitized book on the light theme, inside a region named by the title', () => {
    const { container } = render(
      <PapoleEbookReader
        content={content(`${content().html}<script>steal()</script>`)}
        title="O Caso da Couve Mordida"
      />
    );

    const reader = screen.getByRole('region', {
      name: 'O Caso da Couve Mordida',
    });
    expect(reader).toHaveAttribute('data-variant', 'papole');
    expect(reader).toHaveAttribute('data-layout', 'book');
    expect(container.querySelector('.ebook-content')).toHaveAttribute(
      'data-theme',
      'light'
    );
    expect(container.querySelector('.ebook-content style')?.textContent).toBe(
      '.ebook-content .page { color: red; }'
    );
    expect(container.querySelector('script')).toBeNull();
  });

  describe('page turning', () => {
    it('offers only "next" on the cover', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);
      initBook();

      expect(pageLabel()).toHaveTextContent('Capa');
      expect(
        screen.queryByRole('button', { name: 'Página anterior' })
      ).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Próxima página' }));

      expect(lastFlip().index).toBe(1);
      expect(pageLabel()).toHaveTextContent('1–2 de 5');
    });

    it('offers both arrows inside the book', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);
      initBook();
      turnTo(3);

      fireEvent.click(screen.getByRole('button', { name: 'Página anterior' }));

      expect(lastFlip().index).toBe(1);
      expect(
        screen.getByRole('button', { name: 'Próxima página' })
      ).toBeInTheDocument();
    });

    it('offers only "previous" on the back cover', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);
      initBook();
      turnTo(BACK_COVER);

      expect(pageLabel()).toHaveTextContent('Contracapa');
      expect(
        screen.getByRole('button', { name: 'Página anterior' })
      ).toBeInTheDocument();
      expect(
        screen.queryByRole('button', { name: 'Próxima página' })
      ).toBeNull();
    });

    it('shows the reading progress', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);
      initBook();
      turnTo(3);

      expect(screen.getByTestId('papole-ebook-reader-progress')).toHaveStyle({
        width: '50%',
      });
    });

    it('reports the pages on screen', () => {
      const onPageChange = jest.fn();
      render(
        <PapoleEbookReader
          content={content()}
          title="Livro"
          onPageChange={onPageChange}
        />
      );
      initBook();
      turnTo(3);

      expect(onPageChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ section: 'caso' })
      );
    });
  });

  describe('end of the book', () => {
    it('is reached at each arrival at the back cover', () => {
      const onReachEnd = jest.fn();
      render(
        <PapoleEbookReader
          content={content()}
          title="Livro"
          onReachEnd={onReachEnd}
        />
      );
      initBook();
      turnTo(3);
      expect(onReachEnd).not.toHaveBeenCalled();

      turnTo(BACK_COVER);
      expect(onReachEnd).toHaveBeenCalledTimes(1);

      turnTo(3);
      turnTo(BACK_COVER);
      expect(onReachEnd).toHaveBeenCalledTimes(2);
    });

    it('is reached when the back cover shares the last spread (an odd number of pages)', () => {
      const onReachEnd = jest.fn();
      render(
        <PapoleEbookReader
          content={content()}
          title="Livro"
          onReachEnd={onReachEnd}
        />
      );
      initBook();

      // The test book has 5 inner pages: page-flip shows the 5th beside the
      // back cover, and its current page stays the 5th.
      turnTo(5);

      expect(onReachEnd).toHaveBeenCalledTimes(1);
      expect(pageLabel()).toHaveTextContent('5 de 5');
      expect(
        screen.queryByRole('button', { name: 'Próxima página' })
      ).toBeNull();
      expect(screen.getByTestId('papole-ebook-reader-progress')).toHaveStyle({
        width: '100%',
      });
    });

    it('is not reached in a material without book pages', () => {
      const onReachEnd = jest.fn();
      render(
        <PapoleEbookReader
          content={content(GUIDE)}
          title="Guia"
          onReachEnd={onReachEnd}
        />
      );

      expect(onReachEnd).not.toHaveBeenCalled();
    });
  });

  describe('footer', () => {
    it('goes back to the library through the pink book', () => {
      const onBack = jest.fn();
      const { container } = render(
        <PapoleEbookReader content={content()} title="Livro" onBack={onBack} />
      );

      fireEvent.click(
        screen.getByRole('button', { name: 'Voltar para a biblioteca' })
      );

      expect(onBack).toHaveBeenCalledTimes(1);
      expect(
        container.querySelector(`[fill="${PAPOLE_READER_LIBRARY_COLOR}"]`)
      ).not.toBeNull();
    });

    it('hides the library book without a way back', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);

      expect(
        screen.queryByRole('button', { name: 'Voltar para a biblioteca' })
      ).toBeNull();
    });

    it('offers the narration when the book has one', () => {
      render(
        <PapoleEbookReader
          content={{ ...content(), narration: NARRATION }}
          title="Livro"
        />
      );

      const narration = screen.getByRole('button', { name: 'Ouvir o livro' });
      expect(narration).toHaveAttribute('aria-pressed', 'false');
    });

    it('reads a page that only describes an image, even with the audio description off in the other readers', async () => {
      localStorage.setItem(AUDIO_DESCRIPTION_STORAGE_KEY, 'off');
      const play = jest.fn(() => Promise.resolve());
      jest.spyOn(globalThis, 'Audio').mockImplementation(
        () =>
          ({
            src: '',
            currentTime: 0,
            readyState: HTMLMediaElement.HAVE_METADATA,
            seeking: false,
            muted: false,
            play,
            pause: jest.fn(),
            removeAttribute: jest.fn(),
            addEventListener: jest.fn(),
          }) as unknown as HTMLAudioElement
      );
      render(
        <PapoleEbookReader
          content={{
            ...content(),
            narration: {
              '3': {
                section: 'caso',
                file: 'audio/narration.mp3',
                start: 0,
                end: 10,
                segments: [{ segment: 'p3-1', start: 0, end: 9, ad: true }],
              },
            },
          }}
          title="Livro"
        />
      );
      initBook();
      turnTo(3);

      await act(async () => {
        fireEvent.click(screen.getByRole('button', { name: 'Ouvir o livro' }));
      });

      expect(play).toHaveBeenCalled();
      expect(localStorage.getItem(AUDIO_DESCRIPTION_STORAGE_KEY)).toBe('off');
      localStorage.clear();
    });

    it('offers no narration without one', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);

      expect(
        screen.queryByRole('button', { name: 'Ouvir o livro' })
      ).toBeNull();
    });
  });

  describe('contents', () => {
    it('opens the page of the chosen entry and gives the focus back', () => {
      render(
        <PapoleEbookReader
          content={content()}
          title="O Caso da Couve Mordida"
        />
      );
      initBook();
      const toggle = screen.getByRole('button', { name: 'Sumário' });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(toggle).not.toHaveAttribute('aria-controls');

      fireEvent.click(toggle);

      const dialog = screen.getByRole('dialog', { name: 'Sumário' });
      expect(toggle).toHaveAttribute('aria-expanded', 'true');
      expect(toggle).toHaveAttribute('aria-controls', dialog.id);

      fireEvent.click(screen.getByRole('button', { name: 'O caso' }));

      expect(lastFlip().index).toBe(3);
      expect(screen.queryByRole('dialog', { name: 'Sumário' })).toBeNull();
      expect(toggle).toHaveFocus();
    });

    it('marks the entry being read', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);
      initBook();
      turnTo(4);

      fireEvent.click(screen.getByRole('button', { name: 'Sumário' }));

      expect(
        screen.getByRole('button', { name: 'Ir para a página 4' })
      ).toHaveAttribute('aria-current', 'true');
    });

    it('closes with the same button', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);
      const toggle = screen.getByRole('button', { name: 'Sumário' });

      fireEvent.click(toggle);
      fireEvent.click(toggle);

      expect(screen.queryByRole('dialog', { name: 'Sumário' })).toBeNull();
    });

    it('keeps the page keys from turning the book behind it', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);
      initBook();
      turnTo(3);
      fireEvent.click(screen.getByRole('button', { name: 'Sumário' }));

      fireEvent.keyDown(document, { key: 'PageDown' });
      fireEvent.keyDown(document, { key: 'ArrowLeft' });
      expect(lastFlip().index).toBe(3);

      fireEvent.keyDown(document, { key: 'Escape' });
      fireEvent.keyDown(document, { key: 'PageDown' });
      expect(lastFlip().index).toBe(5);
    });

    it('closes with Esc', () => {
      render(<PapoleEbookReader content={content()} title="Livro" />);
      fireEvent.click(screen.getByRole('button', { name: 'Sumário' }));

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(screen.queryByRole('dialog', { name: 'Sumário' })).toBeNull();
      expect(screen.getByRole('button', { name: 'Sumário' })).toHaveFocus();
    });
  });

  it('shrinks the pages to fit a phone on its side instead of scrolling', () => {
    jest
      .spyOn(HTMLElement.prototype, 'clientWidth', 'get')
      .mockReturnValue(844);
    jest
      .spyOn(HTMLElement.prototype, 'clientHeight', 'get')
      .mockReturnValue(280);

    render(<PapoleEbookReader content={content()} title="Livro" />);

    expect(PAPOLE_MIN_PAGE_HEIGHT).toBeLessThan(280);
    expect(lastFlip().settings.height).toBe(279);
  });

  it('only scrolls a material without book pages: no page label, arrows or progress', () => {
    render(<PapoleEbookReader content={content(GUIDE)} title="Guia" />);

    expect(screen.getByRole('region', { name: 'Guia' })).toHaveAttribute(
      'data-layout',
      'scroll'
    );
    expect(pageLabel()).toBeEmptyDOMElement();
    expect(screen.queryByRole('button', { name: 'Próxima página' })).toBeNull();
    expect(screen.queryByTestId('papole-ebook-reader-progress')).toBeNull();
  });
});
