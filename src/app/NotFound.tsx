import { Link } from 'react-router-dom';
import s from './pages.module.css';

export function NotFound({ what = 'page' }: { what?: string }) {
  return (
    <div className={s.page}>
      <h1>Not found</h1>
      <p className={s.muted}>That {what} doesn’t exist (yet).</p>
      <p>
        <Link to="/">Back to home</Link>
      </p>
    </div>
  );
}
