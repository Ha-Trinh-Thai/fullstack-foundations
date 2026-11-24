import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import { findLesson, findTrack } from '../content-index/lookup';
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

export function Topbar({ onMenu }: { onMenu: () => void }) {
  const { track: trackId, lesson: slug } = useParams();
  const track = trackId ? findTrack(index, trackId) : undefined;
  const lesson = track && slug ? findLesson(index, track.id, slug) : undefined;
  return (
    <header className={s.topbar}>
      <button type="button" className={`${s.iconBtn} ${s.menuBtn}`} aria-label="Open menu" onClick={onMenu}>
        ☰
      </button>
      <nav aria-label="Breadcrumb" className={s.crumbs}>
        <Link to="/" className={s.brand}>
          Foundations
        </Link>
        {track && (
          <>
            <span aria-hidden>▸</span>
            <Link to={`/${track.id}`}>{track.title}</Link>
          </>
        )}
        {lesson && (
          <>
            <span aria-hidden>▸</span>
            <span className={s.crumbCurrent}>{lesson.title}</span>
          </>
        )}
      </nav>
      <ThemeToggle />
    </header>
  );
}
