import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { mdxComponents } from '../mdx/components';
import { ReaderContext } from './StepContext';
import Content from './__fixtures__/helper-scene.mdx';

test('the helper-scene pattern from docs/authoring.md renders and connects', () => {
  let diagram: ReactNode = null;
  render(
    <ReaderContext.Provider value={{ current: 1, setDiagram: (d) => (diagram = d) }}>
      <Content components={mdxComponents} />
    </ReaderContext.Provider>,
  );
  const { container } = render(<>{diagram}</>);
  expect(container.querySelector('[data-id="s2"]')).not.toBeNull();
  expect(container.querySelector('[data-id="lb->s1"] path')).not.toBeNull();
});
