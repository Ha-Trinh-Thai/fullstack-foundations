import { useState, type Ref } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import { findLesson, findTrack } from '../content-index/lookup';
import { Icon } from '../ui/Icon';
import { Search } from './Search';
import { sectionOf } from './section';
import { PracticeCrumbs } from '../practice/lazy';
import { currentTheme, setTheme, type Theme } from './theme';
import s from './Layout.module.css';

function ThemeToggle() {
  const [theme, setT] = useState<Theme>(currentTheme);
  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      className={s.iconBtn}
      aria-label={`Switch to ${next} theme`}
      onClick={() => {
        setTheme(next);
        setT(next);
      }}
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  );
}

const SECTIONS = [
  { id: 'foundations', title: 'Foundations', to: '/' },
  { id: 'practice', title: 'Practice', to: '/practice' },
] as const;

export function Topbar({
  onMenu,
  drawerOpen = false,
  menuRef,
  sidebarCollapsed,
  onToggleSidebar,
}: {
  onMenu: () => void;
  drawerOpen?: boolean;
  menuRef?: Ref<HTMLButtonElement>;
  sidebarCollapsed: boolean;
  onToggleSidebar: () => void;
}) {
  const { track: trackId, lesson: slug } = useParams();
  const track = trackId ? findTrack(index, trackId) : undefined;
  const lesson = track && slug ? findLesson(index, track.id, slug) : undefined;
  const section = sectionOf(useLocation().pathname);
  return (
    <header className={s.topbar}>
      <button
        type="button"
        className={`${s.iconBtn} ${s.menuBtn}`}
        ref={menuRef}
        aria-label="Open menu"
        aria-expanded={drawerOpen}
        aria-controls="course-sidebar"
        onClick={onMenu}
      >
        ☰
      </button>
      <button
        type="button"
        className={`${s.iconBtn} ${s.collapseBtn}`}
        aria-label={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
        aria-expanded={!sidebarCollapsed}
        title={sidebarCollapsed ? 'Show sidebar' : 'Hide sidebar'}
        onClick={onToggleSidebar}
      >
        <Icon name={sidebarCollapsed ? 'panel-left-open' : 'panel-left-close'} size={18} />
      </button>
      <nav aria-label="Sections" className={s.sections}>
        {SECTIONS.map((item) => (
          <Link
            key={item.id}
            to={item.to}
            className={s.section}
            aria-current={item.id === section ? 'true' : undefined}
          >
            {item.title}
          </Link>
        ))}
      </nav>
      {section === 'practice' ? (
        <PracticeCrumbs />
      ) : (
        track && (
          <nav aria-label="Breadcrumb" className={s.crumbs}>
            <Link to={`/${track.id}`}>{track.title}</Link>
            {lesson && (
              <>
                <Icon name="chevron-right" size={12} />
                <span className={s.crumbCurrent}>{lesson.title}</span>
              </>
            )}
          </nav>
        )
      )}
      <Search />
      <ThemeToggle />
    </header>
  );
}
