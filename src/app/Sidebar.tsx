import { Fragment, useEffect, useState } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import { lessonGroups, progressKey } from '../content-index/lookup';
import { useProgress } from '../lesson/progress';
import { Icon } from '../ui/Icon';
import { accent, folderColor, MODULE_ICONS, moduleNum, TRACK_ICONS } from './accent';
import s from './Layout.module.css';

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { track: currentTrack, lesson: currentLesson } = useParams();
  const { progress } = useProgress();
  const [open, setOpen] = useState<Record<string, boolean>>({});
  // Modules and lesson groups start collapsed and open only on a click; this holds the
  // expanded ones, keyed `track/module` (or `track/module/group` for a lesson group).
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  // Navigating to a track always expands it.
  useEffect(() => {
    if (currentTrack) setOpen((o) => ({ ...o, [currentTrack]: true }));
  }, [currentTrack]);

  const isOpen = (id: string) => open[id] ?? id === currentTrack;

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
                <Icon name={isOpen(t.id) ? 'chevron-down' : 'chevron-right'} size={14} />
              </span>
              <Icon name={TRACK_ICONS[t.id] ?? 'folder'} size={16} className={s.trackIcon} />
              {t.title}
            </button>
            {isOpen(t.id) &&
              t.modules.map((m, i) => {
                const key = `${t.id}/${m.id}`;
                const moduleOpen = !!expanded[key];
                return (
                  <div key={m.id} className={s.navModule}>
                    <button
                      type="button"
                      className={s.navModuleTitle}
                      aria-expanded={moduleOpen}
                      onClick={() => setExpanded((e) => ({ ...e, [key]: !moduleOpen }))}
                    >
                      <span className={s.chev} aria-hidden>
                        <Icon name={moduleOpen ? 'chevron-down' : 'chevron-right'} size={12} />
                      </span>
                      <span className={s.folder} data-folder-color={folderColor(i)}>
                        <Icon name={MODULE_ICONS[m.id] ?? 'folder'} size={15} />
                      </span>
                      <span className={s.moduleName}>
                        <span className={s.num}>{moduleNum(i)}.</span> {m.title}
                      </span>
                      <span className={s.moduleCount}>
                        {m.lessons.filter((l) => progress[progressKey(l)]?.done).length}/
                        {m.lessons.length}
                      </span>
                    </button>
                    {!moduleOpen ? null : m.lessons.length === 0 ? (
                      <div className={s.navEmpty}>coming soon</div>
                    ) : (
                      lessonGroups(m).map((run) => {
                        const groupKey = `${key}/${run.title}`;
                        const groupDone = run.lessons.filter(
                          (l) => progress[progressKey(l)]?.done,
                        ).length;
                        const groupOpen = !run.title || !!expanded[groupKey];
                        const panelId = `nav-group-${t.id}-${m.id}-${run.title ?? ''}`.replace(
                          /\s+/g,
                          '-',
                        );
                        return (
                          <Fragment key={run.title ?? m.id}>
                            {run.title && (
                              <button
                                type="button"
                                className={s.navGroup}
                                aria-expanded={groupOpen}
                                aria-controls={panelId}
                                onClick={() => setExpanded((e) => ({ ...e, [groupKey]: !groupOpen }))}
                              >
                                <span className={s.chev} aria-hidden>
                                  <Icon
                                    name={groupOpen ? 'chevron-down' : 'chevron-right'}
                                    size={12}
                                  />
                                </span>
                                <span className={s.moduleName} data-group>
                                  {run.title}
                                </span>
                                <span className={s.moduleCount} aria-hidden>
                                  {groupDone}/{run.lessons.length}
                                </span>
                                <span className={s.srOnly}>
                                  , {groupDone} of {run.lessons.length} done
                                </span>
                              </button>
                            )}
                            <div id={panelId} hidden={!groupOpen}>
                              {run.lessons.map((l) => {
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
                                      <Icon name={done ? 'circle-check' : 'circle'} size={14} />
                                    </span>
                                    <span className={s.navLessonTitle}>{l.title}</span>
                                    {l.status === 'draft' && <span className={s.badge}>draft</span>}
                                  </NavLink>
                                );
                              })}
                            </div>
                          </Fragment>
                        );
                      })
                    )}
                  </div>
                );
              })}
          </div>
        ))}
      </nav>
    </>
  );
}
