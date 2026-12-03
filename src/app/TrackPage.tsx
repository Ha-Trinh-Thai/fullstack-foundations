import { Link, useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import { findTrack, lessonGroups, progressKey } from '../content-index/lookup';
import { useProgress } from '../lesson/progress';
import { accent, moduleNum } from './accent';
import { NotFound } from './NotFound';
import s from './pages.module.css';

export function TrackPage() {
  const { track: trackId = '' } = useParams();
  const track = findTrack(index, trackId);
  const { progress } = useProgress();
  if (!track) return <NotFound what="track" />;

  return (
    <div className={s.page} style={accent(track.color)}>
      <h1 className={s.trackTitle}>{track.title}</h1>
      <p className={s.muted}>{track.description}</p>
      {track.modules.map((m, i) => (
        <section key={m.id} className={s.module}>
          <h2>
            <span className={s.num}>{moduleNum(i)}</span> {m.title}
          </h2>
          {m.lessons.length === 0 ? (
            <p className={s.muted}>Coming soon</p>
          ) : (
            lessonGroups(m).map((run) => (
              <div key={run.title ?? m.id}>
                {run.title && <h3 className={s.group}>{run.title}</h3>}
                <ul className={s.lessonList}>
                  {run.lessons.map((l) => (
                    <li key={l.slug} data-status={l.status}>
                      <Link to={`/${track.id}/${l.slug}`}>{l.title}</Link>
                      {progress[progressKey(l)]?.done && (
                        <span className={s.badgeDone}>✓ done</span>
                      )}
                      {l.status === 'stub' && <span className={s.badge}>not written</span>}
                      {l.status === 'draft' && <span className={s.badge}>draft</span>}
                      {l.summary && <p className={s.muted}>{l.summary}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </section>
      ))}
    </div>
  );
}
