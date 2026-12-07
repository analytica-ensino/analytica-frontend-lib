import { fireEvent, render, screen } from '@testing-library/react';
import { PapoleEbookContents } from './PapoleEbookContents';

const TOC = [
  { label: 'O caso', target: 'caso' },
  { label: 'Os suspeitos', target: 'suspeitos' },
  { label: 'Caderno do detetive', target: 'caderno' },
];

const renderContents = (
  props: Partial<Parameters<typeof PapoleEbookContents>[0]> = {}
) => {
  const onSelect = jest.fn();
  const onClose = jest.fn();
  render(
    <PapoleEbookContents
      id="contents"
      title="O Caso da Couve Mordida"
      toc={TOC}
      onSelect={onSelect}
      onClose={onClose}
      {...props}
    />
  );
  return { onSelect, onClose };
};

describe('PapoleEbookContents', () => {
  it('lists the entries under the title of the book', () => {
    renderContents();

    const dialog = screen.getByRole('dialog', { name: 'Sumário' });
    expect(dialog).toHaveAttribute('id', 'contents');
    expect(screen.getByText('O Caso da Couve Mordida')).toBeInTheDocument();
    expect(
      TOC.map(
        ({ label }) => screen.getByRole('button', { name: label }).textContent
      )
    ).toEqual(['O caso', 'Os suspeitos', 'Caderno do detetive']);
  });

  it('marks the entry being read and starts the focus on it', () => {
    renderContents({ activeTarget: 'suspeitos' });

    const active = screen.getByRole('button', { name: 'Os suspeitos' });
    expect(active).toHaveAttribute('aria-current', 'true');
    expect(active).toHaveClass('bg-secondary-600');
    expect(active).toHaveFocus();
    expect(screen.getByRole('button', { name: 'O caso' })).not.toHaveAttribute(
      'aria-current'
    );
  });

  it('starts the focus on the first entry when none is being read', () => {
    renderContents();

    expect(screen.getByRole('button', { name: 'O caso' })).toHaveFocus();
  });

  it('opens the page of the chosen entry', () => {
    const { onSelect, onClose } = renderContents();

    fireEvent.click(
      screen.getByRole('button', { name: 'Caderno do detetive' })
    );

    expect(onSelect).toHaveBeenCalledWith('caderno');
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes with the X', () => {
    const { onClose } = renderContents();

    fireEvent.click(screen.getByRole('button', { name: 'Fechar o sumário' }));

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes with Esc', () => {
    const { onClose } = renderContents();

    fireEvent.keyDown(document, { key: 'Escape' });
    fireEvent.keyDown(document, { key: 'Enter' });

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('closes with a tap on the overlay, kept out of the keyboard and screen readers', () => {
    const { onClose } = renderContents();

    const backdrop = screen.getByTestId('papole-ebook-contents-backdrop');
    expect(backdrop).toHaveAttribute('tabindex', '-1');
    expect(backdrop).toHaveAttribute('aria-hidden', 'true');
    fireEvent.click(backdrop);

    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('is a modal dialog', () => {
    renderContents();

    expect(screen.getByRole('dialog', { name: 'Sumário' })).toHaveAttribute(
      'aria-modal',
      'true'
    );
  });

  describe('focus', () => {
    const close = () =>
      screen.getByRole('button', { name: 'Fechar o sumário' });
    const entry = (label: string) =>
      screen.getByRole('button', { name: label });

    it('goes round from the last entry back to the X with Tab', () => {
      renderContents();
      const last = entry('Caderno do detetive');
      last.focus();

      fireEvent.keyDown(last, { key: 'Tab' });

      expect(close()).toHaveFocus();
    });

    it('goes round from the X back to the last entry with Shift+Tab', () => {
      renderContents();
      const first = close();
      first.focus();

      fireEvent.keyDown(first, { key: 'Tab', shiftKey: true });

      expect(entry('Caderno do detetive')).toHaveFocus();
    });

    it('moves Tab itself between the entries, since Safari skips buttons', () => {
      renderContents();
      const middle = entry('O caso');
      middle.focus();

      const notPrevented = fireEvent.keyDown(middle, { key: 'Tab' });
      expect(notPrevented).toBe(false);
      expect(entry('Os suspeitos')).toHaveFocus();

      fireEvent.keyDown(entry('Os suspeitos'), { key: 'Tab', shiftKey: true });
      expect(middle).toHaveFocus();
    });

    it('brings the focus back in from behind the overlay', () => {
      render(<button type="button">Atrás</button>);
      renderContents();
      const behind = screen.getByRole('button', { name: 'Atrás' });
      behind.focus();

      fireEvent.keyDown(behind, { key: 'Tab' });
      expect(close()).toHaveFocus();

      behind.focus();
      fireEvent.keyDown(behind, { key: 'Tab', shiftKey: true });
      expect(entry('Caderno do detetive')).toHaveFocus();
    });
  });

  it('stops listening to Esc once closed', () => {
    const onClose = jest.fn();
    const { unmount } = render(
      <PapoleEbookContents
        id="contents"
        title="Livro"
        toc={TOC}
        onSelect={jest.fn()}
        onClose={onClose}
      />
    );

    unmount();
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
  });
});
