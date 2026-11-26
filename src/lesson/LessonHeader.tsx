import type { LessonMeta, TrackInfo } from '../content-index/types';
import { Icon, type IconName } from '../ui/Icon';
import { moduleNum } from '../app/accent';
import s from './LessonPage.module.css';

/** Breadcrumb (module and lesson position), title with chips, and the summary. */
export function LessonHeader({ lesson, track }: { lesson: LessonMeta; track: TrackInfo }) {
  const mi = track.modules.findIndex((m) => m.id === lesson.module);
  const mod = track.modules[mi];
  const li = mod ? mod.lessons.findIndex((l) => l.slug === lesson.slug) : -1;
  const total = lesson.steps.length;
  const chips = [
    lesson.minutes ? { text: `${lesson.minutes} min`, icon: 'clock' as IconName, tone: 'time' } : null,
    lesson.level ? { text: lesson.level, icon: 'gauge' as IconName, tone: 'level' } : null,
    { text: `${total} ${total === 1 ? 'step' : 'steps'}`, icon: 'list-ordered' as IconName, tone: 'steps' },
  ].filter((c): c is { text: string; icon: IconName; tone: string } => !!c);

  return (
    <header className={s.header}>
      {mod && (
        <p className={s.crumb} data-testid="lesson-crumb">
          <span className={s.crumbNum}>{moduleNum(mi)}.</span> {mod.title}{' '}
          <span aria-hidden>/</span> Lesson {li + 1} of {mod.lessons.length}
        </p>
      )}
      <h1 className={s.title}>
        {lesson.title}
        {lesson.status === 'draft' && <span className={s.badge}>Draft</span>}
      </h1>
      <ul className={s.chips} aria-label="About this lesson">
        {chips.map((c) => (
          <li key={c.text} className={s.chip} data-tone={c.tone}>
            <Icon name={c.icon} size={14} />
            {c.text}
          </li>
        ))}
      </ul>
      {lesson.summary && <p className={s.summary}>{lesson.summary}</p>}
    </header>
  );
}
