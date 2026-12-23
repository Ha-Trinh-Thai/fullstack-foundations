import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { MDXContent } from 'mdx/types';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import index from 'virtual:content-index';
import {
  findLesson,
  findLessonBySlug,
  findTrack,
  lessonLoaders,
  nextReadableLesson,
  progressKey,
} from '../content-index/lookup';
import type { LessonMeta } from '../content-index/types';
import { NotFound } from '../app/NotFound';
import { accent } from '../app/accent';
import { mdxComponents } from '../mdx/components';
import { DiagramDefaultsContext, linkRouteFor } from '../diagram/iso/DiagramDefaults';
import { ReaderContext, type SceneControls } from './StepContext';
import { LessonHeader } from './LessonHeader';
import { LearnCard } from './LearnCard';
import { StepCard } from './StepCard';
import { Stepper } from './Stepper';
import { StepNav } from './StepNav';
import { StubPage } from './StubPage';
import { useProgress } from './progress';
import { SideResizer, useSideWidth } from './SideResizer';
import s from './LessonPage.module.css';

export function LessonPage() {
  const { track = '', lesson: slug = '', step } = useParams();
  const lesson = findLesson(index, track, slug);
  if (!lesson) {
    // Old links to a lesson that moved to another track (React and Vue left Frontend) still work.
    const moved = findLessonBySlug(index, slug);
    if (moved) return <Navigate to={`/${moved.track}/${moved.slug}${step ? `/${step}` : ''}`} replace />;
    return <NotFound what="lesson" />;
  }
  if (lesson.status === 'stub') return <StubPage lesson={lesson} />;

  const total = lesson.steps.length;
  const base = `/${lesson.track}/${lesson.slug}`;
  if (step !== undefined) {
    if (!/^\d+$/.test(step)) return <Navigate to={base} replace />;
    if (Number(step) > total) return <Navigate to={`${base}/${total}`} replace />;
  }
  // Keyed by lesson so the stage and loaded content reset between lessons.
  return (
    <Reader key={lesson.path} lesson={lesson} current={step === undefined ? 0 : Number(step)} />
  );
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
  !!el &&
  (el.tagName === 'INPUT' ||
    el.tagName === 'TEXTAREA' ||
    el.tagName === 'SELECT' ||
    (el as HTMLElement).isContentEditable);

/** Space activates these itself; it only pauses the scene when focus is elsewhere. */
const isControl = (el: Element | null) =>
  !!el && !!el.closest('button, a[href], input, select, textarea, summary');

function Reader({ lesson, current }: { lesson: LessonMeta; current: number }) {
  const navigate = useNavigate();
  const track = findTrack(index, lesson.track)!;
  const { Content, error } = useLessonContent(lesson);
  const [diagram, setDiagram] = useState<ReactNode | null>(null);
  const [sceneControls, setSceneControls] = useState<SceneControls | null>(null);
  const { progress, markStep, setDone } = useProgress();
  const [sideWidth, setSideWidth] = useSideWidth();
  const key = progressKey(lesson);
  const total = lesson.steps.length;
  const base = `/${lesson.track}/${lesson.slug}`;
  const stepUrl = (n: number) => (n === 0 ? base : `${base}/${n}`);
  const next = nextReadableLesson(index, lesson);
  const done = !!progress[key]?.done;
  const linkRoute = linkRouteFor(lesson.track);
  const diagramDefaults = useMemo(() => ({ linkRoute }), [linkRoute]);

  // Ticks and filled circles: the furthest step ever reached (stored), or the one on screen.
  const entry = progress[key];
  const furthest = Math.max(entry?.maxStep ?? entry?.lastStep ?? 0, current);
  const isReached = (n: number) => done || n <= furthest;

  useEffect(() => {
    markStep(key, current);
    if (total > 0 && current === total) setDone(key, true);
  }, [key, current, total, markStep, setDone]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const focus = document.activeElement;
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || isTyping(focus)) return;
      if (e.key === 'ArrowRight' && current < total) navigate(`${base}/${current + 1}`);
      else if (e.key === 'ArrowLeft' && current > 0) navigate(`${base}/${current - 1}`);
      else if (sceneControls && (e.key === 'r' || e.key === 'R')) sceneControls.replay();
      else if (sceneControls && e.key === ' ' && !isControl(focus)) {
        e.preventDefault();
        sceneControls.togglePause();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, total, base, navigate, sceneControls]);

  // A new step is read from its start: the side column goes back to its top, and what scrolls the
  // whole lesson (<main> on narrow screens, the article in short windows) moves up to the stage. It
  // never scrolls down by itself.
  const articleRef = useRef<HTMLElement>(null);
  const shownStep = useRef(current);
  useLayoutEffect(() => {
    if (shownStep.current === current) return;
    shownStep.current = current;
    const article = articleRef.current;
    const main = article?.closest('main');
    const side = article?.querySelector('[data-side]');
    if (side) side.scrollTop = 0;
    if (!article || !main) return;
    const stage = article.querySelector<HTMLElement>('[data-testid="stage"]');
    for (const box of [main, article]) {
      const top =
        stage && !stage.hidden
          ? stage.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop - 12
          : 0;
      if (box.scrollTop > top) box.scrollTop = Math.max(0, top);
    }
  }, [current]);

  const info = current > 0 ? lesson.stepInfo[current - 1] : undefined;
  const nextLink =
    current < total
      ? {
          to: stepUrl(current + 1),
          label: current === 0 ? 'Start' : `Next: ${lesson.stepInfo[current].short}`,
        }
      : next
        ? { to: `/${next.track}/${next.slug}`, label: `Next lesson: ${next.title}` }
        : { to: `/${track.id}`, label: `Back to ${track.title}` };

  return (
    <ReaderContext.Provider value={{ current, setDiagram, setSceneControls }}>
      <DiagramDefaultsContext.Provider value={diagramDefaults}>
        <article
          ref={articleRef}
          className={s.lesson}
          style={{
            ...accent(track.color),
            ...(sideWidth !== null ? { '--side-w': `${sideWidth}px` } : null),
          }}
        >
          {/* DOM order is the reading and Tab order at every width: header, stage, resize
            handle, step card, learn card, then the footer (stepper + Back/Next). Wide screens place
            them with grid areas; narrower ones move only the learn card below the footer. */}
          <LessonHeader lesson={lesson} track={track} />
          <div className={s.stage} data-testid="stage" hidden={!diagram}>
            {diagram}
          </div>
          <SideResizer width={sideWidth} onChange={setSideWidth} />
          <div className={s.side} data-side>
            <StepCard
              current={current}
              total={total}
              info={info}
              onMarkIncomplete={done ? () => setDone(key, false) : undefined}
            >
              {error ? (
                <p role="alert">Couldn’t load this lesson.</p>
              ) : Content ? (
                <Content components={mdxComponents} />
              ) : (
                <p className={s.muted}>Loading…</p>
              )}
            </StepCard>
            <LearnCard items={lesson.learn} isReached={isReached} />
          </div>
          <div className={s.footer}>
            {total > 0 && (
              <Stepper
                steps={lesson.stepInfo}
                current={current}
                isDone={(n) => n !== current && isReached(n)}
                stepUrl={stepUrl}
              />
            )}
            <StepNav
              back={current > 0 ? stepUrl(current - 1) : undefined}
              next={nextLink}
              sceneKeys={!!sceneControls}
            />
          </div>
        </article>
      </DiagramDefaultsContext.Provider>
    </ReaderContext.Provider>
  );
}
