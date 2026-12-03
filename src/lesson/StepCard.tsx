import type { ReactNode } from 'react';
import type { StepInfo } from '../content-index/types';
import s from './LessonPage.module.css';

export interface StepCardProps {
  /** 0 = intro */
  current: number;
  total: number;
  /** The current step's title and kind; absent on the intro. */
  info?: StepInfo;
  /** The lesson is marked done: offer to undo that. */
  onMarkIncomplete?: () => void;
  children?: ReactNode;
}

const kindLabel = (k: string) => k[0].toUpperCase() + k.slice(1);

/** The right column: where the reader is and the step text (Back/Next live in StepNav). */
export function StepCard({ current, total, info, onMarkIncomplete, children }: StepCardProps) {
  return (
    <section
      className={`${s.card} ${s.stepCard}`}
      data-testid="step-card"
      aria-labelledby="step-card-title"
    >
      <div className={s.cardTop}>
        <span className={s.cardLabel} aria-live="polite">
          {current === 0 ? 'INTRO' : `STEP ${current} / ${total}`}
        </span>
        {info?.kind && (
          <span className={s.kind} data-kind={info.kind}>
            {kindLabel(info.kind)}
          </span>
        )}
      </div>
      <h2 className={s.stepTitle} id="step-card-title">
        {info ? info.title : 'Overview'}
      </h2>
      <div className={s.text}>{children}</div>
      {onMarkIncomplete && (
        <button type="button" className={s.linkBtn} onClick={onMarkIncomplete}>
          ✓ Completed · Mark incomplete
        </button>
      )}
    </section>
  );
}
