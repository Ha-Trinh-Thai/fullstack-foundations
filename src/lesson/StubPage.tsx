import { Link } from 'react-router-dom';
import index from 'virtual:content-index';
import { findTrack } from '../content-index/lookup';
import type { LessonMeta } from '../content-index/types';
import { accent } from '../app/accent';
import s from './LessonPage.module.css';

export function StubPage({ lesson }: { lesson: LessonMeta }) {
  const track = findTrack(index, lesson.track)!;
  return (
    <article className={s.lesson} style={accent(track.color)}>
      <header className={s.header}>
        <h1 className={s.title}>{lesson.title}</h1>
        <p className={s.stepLabel}>Not written yet</p>
      </header>
      <div className={s.text}>
        {lesson.summary && <p className={s.summary}>{lesson.summary}</p>}
        <p className={s.muted}>
          Write it in <code>content{lesson.path.replace(/^\/content/, '')}</code> and set{' '}
          <code>status: draft</code> or <code>ready</code>.
        </p>
        <p>
          <Link to={`/${track.id}`}>Back to {track.title}</Link>
        </p>
      </div>
    </article>
  );
}
