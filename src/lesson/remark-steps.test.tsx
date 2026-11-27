import { evaluate } from '@mdx-js/mdx';
import * as runtime from 'react/jsx-runtime';
import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { remarkSteps } from './remark-steps';
import { ReaderContext, stepComponents } from './StepContext';

function Diagram({ id }: { id: string }) {
  return <svg data-testid={`diagram-${id}`} />;
}

function Scene({ id }: { id: string }) {
  return <svg data-testid={`scene-${id}`} />;
}

async function compile(src: string) {
  const mod = await evaluate(src, { ...runtime, remarkPlugins: [remarkSteps] });
  return mod.default;
}

async function renderAt(src: string, current: number) {
  const Content = await compile(src);
  const calls: (ReactNode | null)[] = [];
  render(
    <ReaderContext.Provider value={{ current, setDiagram: (el) => calls.push(el) }}>
      <Content components={{ ...stepComponents, Diagram, Scene }} />
    </ReaderContext.Provider>,
  );
  return calls;
}

/** Renders whatever was last passed to setDiagram, so tests can inspect it. */
function renderDiagram(el: ReactNode | null | undefined) {
  const { container } = render(<div>{el}</div>);
  return within(container as HTMLElement);
}

const lesson = `Intro text

## First
<Diagram id="d1" />

First body

## Second

Second body

## Third
<Diagram id="d3" />

Third body
`;

test('only the current step body renders', async () => {
  await renderAt(lesson, 2);
  expect(screen.getByText('Second body')).toBeInTheDocument();
  expect(screen.queryByText('First body')).not.toBeInTheDocument();
  expect(screen.queryByText('Intro text')).not.toBeInTheDocument();
});

test('the step heading itself is not rendered in the body', async () => {
  await renderAt(lesson, 1);
  expect(screen.queryByRole('heading', { name: 'First' })).not.toBeInTheDocument();
});

test('intro renders at step 0 and sets no diagram', async () => {
  const calls = await renderAt(lesson, 0);
  expect(screen.getByText('Intro text')).toBeInTheDocument();
  expect(screen.queryByText('First body')).not.toBeInTheDocument();
  expect(calls.at(-1)).toBeNull();
});

test('the diagram is lifted out of the body, not rendered inline', async () => {
  await renderAt(lesson, 1);
  expect(screen.queryByTestId('diagram-d1')).not.toBeInTheDocument();
});

test('current step passes its own diagram to setDiagram', async () => {
  const calls = await renderAt(lesson, 3);
  expect(renderDiagram(calls.at(-1)).getByTestId('diagram-d3')).toBeInTheDocument();
});

test('step without its own diagram receives the earlier one', async () => {
  const calls = await renderAt(lesson, 2);
  expect(renderDiagram(calls.at(-1)).getByTestId('diagram-d1')).toBeInTheDocument();
});

test('steps before any diagram set null', async () => {
  const calls = await renderAt('## A\n\nno diagram\n\n## B\n<Diagram id="b" />\n', 1);
  expect(calls.at(-1)).toBeNull();
});

test('## inside a code block is not a step', async () => {
  const src = '## Real\n\n```md\n## fake\n```\n\nafter code\n\n## Next\n\nnext body\n';
  await renderAt(src, 1);
  expect(screen.getByText('after code')).toBeInTheDocument();
  expect(screen.queryByText('next body')).not.toBeInTheDocument();
  expect(screen.getByText('## fake')).toBeInTheDocument();
});

test('two Diagrams in one step fails compile', async () => {
  await expect(compile('## A\n<Diagram id="x" />\n<Diagram id="y" />\n')).rejects.toThrow(
    /more than one/,
  );
});

test('a Scene is lifted into the stage and carried forward', async () => {
  const calls = await renderAt('## A\n<Scene id="a" />\n\n## B\n\nbody\n', 2);
  expect(renderDiagram(calls.at(-1)).getByTestId('scene-a')).toBeInTheDocument();
});

test('two Scenes in one step fails compile', async () => {
  await expect(compile('## A\n<Scene id="x" />\n<Scene id="y" />\n')).rejects.toThrow(
    /more than one <Diagram>\/<Scene>/,
  );
});

test('StepMeta renders nothing in the step body', async () => {
  await renderAt('## One\n<StepMeta short="x" kind="idea" />\n\nBody text\n', 1);
  expect(screen.getByText('Body text')).toBeInTheDocument();
  expect(document.querySelector('.step-body')?.textContent).toBe('Body text');
});

describe('a Demo marked stage', () => {
  function Demo({ caption }: { caption?: string; stage?: boolean }) {
    return <div data-testid={`demo-${caption}`} />;
  }
  async function renderDemoAt(src: string, current: number) {
    const Content = await compile(src);
    const calls: (ReactNode | null)[] = [];
    render(
      <ReaderContext.Provider value={{ current, setDiagram: (el) => calls.push(el) }}>
        <Content components={{ ...stepComponents, Diagram, Scene, Demo }} />
      </ReaderContext.Provider>,
    );
    return calls;
  }

  const src = `Intro

## One
<Scene id="s1" />

One body

## Two
<Demo stage caption="live" />

Two body

## Three
Three body
`;

  test('goes to the stage instead of the step text', async () => {
    const calls = await renderDemoAt(src, 2);
    expect(screen.queryByTestId('demo-live')).not.toBeInTheDocument();
    expect(renderDiagram(calls.at(-1)).getByTestId('demo-live')).toBeInTheDocument();
  });

  test('is not carried into a later step with no diagram of its own (the last scene is)', async () => {
    const calls = await renderDemoAt(src, 3);
    const stage = renderDiagram(calls.at(-1));
    expect(stage.queryByTestId('demo-live')).toBeNull();
    expect(stage.getByTestId('scene-s1')).toBeInTheDocument();
  });

  test('a Demo without stage stays in the step text', async () => {
    const calls = await renderDemoAt(src.replace('<Demo stage caption="live" />', '<Demo caption="live" />'), 2);
    expect(screen.getByTestId('demo-live')).toBeInTheDocument();
    // Step two then has no diagram of its own and shows the previous scene.
    expect(renderDiagram(calls.at(-1)).getByTestId('scene-s1')).toBeInTheDocument();
  });

  test('a step may not have both a Scene and a stage Demo', async () => {
    await expect(compile('## A\n<Scene id="x" />\n\n<Demo stage caption="y" />\n')).rejects.toThrow(
      /more than one/,
    );
  });
});
