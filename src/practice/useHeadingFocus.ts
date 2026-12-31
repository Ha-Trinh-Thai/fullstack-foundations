import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

/**
 * Ref for a page's h1 (give it `tabIndex={-1}`). A link that unmounts itself passes
 * `state={{ focusHeading: true }}`, and the heading takes focus on the page it opens.
 * Without that state (sidebar, direct load) focus stays where it is. The flag lives in history state, so
 * reloading a page reached that way (say through "Next scenario") focuses the heading again; that is harmless.
 */
export function useHeadingFocus(page: string | undefined) {
  const ref = useRef<HTMLHeadingElement>(null);
  const wanted = !!(useLocation().state as { focusHeading?: boolean } | null)?.focusHeading;
  // No scrolling: the layout has already put the new page at its top.
  useEffect(() => {
    if (wanted) ref.current?.focus({ preventScroll: true });
  }, [page, wanted]);
  return ref;
}
