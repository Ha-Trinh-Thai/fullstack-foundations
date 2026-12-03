import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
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
  useEffect(() => setDrawer(false), [pathname]);

  return (
    <div
      className={s.shell}
      data-drawer={drawer ? 'open' : 'closed'}
      data-sidebar={collapsed ? 'collapsed' : 'open'}
    >
      <Topbar
        onMenu={() => setDrawer((d) => !d)}
        sidebarCollapsed={collapsed}
        onToggleSidebar={toggleSidebar}
      />
      <aside className={s.sidebar}>
        <Sidebar onNavigate={() => setDrawer(false)} />
      </aside>
      {drawer && <div className={s.scrim} onClick={() => setDrawer(false)} aria-hidden />}
      <main className={s.main}>
        <Outlet />
      </main>
    </div>
  );
}
