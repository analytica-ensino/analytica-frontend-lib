import { act, renderHook } from '@testing-library/react';
import { useIsTruncated } from './useIsTruncated';

/**
 * An element whose sizes the test sets: jsdom has no layout.
 *
 * @param scrollWidth - Width of the whole text
 * @param clientWidth - Width the element shows
 * @returns The element
 */
const element = (scrollWidth: number, clientWidth: number): HTMLElement => {
  const node = document.createElement('span');
  Object.defineProperty(node, 'scrollWidth', {
    configurable: true,
    value: scrollWidth,
  });
  Object.defineProperty(node, 'clientWidth', {
    configurable: true,
    value: clientWidth,
  });
  return node;
};

describe('useIsTruncated', () => {
  it('is false before it has an element', () => {
    const { result } = renderHook(() => useIsTruncated('Texto'));
    expect(result.current.isTruncated).toBe(false);
  });

  it('tells whether the text is cut', () => {
    const { result } = renderHook(() => useIsTruncated('Texto'));

    act(() => result.current.ref(element(300, 100)));
    expect(result.current.isTruncated).toBe(true);

    act(() => result.current.ref(element(100, 100)));
    expect(result.current.isTruncated).toBe(false);
  });

  it('remeasures when the element resizes, and stops when it goes', () => {
    const disconnect = jest.fn();
    let callback: () => void = () => undefined;
    const original = globalThis.ResizeObserver;
    globalThis.ResizeObserver = jest.fn((cb: () => void) => {
      callback = cb;
      return { observe: jest.fn(), disconnect, unobserve: jest.fn() };
    }) as unknown as typeof ResizeObserver;

    const node = element(100, 100);
    const { result, unmount } = renderHook(() => useIsTruncated('Texto'));
    act(() => result.current.ref(node));
    expect(result.current.isTruncated).toBe(false);

    Object.defineProperty(node, 'clientWidth', { value: 18 });
    act(() => callback());
    expect(result.current.isTruncated).toBe(true);

    unmount();
    expect(disconnect).toHaveBeenCalled();
    globalThis.ResizeObserver = original;
  });
});
