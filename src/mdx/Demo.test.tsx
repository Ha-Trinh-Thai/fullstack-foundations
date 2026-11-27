import { act, fireEvent, render, screen } from '@testing-library/react';
import { mdxComponents } from './components';
import { buildSrcdoc, Demo } from './Demo';

const TOKENS = { '--card': '#f8f0e6', '--ink': '#1d1b18' };

function frame(container: HTMLElement) {
  return container.querySelector('iframe') as HTMLIFrameElement;
}

function post(source: MessageEventSource | null, data: unknown) {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data, source }));
  });
}

/** The run id the current srcdoc was built with (embedded in the JS prelude). */
function runOf(f: HTMLIFrameElement) {
  return Number(/__demoRun=(\d+)/.exec(f.getAttribute('srcdoc') ?? '')?.[1]);
}

let themeStyle: HTMLStyleElement;
beforeEach(() => {
  themeStyle = document.createElement('style');
  themeStyle.textContent = `:root { --card: #f8f0e6; --ink: #1d1b18; }
    :root[data-theme='dark'] { --card: #26231e; --ink: #efe6d6; }`;
  document.head.appendChild(themeStyle);
  document.documentElement.dataset.theme = 'light';
});
afterEach(() => {
  themeStyle.remove();
  delete document.documentElement.dataset.theme;
});

describe('buildSrcdoc', () => {
  test('contains the html, the css and a :root block with the tokens', () => {
    const doc = buildSrcdoc({ html: '<p class="x">hi</p>', css: '.x { color: red; }', tokens: TOKENS, knobs: [] });
    expect(doc).toContain('<p class="x">hi</p>');
    expect(doc).toContain('.x { color: red; }');
    expect(doc).toMatch(/:root\s*\{[^}]*--card:\s*#f8f0e6/);
    expect(doc).toMatch(/:root\s*\{[^}]*--ink:\s*#1d1b18/);
  });

  test('appends each knob as selector { property: value }', () => {
    const doc = buildSrcdoc({
      html: '',
      css: '.row { display: flex; }',
      tokens: TOKENS,
      knobs: [{ selector: '.row', property: 'justify-content', value: 'center' }],
    });
    expect(doc).toContain('.row { justify-content: center; }');
    expect(doc.indexOf('.row { justify-content: center; }')).toBeGreaterThan(doc.indexOf('.row { display: flex; }'));
  });

  test('</style> inside css cannot close the style slot', () => {
    const doc = buildSrcdoc({ html: '<b>after</b>', css: '.x::after { content: "</style><i>"; }', tokens: TOKENS, knobs: [] });
    const parsed = new DOMParser().parseFromString(doc, 'text/html');
    expect(parsed.querySelectorAll('style')).toHaveLength(1);
    expect(parsed.querySelector('i')).toBeNull();
    expect(parsed.body.querySelector('b')?.textContent).toBe('after');
  });

  test('</script> inside js cannot close the script slot', () => {
    const doc = buildSrcdoc({ html: '', css: '', js: 'console.log("</script><i>x</i>")', tokens: TOKENS, knobs: [] });
    const parsed = new DOMParser().parseFromString(doc, 'text/html');
    expect(parsed.querySelector('i')).toBeNull();
    const scripts = [...parsed.querySelectorAll('script')].map((s) => s.textContent ?? '');
    expect(scripts.some((s) => s.includes('console.log("<\\/script><i>x</i>")'))).toBe(true);
  });

  test('the :root block carries color-scheme so frame scrollbars and controls match the theme', () => {
    expect(buildSrcdoc({ html: '', css: '', tokens: TOKENS, knobs: [] })).toMatch(/:root\s*\{[^}]*color-scheme:\s*light/);
    expect(buildSrcdoc({ html: '', css: '', tokens: TOKENS, knobs: [], colorScheme: 'dark' })).toMatch(
      /:root\s*\{[^}]*color-scheme:\s*dark/,
    );
  });

  test('normal html leaves the css and js slots intact', () => {
    const html = '<main><h1>Title</h1><!-- note --><button>Go</button><br/><input value="a > b"></main>';
    const doc = buildSrcdoc({ html, css: '.x { color: red; }', js: 'console.log("ok")', tokens: TOKENS, knobs: [] });
    const parsed = new DOMParser().parseFromString(doc, 'text/html');
    expect(parsed.querySelectorAll('style')).toHaveLength(1);
    expect(parsed.querySelector('style')?.textContent).toContain('.x { color: red; }');
    const scripts = [...parsed.querySelectorAll('script')];
    expect(scripts).toHaveLength(2);
    expect(scripts[1].textContent).toBe('console.log("ok")');
    expect(parsed.body.querySelector('main button')?.textContent).toBe('Go');
  });

  test('without js there is no script at all', () => {
    const doc = buildSrcdoc({ html: '<p>x</p>', css: '', tokens: TOKENS, knobs: [] });
    expect(doc).not.toMatch(/<script/i);
  });
});

describe('Demo', () => {
  test('a CSS-only demo is sandboxed with no permissions, fixed height and a title', () => {
    const { container } = render(<Demo html="<p>x</p>" css="p { color: red; }" height={180} />);
    const f = frame(container);
    expect(f.getAttribute('sandbox')).toBe('');
    expect(f.style.height).toBe('180px');
    expect(f.getAttribute('title')).toBe('Live demo');
    expect(f.getAttribute('srcdoc')).toContain('<p>x</p>');
    expect(f.getAttribute('srcdoc')).toMatch(/--card:\s*#f8f0e6/);
  });

  test('a JS demo gets allow-scripts but never allow-same-origin', () => {
    const { container } = render(<Demo html="" css="" js="console.log(1)" height={120} caption="Counter" />);
    const f = frame(container);
    expect(f.getAttribute('sandbox')).toBe('allow-scripts');
    expect(f.getAttribute('sandbox')).not.toContain('allow-same-origin');
    expect(f.getAttribute('title')).toBe('Counter');
    expect(screen.getByText('Counter')).toBeInTheDocument();
  });

  const knobs = [{ selector: '.row', property: 'justify-content', values: ['flex-start', 'center', 'space-between'] }];

  test('knobs are radios in a radiogroup; the first value starts checked', () => {
    render(<Demo html="" css=".row { display: flex; }" height={100} knobs={knobs} />);
    const group = screen.getByRole('radiogroup', { name: 'justify-content' });
    expect(group).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'flex-start' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'center' })).toHaveAttribute('aria-checked', 'false');
  });

  test('clicking a knob value rebuilds the srcdoc and marks the button checked', () => {
    const { container } = render(<Demo html="" css=".row { display: flex; }" height={100} knobs={knobs} />);
    fireEvent.click(screen.getByRole('radio', { name: 'center' }));
    expect(screen.getByRole('radio', { name: 'center' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'flex-start' })).toHaveAttribute('aria-checked', 'false');
    expect(frame(container).getAttribute('srcdoc')).toContain('.row { justify-content: center; }');
    expect(frame(container).getAttribute('srcdoc')).not.toContain('justify-content: flex-start');
  });

  test('arrow keys move the knob selection', () => {
    const { container } = render(<Demo html="" css="" height={100} knobs={knobs} />);
    const first = screen.getByRole('radio', { name: 'flex-start' });
    fireEvent.keyDown(first, { key: 'ArrowRight' });
    expect(screen.getByRole('radio', { name: 'center' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('radio', { name: 'center' })).toHaveFocus();
    fireEvent.keyDown(screen.getByRole('radio', { name: 'center' }), { key: 'ArrowLeft' });
    fireEvent.keyDown(screen.getByRole('radio', { name: 'flex-start' }), { key: 'ArrowLeft' });
    expect(screen.getByRole('radio', { name: 'space-between' })).toHaveAttribute('aria-checked', 'true');
    expect(frame(container).getAttribute('srcdoc')).toContain('justify-content: space-between');
  });

  test('the CSS view shows the css and highlights the knobbed declaration', () => {
    const { container } = render(<Demo html="" css=".row { display: flex; }" height={100} knobs={knobs} />);
    const view = container.querySelector('[data-css-view]') as HTMLElement;
    expect(view).toHaveTextContent('.row { display: flex; }');
    let mark = view.querySelector('mark');
    expect(mark).toHaveTextContent('.row { justify-content: flex-start; }');
    fireEvent.click(screen.getByRole('radio', { name: 'space-between' }));
    mark = view.querySelector('mark');
    expect(mark).toHaveTextContent('.row { justify-content: space-between; }');
  });

  test('showCss={false} hides the CSS view; showCss shows it without knobs', () => {
    const { container, rerender } = render(<Demo html="" css="p {}" height={100} knobs={knobs} showCss={false} />);
    expect(container.querySelector('[data-css-view]')).toBeNull();
    rerender(<Demo html="" css="p {}" height={100} />);
    expect(container.querySelector('[data-css-view]')).toBeNull();
    rerender(<Demo html="" css="p {}" height={100} showCss />);
    expect(container.querySelector('[data-css-view]')).toHaveTextContent('p {}');
  });

  test('a theme change rebuilds the srcdoc with the new token values', async () => {
    const { container } = render(<Demo html="" css="" height={100} />);
    expect(frame(container).getAttribute('srcdoc')).toMatch(/--card:\s*#f8f0e6/);
    await act(async () => {
      document.documentElement.dataset.theme = 'dark';
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(frame(container).getAttribute('srcdoc')).toMatch(/--card:\s*#26231e/);
    expect(frame(container).getAttribute('srcdoc')).toMatch(/--ink:\s*#efe6d6/);
  });

  test('the frame follows the theme in color-scheme', async () => {
    const { container } = render(<Demo html="" css="" height={100} />);
    expect(frame(container).getAttribute('srcdoc')).toMatch(/color-scheme:\s*light/);
    await act(async () => {
      document.documentElement.dataset.theme = 'dark';
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(frame(container).getAttribute('srcdoc')).toMatch(/color-scheme:\s*dark/);
  });

  test('a log message from the frame appends a line; other sources and shapes are ignored', () => {
    const { container } = render(<Demo html="" css="" js="console.log('hi')" height={100} />);
    const f = frame(container);
    const run = runOf(f);
    post(f.contentWindow, { type: 'demo-log', level: 'log', text: 'hello', run });
    post(f.contentWindow, { type: 'demo-log', level: 'error', text: 'boom', run });
    post(window, { type: 'demo-log', level: 'log', text: 'spoofed', run });
    post(f.contentWindow, { type: 'other', level: 'log', text: 'wrong shape', run });
    post(f.contentWindow, { type: 'demo-log', level: 'log', text: 'stale', run: run - 1 });
    const log = screen.getByRole('log');
    expect(log).toHaveTextContent('hello');
    expect(log).toHaveTextContent('boom');
    expect(log).not.toHaveTextContent('spoofed');
    expect(log).not.toHaveTextContent('wrong shape');
    expect(log).not.toHaveTextContent('stale');
    expect(screen.getByText('boom').closest('[data-level]')).toHaveAttribute('data-level', 'error');
  });

  test('the log keeps only the newest 8 lines', () => {
    const { container } = render(<Demo html="" css="" js="1" height={100} />);
    const f = frame(container);
    for (let i = 1; i <= 10; i++) post(f.contentWindow, { type: 'demo-log', level: 'log', text: `line ${i}`, run: runOf(f) });
    const lines = screen.getByRole('log').querySelectorAll('[data-level]');
    expect(lines).toHaveLength(8);
    expect(lines[0]).toHaveTextContent('line 3');
    expect(lines[7]).toHaveTextContent('line 10');
  });

  test('Run again rebuilds the srcdoc and clears the log', () => {
    const { container } = render(<Demo html="" css="" js="console.log(1)" height={100} />);
    const f = frame(container);
    const before = f.getAttribute('srcdoc');
    post(f.contentWindow, { type: 'demo-log', level: 'log', text: 'first run', run: runOf(f) });
    expect(screen.getByRole('log')).toHaveTextContent('first run');
    fireEvent.click(screen.getByRole('button', { name: /run again/i }));
    expect(frame(container).getAttribute('srcdoc')).not.toBe(before);
    expect(screen.getByRole('log')).not.toHaveTextContent('first run');
  });

  // Changing srcdoc on a live iframe is a navigation that adds a history entry (Back would rewind
  // the demo instead of the page), so every rebuild must swap in a fresh iframe element instead.
  describe('every rebuild replaces the iframe element', () => {
    test('after a knob change', () => {
      const { container } = render(<Demo html="" css=".row {}" height={100} knobs={knobs} />);
      const before = frame(container);
      fireEvent.click(screen.getByRole('radio', { name: 'center' }));
      expect(frame(container)).not.toBe(before);
      expect(before.isConnected).toBe(false);
      expect(frame(container).getAttribute('srcdoc')).toContain('justify-content: center');
    });

    test('after a theme change', async () => {
      const { container } = render(<Demo html="" css="" height={100} />);
      const before = frame(container);
      await act(async () => {
        document.documentElement.dataset.theme = 'dark';
        await new Promise((r) => setTimeout(r, 0));
      });
      expect(frame(container)).not.toBe(before);
      expect(frame(container).getAttribute('srcdoc')).toMatch(/--card:\s*#26231e/);
    });

    test('after Run again', () => {
      const { container } = render(<Demo html="" css="" js="1" height={100} />);
      const before = frame(container);
      fireEvent.click(screen.getByRole('button', { name: /run again/i }));
      expect(frame(container)).not.toBe(before);
      expect(runOf(frame(container))).toBe(runOf(before) + 1);
    });
  });

  test('a theme change clears the log', async () => {
    const { container } = render(<Demo html="" css="" js="1" height={100} />);
    const f = frame(container);
    post(f.contentWindow, { type: 'demo-log', level: 'log', text: 'light run', run: runOf(f) });
    expect(screen.getByRole('log')).toHaveTextContent('light run');
    await act(async () => {
      document.documentElement.dataset.theme = 'dark';
      await new Promise((r) => setTimeout(r, 0));
    });
    expect(screen.getByRole('log')).not.toHaveTextContent('light run');
  });

  test('a CSS-only demo has no log and no Run again button', () => {
    render(<Demo html="" css="" height={100} />);
    expect(screen.queryByRole('log')).toBeNull();
    expect(screen.queryByRole('button', { name: /run again/i })).toBeNull();
  });
});

test('Demo is available in every lesson without imports', () => {
  expect(mdxComponents.Demo).toBe(Demo);
});

describe('JS demos wait for layout', () => {
  // A sandboxed (opaque-origin) frame runs in its own process in Chrome; if it gets its srcdoc while
  // being inserted, the script runs before the frame knows its size (offsetWidth 0).
  type Cb = (entries: { contentRect: { width: number; height: number } }[]) => void;
  let observers: { cb: Cb; disconnected: boolean }[] = [];
  const resize = (width: number) =>
    act(() => {
      for (const o of observers) if (!o.disconnected) o.cb([{ contentRect: { width, height: 100 } }]);
    });
  beforeEach(() => {
    observers = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        o: { cb: Cb; disconnected: boolean };
        constructor(cb: Cb) {
          this.o = { cb, disconnected: false };
          observers.push(this.o);
        }
        observe() {}
        disconnect() {
          this.o.disconnected = true;
        }
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  test('the srcdoc is set only once the frame has a size, and only once', () => {
    const { container } = render(<Demo html="" css="" js="console.log(1)" height={100} />);
    const f = frame(container);
    expect(f.hasAttribute('srcdoc')).toBe(false);
    resize(0);
    expect(f.hasAttribute('srcdoc')).toBe(false);
    resize(240);
    const first = f.getAttribute('srcdoc');
    expect(first).toContain('console.log(1)');
    expect(runOf(f)).toBe(1);
    resize(300);
    expect(f.getAttribute('srcdoc')).toBe(first);
  });

  test('every new frame waits for its own size: Run again before and after sizing', () => {
    const { container } = render(<Demo html="" css="" js="console.log(1)" height={100} />);
    fireEvent.click(screen.getByRole('button', { name: /run again/i }));
    expect(frame(container).hasAttribute('srcdoc')).toBe(false);
    resize(240);
    expect(runOf(frame(container))).toBe(2);
    fireEvent.click(screen.getByRole('button', { name: /run again/i }));
    const fresh = frame(container);
    expect(fresh.hasAttribute('srcdoc')).toBe(false);
    resize(240);
    expect(frame(container)).toBe(fresh);
    expect(runOf(fresh)).toBe(3);
  });

  test('a CSS-only demo renders straight away', () => {
    const { container } = render(<Demo html="<p>x</p>" css="" height={100} />);
    expect(frame(container).getAttribute('srcdoc')).toContain('<p>x</p>');
  });
});

describe('stage demos', () => {
  test('a stage demo marks itself so the stage can let it fill the space, with height as a minimum', () => {
    const { container } = render(<Demo stage html="<p>x</p>" css="p{}" height={180} />);
    const fig = container.querySelector('figure')!;
    expect(fig).toHaveAttribute('data-demo-stage');
    const frame = container.querySelector('iframe')!;
    expect(frame.style.minHeight).toBe('180px');
    expect(frame.style.height).toBe('');
  });

  test('a demo in the step text keeps its fixed height and no stage mark', () => {
    const { container } = render(<Demo html="<p>x</p>" css="p{}" height={180} />);
    expect(container.querySelector('figure')).not.toHaveAttribute('data-demo-stage');
    expect(container.querySelector('iframe')!.style.height).toBe('180px');
  });
});
