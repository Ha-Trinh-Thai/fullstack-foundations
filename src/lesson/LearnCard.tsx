import type { LearnItem } from '../content-index/types';
import s from './LessonPage.module.css';

/** "You'll learn": read-only checklist; an item ticks once the reader has reached its step. */
export function LearnCard({
  items,
  isReached,
}: {
  items: LearnItem[];
  isReached(step: number): boolean;
}) {
  if (items.length === 0) return null;
  return (
    <section className={`${s.card} ${s.learnCard}`} aria-labelledby="learn-title">
      <h2 className={s.cardLabel} id="learn-title">
        You’ll learn
      </h2>
      <ul className={s.learn}>
        {items.map((item, i) => {
          const on = isReached(item.step);
          return (
            <li
              key={i}
              role="checkbox"
              aria-checked={on}
              aria-readonly="true"
              data-on={String(on)}
              className={s.learnItem}
            >
              <span className={s.tick} aria-hidden />
              {item.text}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
