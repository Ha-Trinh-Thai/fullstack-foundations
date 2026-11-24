import { useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import s from './Layout.module.css';

export function Layout() {
  const [drawer, setDrawer] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setDrawer(false), [pathname]);

  return (
    <div className={s.shell} data-drawer={drawer ? 'open' : 'closed'}>
      <Topbar onMenu={() => setDrawer((d) => !d)} />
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
