import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { mdxComponents } from '../mdx/components';
import { ReaderContext } from './StepContext';
import Content from '../../content/generic-cs/foundations/big-o.mdx';

/** The scene the reader shows at a step of the real Big-O lesson. */
function sceneAt(step: number) {
  let diagram: ReactNode = null;
  render(
    <ReaderContext.Provider value={{ current: step, setDiagram: (d) => (diagram = d) }}>
      <Content components={mdxComponents} />
    </ReaderContext.Provider>,
  );
  return render(<>{diagram}</>).container;
}

// RF5: on a 390px phone the svg is about 348px wide. Lesson text and tags are 11-12px in view box
// units, so the view box must stay under ~500 units for them to render at 7.5px or more.
test.each([1, 2, 3, 8])('the Big-O growth scene at step %i fits a phone', (step) => {
  const c = sceneAt(step);
  expect(c.querySelector('svg[role="img"]')!.getAttribute('aria-label')).toMatch(/platforms/);
  for (const kind of ['one', 'log', 'lin', 'sq']) {
    expect(c.querySelector(`[data-id="p-${kind}"]`)).not.toBeNull();
    expect(c.querySelector(`[data-id="c-${kind}"]`)).not.toBeNull();
  }
  const width = Number(c.querySelector('svg[role="img"]')!.getAttribute('viewBox')!.split(' ')[2]);
  expect(width).toBeLessThanOrEqual(500);
});
