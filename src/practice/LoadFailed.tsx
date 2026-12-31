import s from '../app/pages.module.css';

/** Shown where a download failed. The browser may keep the failure, so only a reload retries. */
export function LoadFailed() {
  return (
    <div className={s.page} role="alert">
      <p>Couldn’t load this page. Check your connection, then reload.</p>
      <button type="button" onClick={() => window.location.reload()}>
        Reload
      </button>
    </div>
  );
}
