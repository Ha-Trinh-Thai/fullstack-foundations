import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { sectionOf } from './section';
import { PracticeSidebar } from '../practice/lazy';
import s from './Layout.module.css';

const SIDEBAR_KEY = 'foundations:sidebar';

function storedCollapsed(): boolean {
  try {
    return localStorage.getItem(SIDEBAR_KEY) === 'collapsed';
  } catch {
    return false;
  }
}

export function Layout() {
  const [drawer, setDrawer] = useState(false);
  // Wide screens only: the sidebar can be hidden; the choice is remembered like the theme.
  const [collapsed, setCollapsed] = useState(storedCollapsed);
  const toggleSidebar = () =>
    setCollapsed((c) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, c ? 'open' : 'collapsed');
      } catch {
        /* storage unavailable: applies for this visit only */
      }
      return !c;
    });
  const { pathname } = useLocation();
  const menuRef = useRef<HTMLButtonElement>(null);
  const asideRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const section = sectionOf(pathname);
  // <main> scrolls, not the window, and it outlives the page: a new page (track, lesson, story or
  // scenario) opens at its top. Steps of one lesson share a page; the reader handles those.
  const page = pathname
    .split('/')
    .slice(1, section === 'practice' ? 4 : 3)
    .join('/');
  useLayoutEffect(() => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
  }, [page]);
  useEffect(() => setDrawer(false), [pathname]);
  useEffect(() => {
    if (!drawer) return;
    const onKey = (e: KeyboardEvent) => {
      // Search marks its own Escape (closing its list) as handled.
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing) return;
      if (asideRef.current?.contains(document.activeElement)) menuRef.current?.focus();
      setDrawer(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawer]);

  return (
    <div
      className={s.shell}
      data-drawer={drawer ? 'open' : 'closed'}
      data-sidebar={collapsed ? 'collapsed' : 'open'}
    >
      <Topbar
        onMenu={() => setDrawer((d) => !d)}
        drawerOpen={drawer}
        menuRef={menuRef}
        sidebarCollapsed={collapsed}
        onToggleSidebar={toggleSidebar}
      />
      <aside id="course-sidebar" ref={asideRef} className={s.sidebar}>
        {section === 'practice' ? (
          <PracticeSidebar onNavigate={() => setDrawer(false)} />
        ) : (
          <Sidebar onNavigate={() => setDrawer(false)} />
        )}
      </aside>
      {drawer && <div className={s.scrim} onClick={() => setDrawer(false)} aria-hidden />}
      <main ref={mainRef} className={s.main}>
        <Outlet />
      </main>
    </div>
  );
}
