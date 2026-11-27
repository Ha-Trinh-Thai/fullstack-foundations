import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import s from './Demo.module.css';

export type DemoKnob = { selector: string; property: string; values: string[]; label?: string };
export type ChosenKnob = { selector: string; property: string; value: string };
export type DemoProps = {
  html: string;
  css: string;
  js?: string;
  /** Frame height in px, fixed so the panel does not jump. */
  height: number;
  knobs?: DemoKnob[];
  caption?: string;
  /** Show the read-only CSS view; default: on when there are knobs. */
  showCss?: boolean;
  /**
   * Show this demo in the lesson's stage instead of the step text (it replaces the step's
   * diagram). The frame then grows to fill the stage; `height` becomes its minimum.
   */
  stage?: boolean;
};

const MAX_KNOBS = 3;
const MAX_LOG_LINES = 8;

/** Palette tokens copied into the frame (it cannot read the page's CSS variables). */
export const DEMO_TOKENS = [
  '--paper',
  '--card',
  '--card-2',
  '--ink',
  '--ink-2',
  '--muted',
  '--line',
  '--line-strong',
  '--edge',
  '--green',
  '--green-2',
  '--green-3',
  '--orange',
  '--violet',
  '--blue',
  '--rust',
  '--radius',
  '--font-mono',
] as const;

const BASE_CSS = `*, *::before, *::after { box-sizing: border-box; }
html, body { margin: 0; background: var(--card); color: var(--ink); }
body { padding: 12px; font: 13px/1.5 var(--font-mono, ui-monospace, monospace); }`;

/** Console capture for JS demos: forwards console output and uncaught errors to the host. */
function prelude(run: number) {
  return `(function () {
  var __demoRun=${run};
  function fmt(a) {
    if (typeof a === 'string') return a;
    if (a instanceof Error) return a.name + ': ' + a.message;
    try { var j = JSON.stringify(a); return j === undefined ? String(a) : j; } catch (e) { return String(a); }
  }
  function send(level, args) {
    try { parent.postMessage({ type: 'demo-log', level: level, text: Array.prototype.map.call(args, fmt).join(' '), run: __demoRun }, '*'); } catch (e) {}
  }
  ['log', 'info', 'warn', 'error'].forEach(function (level) {
    var original = console[level];
    console[level] = function () { send(level, arguments); if (original) original.apply(console, arguments); };
  });
  addEventListener('error', function (e) { send('error', [e.message || 'Error']); });
  addEventListener('unhandledrejection', function (e) { send('error', ['Uncaught (in promise) ' + fmt(e.reason)]); });
})();`;
}

/** `</style` would end the style element early; `\3c ` is the CSS escape for `<` (same meaning in strings). */
const escapeCss = (css: string) => css.replace(/<\/(style)/gi, '\\3c /$1');
/** `</script` would end the script element early; `<\/` means the same in JS strings, templates and regexes. */
const escapeJs = (js: string) => js.replace(/<\/(script)/gi, '<\\/$1');

export const knobRule = (k: ChosenKnob) => `${k.selector} { ${k.property}: ${k.value}; }`;

/** The whole frame document. Pure, so tests can check it without running a frame. */
export function buildSrcdoc({
  html,
  css,
  js,
  tokens,
  knobs,
  colorScheme = 'light',
  run = 0,
}: {
  html: string;
  css: string;
  js?: string;
  tokens: Record<string, string>;
  knobs: ChosenKnob[];
  /** Matches the site theme so scrollbars and form controls in the frame match too. */
  colorScheme?: 'light' | 'dark';
  run?: number;
}): string {
  const vars = Object.entries(tokens)
    .filter(([, v]) => v)
    .map(([k, v]) => `${k}: ${v};`)
    .join(' ');
  const style = [`:root { color-scheme: ${colorScheme}; ${vars} }`, BASE_CSS, css, ...knobs.map(knobRule)].join('\n');
  const scripts = js ? `<script>${prelude(run)}</script>\n<script>${escapeJs(js)}</script>\n` : '';
  return `<!doctype html>
<html><head><meta charset="utf-8">
<style>${escapeCss(style)}</style>
</head><body>
${html}
${scripts}</body></html>`;
}

function readTokens(): Record<string, string> {
  const cs = getComputedStyle(document.documentElement);
  const tokens: Record<string, string> = {};
  for (const name of DEMO_TOKENS) tokens[name] = cs.getPropertyValue(name).trim();
  return tokens;
}

function readScheme(): 'light' | 'dark' {
  const t = document.documentElement.dataset.theme;
  if (t === 'dark' || t === 'light') return t;
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

type LogLine = { id: number; level: string; text: string };

function isLog(d: unknown): d is { type: 'demo-log'; level: string; text: string; run: number } {
  if (!d || typeof d !== 'object') return false;
  const o = d as Record<string, unknown>;
  return o.type === 'demo-log' && typeof o.level === 'string' && typeof o.text === 'string' && typeof o.run === 'number';
}

export function Demo({
  html,
  css,
  js,
  height,
  knobs: knobsProp = [],
  caption,
  showCss,
  stage,
}: DemoProps) {
  const tooManyKnobs = knobsProp.length > MAX_KNOBS;
  useEffect(() => {
    if (tooManyKnobs) console.warn(`<Demo>: at most ${MAX_KNOBS} knobs; extra knobs are ignored`);
  }, [tooManyKnobs]);
  const knobs = knobsProp.slice(0, MAX_KNOBS);
  const [picked, setPicked] = useState<number[]>(() => knobs.map(() => 0));
  const [tokens, setTokens] = useState(readTokens);
  const [scheme, setScheme] = useState(readScheme);
  const [run, setRun] = useState(1);
  const [logs, setLogs] = useState<LogLine[]>([]);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const runRef = useRef(run);
  runRef.current = run;
  const logId = useRef(0);
  const knobRefs = useRef<(HTMLButtonElement | null)[][]>([]);
  // Chrome runs a sandboxed (opaque-origin) frame in its own process. If the frame has its srcdoc
  // when it is inserted, the script runs before the frame has been told its size, so layout reads
  // (offsetWidth, getBoundingClientRect) return 0. JS demos therefore get their srcdoc only once
  // the frame has been laid out. CSS-only demos have no script and render straight away.
  // Each run mounts a new iframe (see `key` below), so the wait is per run.
  const [sizedRun, setSizedRun] = useState(0);
  const laidOut = !js || typeof ResizeObserver === 'undefined' || sizedRun === run;

  /** Every rebuild (knob, theme, Run again) starts a new run and clears the log. */
  const rebuild = () => {
    setRun((r) => r + 1);
    setLogs([]);
  };

  useEffect(() => {
    const refresh = () => {
      setTokens(readTokens());
      setScheme(readScheme());
      setRun((r) => r + 1);
      setLogs([]);
    };
    const observer = new MutationObserver(refresh);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    // index.html always sets data-theme, but follow the system setting too in case it is missing.
    const media = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-color-scheme: dark)') : null;
    const onMedia = () => {
      if (!document.documentElement.dataset.theme) refresh();
    };
    media?.addEventListener?.('change', onMedia);
    return () => {
      observer.disconnect();
      media?.removeEventListener?.('change', onMedia);
    };
  }, []);

  useEffect(() => {
    const el = frameRef.current;
    if (laidOut || !el) return;
    const observer = new ResizeObserver((entries) => {
      const r = entries[entries.length - 1]?.contentRect;
      if (r && r.width > 0 && r.height > 0) {
        observer.disconnect();
        setSizedRun(run);
      }
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [laidOut, run]);

  useEffect(() => {
    if (!js) return;
    const onMessage = (e: MessageEvent) => {
      const win = frameRef.current?.contentWindow;
      if (!win || e.source !== win || !isLog(e.data) || e.data.run !== runRef.current) return;
      const { level, text } = e.data;
      setLogs((prev) => [...prev, { id: ++logId.current, level, text }].slice(-MAX_LOG_LINES));
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [js]);

  const chosen: ChosenKnob[] = knobs.map((k, i) => ({
    selector: k.selector,
    property: k.property,
    value: k.values[picked[i] ?? 0] ?? k.values[0],
  }));
  // JS demos carry the run id so Run again reloads an otherwise identical document and stale
  // messages from the previous run can be told apart; CSS-only demos have no script to carry it.
  const srcdoc = buildSrcdoc({ html, css, js, tokens, knobs: chosen, colorScheme: scheme, run: js ? run : 0 });

  const choose = (knob: number, value: number) => {
    if (picked[knob] === value) return;
    setPicked((p) => p.map((v, i) => (i === knob ? value : v)));
    rebuild();
  };

  const onKnobKey = (knob: number, e: KeyboardEvent<HTMLButtonElement>) => {
    const n = knobs[knob].values.length;
    const cur = picked[knob] ?? 0;
    const next =
      e.key === 'ArrowRight' || e.key === 'ArrowDown'
        ? (cur + 1) % n
        : e.key === 'ArrowLeft' || e.key === 'ArrowUp'
          ? (cur - 1 + n) % n
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : null;
    if (next === null) return;
    e.preventDefault();
    choose(knob, next);
    knobRefs.current[knob]?.[next]?.focus();
  };

  const cssView = showCss ?? knobs.length > 0;

  return (
    <figure className={s.demo} data-demo-stage={stage || undefined}>
      {knobs.length > 0 && (
        <div className={s.knobs}>
          {knobs.map((k, ki) => {
            const name = k.label ?? k.property;
            return (
              <div key={ki} className={s.knob}>
                <span className={s.knobLabel} aria-hidden="true">
                  {name}
                </span>
                <div role="radiogroup" aria-label={name} className={s.pills}>
                  {k.values.map((v, vi) => {
                    const on = (picked[ki] ?? 0) === vi;
                    return (
                      <button
                        key={vi}
                        type="button"
                        role="radio"
                        aria-checked={on}
                        tabIndex={on ? 0 : -1}
                        className={s.pill}
                        ref={(el) => {
                          (knobRefs.current[ki] ??= [])[vi] = el;
                        }}
                        onClick={() => choose(ki, vi)}
                        onKeyDown={(e) => onKnobKey(ki, e)}
                      >
                        {v}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* A new element per run: changing srcdoc on a live iframe is a navigation that adds a
          browser history entry, so Back would rewind the demo instead of leaving the page. */}
      <iframe
        key={run}
        ref={frameRef}
        className={s.frame}
        title={caption ?? 'Live demo'}
        sandbox={js ? 'allow-scripts' : ''}
        srcDoc={laidOut ? srcdoc : undefined}
        style={stage ? { minHeight: `${height}px` } : { height: `${height}px` }}
      />

      {js && (
        <div className={s.console}>
          <div className={s.consoleHead}>
            <span>Console</span>
            <button type="button" className={s.runAgain} onClick={rebuild}>
              Run again
            </button>
          </div>
          <div role="log" aria-live="polite" className={s.log}>
            {logs.length === 0 ? (
              <span className={s.empty}>No output yet</span>
            ) : (
              logs.map((l) => (
                <div key={l.id} data-level={l.level} className={s.line}>
                  {l.text}
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {cssView && (
        <pre className={s.css} data-css-view="" aria-label="CSS">
          <code>
            {css.trim()}
            {chosen.map((k, i) => (
              <span key={i}>
                {'\n'}
                <mark className={s.mark}>{knobRule(k)}</mark>
              </span>
            ))}
          </code>
        </pre>
      )}

      {caption && <figcaption className={s.caption}>{caption}</figcaption>}
    </figure>
  );
}
