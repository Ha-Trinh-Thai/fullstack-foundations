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
