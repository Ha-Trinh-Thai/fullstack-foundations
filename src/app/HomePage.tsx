import { Link } from 'react-router-dom';
import index from 'virtual:content-index';
import { allLessons, findLesson, progressKey } from '../content-index/lookup';
import { lastVisited, useProgress } from '../lesson/progress';
import { accent } from './accent';
import s from './pages.module.css';

export function HomePage() {
  const { progress } = useProgress();
  const last = lastVisited(progress);
  const lastLesson = last ? findLesson(index, last.track, last.slug) : undefined;

  return (
    <div className={s.homePage}>
      <h1 className={s.hero}>Foundations</h1>
      <p className={s.muted}>Full-stack fundamentals, one step at a time.</p>
      <p className={s.muted}>
        <Link to="/practice">Practice: fix outages in a running story →</Link>
      </p>

      {last && lastLesson && (
        <Link className={s.continue} to={`/${last.track}/${last.slug}${last.step ? `/${last.step}` : ''}`}>
          Continue: {lastLesson.title}
          {last.step ? ` · step ${last.step}` : ''} →
        </Link>
      )}

      <div className={s.cards}>
        {index.tracks.map((t) => {
          const lessons = allLessons(t);
          const written = lessons.filter((l) => l.status !== 'stub');
          const done = written.filter((l) => progress[progressKey(l)]?.done).length;
          return (
            <Link key={t.id} to={`/${t.id}`} className={s.card} style={accent(t.color)}>
              <h2>{t.title}</h2>
              <p className={s.muted}>{t.description}</p>
              <p className={s.meta}>
                {written.length > 0
                  ? `${done} / ${written.length} lessons done`
                  : 'No lessons written yet'}
                {' · '}
                {lessons.length} planned
              </p>
              <div className={s.bar} aria-hidden>
                <span style={{ width: written.length ? `${(done / written.length) * 100}%` : 0 }} />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
