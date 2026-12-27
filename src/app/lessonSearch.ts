import type { ContentIndex, Status } from '../content-index/types';

export interface SearchHit {
  /** "Module - Lesson" */
  label: string;
  to: string;
  status: Status;
}

const norm = (s: string) => s.toLowerCase();

/**
 * Every lesson whose module, group and lesson titles together contain every word of the query (no cap; the dropdown scrolls). Best first: lesson title
 * starts with the query, then lesson title contains it, then the rest (module and group matches), in course order.
 */
export function searchLessons(index: ContentIndex, query: string): SearchHit[] {
  const q = norm(query.trim());
  if (!q) return [];
  const words = q.split(/\s+/);
  const scored: { hit: SearchHit; rank: number; order: number }[] = [];
  let order = 0;
  for (const t of index.tracks)
    for (const m of t.modules)
      for (const l of m.lessons) {
        order++;
        const title = norm(l.title);
        const hay = `${norm(m.title)} ${norm(l.group ?? '')} ${title}`;
        if (!words.every((w) => hay.includes(w))) continue;
        const rank = title.startsWith(q) ? 0 : title.includes(q) ? 1 : 2;
        scored.push({
          hit: { label: `${m.title} - ${l.title}`, to: `/${t.id}/${l.slug}`, status: l.status },
          rank,
          order,
        });
      }
  return scored
    .sort((a, b) => a.rank - b.rank || a.order - b.order)
    .map((s) => s.hit);
}
