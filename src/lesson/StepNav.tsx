import { Link } from 'react-router-dom';
import { Icon } from '../ui/Icon';
import s from './LessonPage.module.css';

export interface StepNavProps {
  back?: string;
  next: { to: string; label: string };
  /** A scene is on the stage, so R and Space do something. */
  sceneKeys: boolean;
}

/** Back / Next and the keyboard hints; sits beside the "In this lesson" stepper. */
export function StepNav({ back, next, sceneKeys }: StepNavProps) {
  return (
    <nav className={s.stepNav} aria-label="Step navigation">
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
    </nav>
  );
}
