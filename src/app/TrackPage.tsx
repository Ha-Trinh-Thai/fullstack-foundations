import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import { findTrack, lessonGroups, progressKey } from '../content-index/lookup';
import { MOVED_TRACKS, useProgress } from '../lesson/progress';
import { Icon } from '../ui/Icon';
import { accent, moduleNum } from './accent';
import { NotFound } from './NotFound';
import s from './pages.module.css';

export function TrackPage() {
  const { track: trackId = '' } = useParams();
  const track = findTrack(index, trackId);
  const { progress } = useProgress();
  // Groups start collapsed; this holds the ones expanded by a click, keyed `track/module/group`.
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  if (!track && Object.hasOwn(MOVED_TRACKS, trackId)) return <Navigate to={`/${MOVED_TRACKS[trackId]}`} replace />;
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
            lessonGroups(m).map((run) => {
              const groupKey = `${track.id}/${m.id}/${run.title}`;
              const groupDone = run.lessons.filter((l) => progress[progressKey(l)]?.done).length;
              const groupOpen = !run.title || !!expanded[groupKey];
              const panelId = `group-${track.id}-${m.id}-${run.title ?? ''}`.replace(/\s+/g, '-');
              return (
                <div key={run.title ?? m.id}>
                  {run.title && (
                    <h3 className={s.group}>
                      <button
                        type="button"
                        className={s.groupBtn}
                        aria-expanded={groupOpen}
                        aria-controls={panelId}
                        onClick={() => setExpanded((e) => ({ ...e, [groupKey]: !groupOpen }))}
                      >
                        <Icon name={groupOpen ? 'chevron-down' : 'chevron-right'} size={14} />
                        <span>{run.title}</span>
                        <span className={s.groupCount} aria-hidden>
                          {groupDone}/{run.lessons.length}
                        </span>
                        <span className={s.srOnly}>
                          , {groupDone} of {run.lessons.length} done
                        </span>
                      </button>
                    </h3>
                  )}
                  <ul id={panelId} className={s.lessonList} hidden={!groupOpen}>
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
              );
            })
          )}
        </section>
      ))}
    </div>
  );
}
