import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import type { StepInfo } from '../content-index/types';
import s from './LessonPage.module.css';

/** "In this lesson": numbered circles joined by a line, one per step, each linking to its step. */
export function Stepper({
  steps,
  current,
  isDone,
  stepUrl,
}: {
  steps: StepInfo[];
  current: number;
  isDone(n: number): boolean;
  stepUrl(n: number): string;
}) {
  const total = steps.length;
  const listRef = useRef<HTMLOListElement>(null);

  // When the list scrolls inside itself (narrow screens), keep the current circle in view.
  // Only the list's own scroll position changes, never the page's.
  useEffect(() => {
    const list = listRef.current;
    const item = list?.querySelector('[aria-current="step"]')?.closest('li');
    if (!list || !item || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft = item.offsetLeft - (list.clientWidth - item.offsetWidth) / 2;
  }, [current]);
  return (
    <nav className={s.stepper} aria-label="In this lesson">
      <div className={s.stepperHead}>
        <span className={s.cardLabel} aria-hidden>
          In this lesson
        </span>
        <span className={s.stepperCount}>
          {current === 0 ? `${total} steps` : `Step ${current} of ${total}`}
        </span>
      </div>
      <ol className={s.stepperList} ref={listRef}>
        {steps.map((info, i) => {
          const n = i + 1;
          return (
            <li key={n} className={s.stepperItem}>
              <Link
                to={stepUrl(n)}
                className={s.stepperLink}
                aria-current={n === current ? 'step' : undefined}
                data-done={String(isDone(n))}
                title={info.title}
              >
                <span className={s.circle}>{n}</span>
                <span className={s.stepperLabel}>{info.short}</span>
              </Link>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
