import { useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import { allLessons, progressKey } from '../content-index/lookup';
import { useProgress } from '../lesson/progress';
import { accent, moduleNum } from './accent';
import s from './Layout.module.css';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { track: currentTrack, lesson: currentLesson } = useParams();
  const { progress } = useProgress();
  const [open, setOpen] = useState<Record<string, boolean>>({});

  // Navigating to a track always expands it.
  useEffect(() => {
    if (currentTrack) setOpen((o) => ({ ...o, [currentTrack]: true }));
  }, [currentTrack]);

  const isOpen = (id: string) => open[id] ?? id === currentTrack;

  const readable = index.tracks.flatMap(allLessons).filter((l) => l.status !== 'stub');
  const doneCount = readable.filter((l) => progress[progressKey(l)]?.done).length;

  return (
    <>
      <nav aria-label="Course" className={s.nav}>
        {index.tracks.map((t) => (
          <div key={t.id} className={s.navTrack} style={accent(t.color)}>
            <button
              type="button"
              className={s.navTrackBtn}
              aria-expanded={isOpen(t.id)}
              onClick={() => setOpen((o) => ({ ...o, [t.id]: !isOpen(t.id) }))}
            >
              <span className={s.chev} aria-hidden>
                {isOpen(t.id) ? '▾' : '▸'}
              </span>
              {t.title}
            </button>
            {isOpen(t.id) &&
              t.modules.map((m, i) => (
                <div key={m.id} className={s.navModule}>
                  <div className={s.navModuleTitle}>
                    <span className={s.num}>{moduleNum(i)}</span> {m.title}
                  </div>
                  {m.lessons.length === 0 ? (
                    <div className={s.navEmpty}>coming soon</div>
                  ) : (
                    m.lessons.map((l) => {
                      const done = !!progress[progressKey(l)]?.done;
                      const current = t.id === currentTrack && l.slug === currentLesson;
                      return (
                        <NavLink
                          key={l.slug}
                          to={`/${t.id}/${l.slug}`}
                          className={s.navLesson}
                          data-status={l.status}
                          data-done={String(done)}
                          aria-current={current ? 'page' : undefined}
                          onClick={onNavigate}
                        >
                          <span className={s.mark} aria-hidden>
                            {done ? '✓' : current ? '●' : ''}
                          </span>
                          <span className={s.navLessonTitle}>{l.title}</span>
                          {l.status === 'draft' && <span className={s.badge}>draft</span>}
                        </NavLink>
                      );
                    })
                  )}
                </div>
              ))}
          </div>
        ))}
      </nav>
      <div className={s.meter} data-testid="progress-meter">
        <div className={s.meterText}>
          <span>Progress</span>
          <span>
            {doneCount} / {readable.length}
          </span>
        </div>
        <div className={s.meterBar} aria-hidden>
          <div style={{ width: `${readable.length ? (100 * doneCount) / readable.length : 0}%` }} />
        </div>
      </div>
    </>
  );
}
