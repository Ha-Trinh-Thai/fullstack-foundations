import type { LinkKind } from './Link';
import s from './iso.module.css';

/** Fixed order of the legend, whatever order the links appear in. */
export const KIND_ORDER: LinkKind[] = ['request', 'response', 'handshake', 'event', 'data'];

/** Dot + word for each link kind in use, pinned over the scene's bottom-left (below it on narrow screens). */
export function Legend({ kinds }: { kinds: ReadonlySet<LinkKind> }) {
  const shown = KIND_ORDER.filter((k) => kinds.has(k));
  if (shown.length === 0) return null;
  return (
    <ul data-legend className={s.legend}>
      {shown.map((k) => (
        <li key={k}>
          <span data-kind={k} className={s.legendDot} aria-hidden="true" />
          {k}
        </li>
      ))}
    </ul>
  );
}
