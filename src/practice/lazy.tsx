/* The only way src/app reaches Practice pages and story data, so both stay out of the entry chunk. */
import { lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import s from '../app/pages.module.css';

/** Shown where a page chunk could not be fetched. React.lazy keeps the result, so only a reload retries. */
function LoadFailed() {
  return (
    <div className={s.page} role="alert">
      <p>Couldn’t load this page. Check your connection, then reload.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </div>
  );
}

const Nothing = () => null;

function deferred<P extends object>(
  load: () => Promise<ComponentType<P>>,
  { fallback = null, failed: Failed = Nothing }: { fallback?: ReactNode; failed?: ComponentType } = {},
) {
  // A rejected load would otherwise reach React Router's error screen and replace the whole app.
  // React.lazy's prop types don't follow a generic `P`; the wrapper keeps the real ones.
  const Lazy = lazy(async () => {
    try {
      return { default: await load() };
    } catch (error) {
      console.error('Could not load a Practice chunk', error);
      return { default: Failed as ComponentType<P> };
    }
  }) as unknown as ComponentType<P>;
  return function Deferred(props: P) {
    return (
      <Suspense fallback={fallback}>
        <Lazy {...props} />
      </Suspense>
    );
  };
}

const page = {
  fallback: (
    <div className={s.page}>
      <p className={s.muted}>Loading…</p>
    </div>
  ),
  failed: LoadFailed,
};

export const PracticeHome = deferred(() => import('./PracticeHome').then((m) => m.PracticeHome), page);
export const StoryPage = deferred(() => import('./StoryPage').then((m) => m.StoryPage), page);
export const ScenarioPage = deferred(() => import('./ScenarioPage').then((m) => m.ScenarioPage), page);
// The sidebar and breadcrumb are left out if they fail; the page and top bar carry on.
export const PracticeSidebar = deferred(() =>
  import('./PracticeSidebar').then((m) => m.PracticeSidebar),
);
export const PracticeCrumbs = deferred(() =>
  import('./PracticeCrumbs').then((m) => m.PracticeCrumbs),
);
