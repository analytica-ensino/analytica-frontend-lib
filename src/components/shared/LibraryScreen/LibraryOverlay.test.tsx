import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
} from '@testing-library/react';
import '@testing-library/jest-dom';
import { LibraryOverlay, useLibraryOverlay } from './LibraryOverlay';

describe('useLibraryOverlay', () => {
  beforeEach(() => {
    jest
      .spyOn(window, 'requestAnimationFrame')
      .mockImplementation((callback) => {
        callback(0);
        return 0;
      });
  });

  afterEach(() => jest.restoreAllMocks());

  it('opens an item and, on close, gives the focus back to its opener', () => {
    const opener = document.createElement('button');
    document.body.appendChild(opener);
    opener.focus();
    const { result } = renderHook(() => useLibraryOverlay());

    act(() => result.current.open('v-1'));
    expect(result.current.openId).toBe('v-1');
    opener.blur();

    act(() => result.current.close());
    expect(result.current.openId).toBeNull();
    expect(opener).toHaveFocus();
    opener.remove();
  });
});

describe('LibraryOverlay', () => {
  afterEach(() => {
    Reflect.deleteProperty(document, 'fullscreenElement');
  });

  const renderOverlay = (onClose = jest.fn()) => {
    const view = render(
      <LibraryOverlay
        label="Vídeo da biblioteca"
        onClose={onClose}
        className="overflow-y-auto"
        data-testid="overlay"
      >
        <p>Mistura de cores</p>
      </LibraryOverlay>
    );
    return { ...view, onClose };
  };

  it('takes the focus and holds the page scroll while open', () => {
    document.body.style.overflow = 'auto';
    const { unmount } = renderOverlay();

    const dialog = screen.getByRole('dialog', { name: 'Vídeo da biblioteca' });
    expect(dialog).toHaveFocus();
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveClass('fixed', 'inset-0', 'overflow-y-auto');
    expect(dialog).toHaveTextContent('Mistura de cores');
    expect(document.body.style.overflow).toBe('hidden');

    unmount();
    expect(document.body.style.overflow).toBe('auto');
    document.body.style.overflow = '';
  });

  it('closes on Escape, but only leaves the fullscreen when in it', () => {
    const { onClose } = renderOverlay();
    const dialog = screen.getByTestId('overlay');

    Object.defineProperty(document, 'fullscreenElement', {
      configurable: true,
      get: () => dialog,
    });
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();

    Reflect.deleteProperty(document, 'fullscreenElement');
    fireEvent.keyDown(dialog, { key: 'Enter' });
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('leaves an Escape pressed in a modal over it to that modal', () => {
    const onClose = jest.fn();
    render(
      <LibraryOverlay label="Vídeo da biblioteca" onClose={onClose}>
        <dialog open aria-label="Progresso do vídeo">
          <button type="button">Dentro do modal</button>
        </dialog>
      </LibraryOverlay>
    );

    fireEvent.keyDown(screen.getByText('Dentro do modal'), { key: 'Escape' });

    expect(onClose).not.toHaveBeenCalled();
  });
});
