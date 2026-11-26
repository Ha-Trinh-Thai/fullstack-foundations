import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import type { StepInfo } from '../content-index/types';
import s from './LessonPage.module.css';

export interface StepCardProps {
  /** 0 = intro */
  current: number;
  total: number;
  /** The current step's title and kind; absent on the intro. */
  info?: StepInfo;
  back?: string;
  next: { to: string; label: string };
  /** A scene is on the stage, so R and Space do something. */
  sceneKeys: boolean;
  /** The lesson is marked done: offer to undo that. */
  onMarkIncomplete?: () => void;
  children?: ReactNode;
}

const kindLabel = (k: string) => k[0].toUpperCase() + k.slice(1);

/** The right column: where the reader is, the step text, and the way on. */
export function StepCard({
  current,
  total,
  info,
  back,
  next,
  sceneKeys,
  onMarkIncomplete,
  children,
}: StepCardProps) {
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
      <div className={s.buttons}>
        {back !== undefined && (
          <Link className={s.btn} to={back}>
            <Icon name="arrow-left" size={14} />
            Back
          </Link>
        )}
        <Link className={`${s.btn} ${s.primary}`} to={next.to}>
          {next.label}
          <Icon name="arrow-right" size={14} />
        </Link>
      </div>
      <p className={s.hints}>
        <kbd>←</kbd> <kbd>→</kbd> step
        {sceneKeys && (
          <>
            {' · '}
            <kbd>R</kbd> replay · <kbd>Space</kbd> pause
          </>
        )}
      </p>
      {onMarkIncomplete && (
        <button type="button" className={s.linkBtn} onClick={onMarkIncomplete}>
          ✓ Completed · Mark incomplete
        </button>
      )}
    </section>
  );
}
