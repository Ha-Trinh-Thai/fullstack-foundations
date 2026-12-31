import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import index from 'virtual:content-index';
import { findLesson } from '../content-index/lookup';
import { Flow } from '../diagram/flow/Flow';
import { Icon } from '../ui/Icon';
import { InlineCode } from '../ui/InlineCode';
import { nextScenario, scenarioKey } from './lookup';
import { usePractice } from './practice-progress';
import type { Option, Scenario, Story } from './types';
import s from './practice.module.css';

/** One scenario: watch the problem, pick a fix, watch what it does. Give it a `key` per scenario. */
export function ScenarioPlayer({ story, scenario }: { story: Story; scenario: Scenario }) {
  const key = scenarioKey(story.id, scenario.id);
  const { progress, openScenario, recordTry } = usePractice();
  const [chosen, setChosen] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const [sample, setSample] = useState(false);
  const verdictRef = useRef<HTMLHeadingElement>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const retrying = useRef(false);

  // Before paint, so old "tried" marks of a solved scenario never flash. Safe to run twice.
  useLayoutEffect(() => openScenario(key), [openScenario, key]);

  // Focus moves once the new controls are on screen (and the radios enabled again).
  useEffect(() => {
    const heading = verdictRef.current;
    if (submitted && heading) {
      // Scroll only as far as needed, so the drawing stays in view (jsdom has no scrollIntoView).
      heading.focus({ preventScroll: true });
      heading.scrollIntoView?.({ block: 'nearest' });
    } else if (retrying.current) {
      retrying.current = false;
      firstRef.current?.focus();
    }
  }, [submitted]);

  const result = scenario.options.find((o) => o.id === submitted);
  const tried = progress[key]?.tried ?? [];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const option = scenario.options.find((o) => o.id === chosen);
    if (!option || submitted) return;
    setSubmitted(option.id);
    recordTry(key, option.id, option.correct);
  };

  const retry = () => {
    retrying.current = true;
    setChosen(null);
    setSubmitted(null);
  };

  return (
    <div className={s.player}>
      <div className={s.drawing}>
        {result ? <Flow {...result.flow} loop={false} /> : <Flow {...scenario.problem} />}
      </div>
      <div className={s.answer}>
        <form onSubmit={submit}>
          <fieldset className={s.choices} disabled={!!result}>
            <legend className={s.question}><InlineCode text={scenario.question} /></legend>
            <div className={s.options}>
              {scenario.options.map((option, i) => (
                <label key={option.id} className={s.option}>
                  <input
                    ref={i === 0 ? firstRef : undefined}
                    type="radio"
                    name={key}
                    value={option.id}
                    checked={chosen === option.id}
                    onChange={() => setChosen(option.id)}
                  />
                  <span className={s.optionText}>
                    <InlineCode text={option.text} />
                    {tried.includes(option.id) && <span className={s.tried}> tried</span>}
                  </span>
                </label>
              ))}
            </div>
            {result ? (
              <p className={s.locked}>
                <Icon name="lock" size={13} />
                Choices locked
              </p>
            ) : (
              <button type="submit" className={s.primary} disabled={!chosen}>
                Try it
              </button>
            )}
          </fieldset>
        </form>
        {result && (
          <Verdict
            ref={verdictRef}
            option={result}
            story={story}
            scenario={scenario}
            sample={sample}
            onSample={() => setSample((v) => !v)}
            onRetry={retry}
          />
        )}
      </div>
    </div>
  );
}

const Verdict = forwardRef<
  HTMLHeadingElement,
  {
    option: Option;
    story: Story;
    scenario: Scenario;
    sample: boolean;
    onSample: () => void;
    onRetry: () => void;
  }
>(function Verdict({ option, story, scenario, sample, onSample, onRetry }, ref) {
  const { track, slug } = scenario.lesson;
  const next = nextScenario(story, scenario.id);
  return (
    <section className={s.verdict} data-correct={option.correct}>
      <h2 ref={ref} tabIndex={-1} className={s.verdictTitle}>
        <Icon name={option.correct ? 'circle-check' : 'alert-triangle'} size={20} />
        {option.correct ? 'Fixed it' : 'Not fixed'}
      </h2>
      <p><InlineCode text={option.why} /></p>
      {option.correct ? (
        <>
          <h3>Explain it simply</h3>
          <p>Say in your own words why this works, then compare.</p>
          <button type="button" className={s.secondary} onClick={onSample}>
            {sample ? 'Hide the sample answer' : 'Show a sample answer'}
          </button>
          {sample && <p className={s.sample}><InlineCode text={scenario.explainSimply} /></p>}
          <h3>What it costs</h3>
          <p><InlineCode text={scenario.costs} /></p>
          <p>
            Learn more:{' '}
            <Link to={`/${track}/${slug}`}>{findLesson(index, track, slug)?.title ?? slug}</Link>
          </p>
          <Link
            className={s.primary}
            state={{ focusHeading: true }}
            to={next ? `/practice/${story.id}/${next.id}` : `/practice/${story.id}`}
          >
            {next ? 'Next scenario' : 'Back to the story'}
            <Icon name="arrow-right" size={14} />
          </Link>
        </>
      ) : (
        <button type="button" className={s.primary} onClick={onRetry}>
          <Icon name="rotate-ccw" size={14} />
          Try another fix
        </button>
      )}
    </section>
  );
});
