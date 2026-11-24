import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type { MDXContent } from 'mdx/types';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import { findLesson, findTrack, lessonLoaders, nextReadableLesson, progressKey } from '../content-index/lookup';
import type { LessonMeta } from '../content-index/types';
import { NotFound } from '../app/NotFound';
import { accent } from '../app/accent';
import { mdxComponents } from '../mdx/components';
import { ReaderContext } from './StepContext';
import { StubPage } from './StubPage';
import { useProgress } from './progress';
import s from './LessonPage.module.css';

export function LessonPage() {
  const { track = '', lesson: slug = '', step } = useParams();
  const lesson = findLesson(index, track, slug);
  if (!lesson) return <NotFound what="lesson" />;
  if (lesson.status === 'stub') return <StubPage lesson={lesson} />;

  const total = lesson.steps.length;
  const base = `/${lesson.track}/${lesson.slug}`;
  if (step !== undefined) {
    if (!/^\d+$/.test(step)) return <Navigate to={base} replace />;
    if (Number(step) > total) return <Navigate to={`${base}/${total}`} replace />;
  }
  // Keyed by lesson so the stage and loaded content reset between lessons.
  return <Reader key={lesson.path} lesson={lesson} current={step === undefined ? 0 : Number(step)} />;
}

function useLessonContent(lesson: LessonMeta) {
  const [state, setState] = useState<{ Content: MDXContent | null; error: boolean }>({
    Content: null,
    error: false,
  });
  useEffect(() => {
    let alive = true;
    const load = lessonLoaders[lesson.path];
    if (!load) {
      setState({ Content: null, error: true });
      return;
    }
    load().then(
      (mod) => alive && setState({ Content: mod.default, error: false }),
      () => alive && setState({ Content: null, error: true }),
    );
    return () => {
      alive = false;
    };
  }, [lesson.path]);
  return state;
}

const isTyping = (el: Element | null) =>
  !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || (el as HTMLElement).isContentEditable);

function Reader({ lesson, current }: { lesson: LessonMeta; current: number }) {
  const navigate = useNavigate();
  const track = findTrack(index, lesson.track)!;
  const { Content, error } = useLessonContent(lesson);
  const [diagram, setDiagram] = useState<ReactNode | null>(null);
  const { progress, markStep, setDone } = useProgress();
  const key = progressKey(lesson);
  const total = lesson.steps.length;
  const base = `/${lesson.track}/${lesson.slug}`;
  const stepUrl = (n: number) => (n === 0 ? base : `${base}/${n}`);
  const next = nextReadableLesson(index, lesson);
  const done = !!progress[key]?.done;

  useEffect(() => {
    markStep(key, current);
    if (total > 0 && current === total) setDone(key, true);
  }, [key, current, total, markStep, setDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTyping(document.activeElement)) return;
      if (e.key === 'ArrowRight' && current < total) navigate(`${base}/${current + 1}`);
      else if (e.key === 'ArrowLeft' && current > 0) navigate(`${base}/${current - 1}`);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, total, base, navigate]);

  return (
    <article className={s.lesson} style={accent(track.color)}>
      <header className={s.header}>
        <h1 className={s.title}>
          {lesson.title}
          {lesson.status === 'draft' && <span className={s.badge}>Draft</span>}
        </h1>
        <p className={s.stepLabel} aria-live="polite">
          {current === 0
            ? `${total} steps${lesson.minutes ? ` · ${lesson.minutes} min` : ''}${lesson.level ? ` · ${lesson.level}` : ''}`
            : `Step ${current} of ${total} · ${lesson.steps[current - 1]}`}
        </p>
      </header>

      <div className={s.stage} data-testid="stage" hidden={!diagram}>
        {diagram}
      </div>

      <div className={s.text}>
        {current === 0 && lesson.summary && <p className={s.summary}>{lesson.summary}</p>}
        {error ? (
          <p role="alert">Couldn’t load this lesson.</p>
        ) : Content ? (
          <ReaderContext.Provider value={{ current, setDiagram }}>
            <Content components={mdxComponents} />
          </ReaderContext.Provider>
        ) : (
          <p className={s.muted}>Loading…</p>
        )}
        {current === 0 && total > 0 && (
          <ol className={s.stepList} aria-label="Steps">
            {lesson.steps.map((t, i) => (
              <li key={i}>
                <Link to={stepUrl(i + 1)}>{t}</Link>
              </li>
            ))}
          </ol>
        )}
      </div>

      <footer className={s.footer}>
        <nav className={s.dots} aria-label="Step navigation">
          {Array.from({ length: total + 1 }, (_, i) => (
            <Link
              key={i}
              to={stepUrl(i)}
              className={s.dot}
              data-on={String(i === current)}
              aria-label={i === 0 ? 'Intro' : `Step ${i}`}
              aria-current={i === current ? 'step' : undefined}
            />
          ))}
        </nav>
        <div className={s.buttons}>
          {current > 0 && (
            <Link className={s.btn} to={stepUrl(current - 1)}>
              ‹ Prev
            </Link>
          )}
          {current < total ? (
            <Link className={`${s.btn} ${s.primary}`} to={stepUrl(current + 1)}>
              {current === 0 ? 'Start' : 'Next'} ›
            </Link>
          ) : next ? (
            <Link className={`${s.btn} ${s.primary}`} to={`/${next.track}/${next.slug}`}>
              Next lesson: {next.title} ›
            </Link>
          ) : (
            <Link className={`${s.btn} ${s.primary}`} to={`/${track.id}`}>
              Back to {track.title}
            </Link>
          )}
        </div>
        {done && (
          <button type="button" className={s.linkBtn} onClick={() => setDone(key, false)}>
            ✓ Completed · Mark incomplete
          </button>
        )}
      </footer>
    </article>
  );
}
