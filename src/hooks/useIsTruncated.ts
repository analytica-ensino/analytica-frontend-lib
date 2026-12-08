import { useLayoutEffect, useState } from 'react';

/**
 * Whether an element's text is cut by its width (`scrollWidth > clientWidth`),
 * measured again whenever the element resizes or its content changes.
 *
 * The element goes in state, not in a ref: a tooltip that turns on only while
 * the text is cut adds or drops its wrapper, which remounts the element, and
 * the measurement must move to the new node.
 *
 * @param content - The element's content; a change remeasures it
 * @returns `ref` for the element and whether its text is cut
 *
 * @example
 * ```tsx
 * const { ref, isTruncated } = useIsTruncated(label);
 * return <span ref={ref} className="truncate">{label}</span>;
 * ```
 */
export function useIsTruncated(content: unknown): {
  ref: (node: HTMLElement | null) => void;
  isTruncated: boolean;
} {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [isTruncated, setIsTruncated] = useState(false);

  useLayoutEffect(() => {
    if (!node) return;
    const measure = () => setIsTruncated(node.scrollWidth > node.clientWidth);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [node, content]);

  return { ref: setNode, isTruncated };
}
