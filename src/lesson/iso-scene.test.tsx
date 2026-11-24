import { render } from '@testing-library/react';
import type { ReactNode } from 'react';
import { mdxComponents } from '../mdx/components';
import { ReaderContext } from './StepContext';
import Content from './__fixtures__/iso-scene.mdx';

test('iso scene lesson renders through the reader', () => {
  let diagram: ReactNode = null;
  render(
    <ReaderContext.Provider value={{ current: 2, setDiagram: (d) => (diagram = d) }}>
      <Content components={mdxComponents} />
    </ReaderContext.Provider>,
  );
  const { container } = render(<>{diagram}</>);
  expect(container.querySelector('[data-scene]')).not.toBeNull();
  expect(container.querySelector('[data-id="a"]')).not.toBeNull();
  expect(container.querySelector('[data-id="b"]')).not.toBeNull();
  expect(container.querySelector('[data-stat="n"]')?.textContent).toContain('2');
  expect(container.querySelector('[data-id="a->b"]')).not.toBeNull();
});
