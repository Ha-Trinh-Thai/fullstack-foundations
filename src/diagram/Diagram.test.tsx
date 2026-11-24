import { render, screen } from '@testing-library/react';
import { Arrow, Box, Cells, Diagram, Edge, Group, Label, Node } from './index';

const byId = (c: HTMLElement, id: string) => c.querySelector(`[data-id="${id}"]`) as SVGGElement;

test('Diagram renders an svg with an accessible label', () => {
  render(<Diagram label="two servers" />);
  expect(screen.getByRole('img', { name: 'two servers' })).toBeInTheDocument();
});

test('Box renders label and data-id', () => {
  const { container } = render(
    <Diagram>
      <Box id="web" x={1} y={1} label="Web server" />
    </Diagram>,
  );
  expect(byId(container, 'web')).toBeInTheDocument();
  expect(screen.getByText('Web server')).toBeInTheDocument();
});

test('Box positions on the 40px grid via transform', () => {
  const { container } = render(
    <Diagram>
      <Box id="a" x={2} y={3} />
    </Diagram>,
  );
  expect(byId(container, 'a').style.transform).toBe('translate(80px, 120px)');
});

test('Box status is exposed as data-status', () => {
  const { container } = render(
    <Diagram>
      <Box id="a" x={0} y={0} status="down" />
    </Diagram>,
  );
  expect(byId(container, 'a').dataset.status).toBe('down');
});

test('Arrow resolves endpoints between two Boxes', () => {
  const { container } = render(
    <Diagram>
      <Box id="a" x={1} y={1} />
      <Box id="b" x={10} y={1} />
      <Arrow id="ab" from="a" to="b" />
    </Diagram>,
  );
  const d = byId(container, 'ab').querySelector('path')!.getAttribute('d')!;
  const [x1, y1, x2, y2] = d.match(/-?\d+(\.\d+)?/g)!.map(Number);
  expect([x1, y1]).toEqual([160, 80]); // right edge of a (x 40..160, centre y 80)
  expect([x2, y2]).toEqual([400, 80]); // left edge of b (x 400..520)
});

test('Arrow resolves boxes nested in a Group', () => {
  const { container } = render(
    <Diagram>
      <Group id="g" x={0} y={0} w={8} h={5} title="zone">
        <Box id="a" x={1} y={1} />
      </Group>
      <Box id="b" x={10} y={1} />
      <Arrow id="ab" from="a" to="b" />
    </Diagram>,
  );
  expect(byId(container, 'ab').querySelector('path')).not.toBeNull();
  expect(screen.getByText('zone')).toBeInTheDocument();
});

test('Arrow with unknown id renders nothing', () => {
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const { container } = render(
    <Diagram>
      <Box id="a" x={1} y={1} />
      <Arrow id="ax" from="a" to="missing" />
    </Diagram>,
  );
  expect(byId(container, 'ax')).toBeNull();
  expect(warn).toHaveBeenCalled();
  warn.mockRestore();
});

test('same id keeps the same DOM node across rerender', () => {
  const { container, rerender } = render(
    <Diagram>
      <Box id="a" x={1} y={1} />
    </Diagram>,
  );
  const before = byId(container, 'a');
  rerender(
    <Diagram>
      <Box id="new" x={0} y={5} />
      <Box id="a" x={6} y={1} />
    </Diagram>,
  );
  const after = byId(container, 'a');
  expect(after).toBe(before);
  expect(after.style.transform).toBe('translate(240px, 40px)');
});

test('Cells highlights indexes and shows pointers', () => {
  const { container } = render(
    <Diagram>
      <Cells id="arr" x={1} y={1} values={[3, 1, 4]} highlight={[1]} pointers={{ i: 2 }} />
    </Diagram>,
  );
  const cells = container.querySelectorAll('[data-cell]');
  expect(cells).toHaveLength(3);
  expect((cells[1] as SVGElement).dataset.highlight).toBe('true');
  expect((cells[0] as SVGElement).dataset.highlight).toBe('false');
  expect(screen.getByText('4')).toBeInTheDocument();
  expect(byId(container, 'arr:ptr:i').style.transform).toBe('translate(80px, 0px)');
});

test('Node and Edge render, Edge resolves both ends', () => {
  const { container } = render(
    <Diagram>
      <Node id="n1" x={1} y={1} label="A" status="active" />
      <Node id="n2" x={4} y={1} label="B" />
      <Edge from="n1" to="n2" label="5" />
    </Diagram>,
  );
  expect(byId(container, 'n1').dataset.status).toBe('active');
  expect(byId(container, 'n1->n2').querySelector('line')).not.toBeNull();
  expect(screen.getByText('5')).toBeInTheDocument();
});

test('Label renders text at its position', () => {
  const { container } = render(
    <Diagram>
      <Label id="l" x={1} y={2}>hello</Label>
    </Diagram>,
  );
  expect(screen.getByText('hello')).toBeInTheDocument();
  expect(byId(container, 'l').style.transform).toBe('translate(40px, 80px)');
});

test('Diagram defaults to a 24 × 13.5 unit canvas', () => {
  render(<Diagram label="d" />);
  expect(screen.getByRole('img', { name: 'd' })).toHaveAttribute('viewBox', '0 0 960 540');
});

test('Diagram w/h size the canvas in grid units', () => {
  render(<Diagram label="d" w={12} h={4} />);
  expect(screen.getByRole('img', { name: 'd' })).toHaveAttribute('viewBox', '0 0 480 160');
});

// Scenes reused through a helper that returns a fragment: `{servers(1)}` in MDX.
const servers = (x: number) => (
  <>
    <Box id="s1" x={x} y={1} />
    <Box id="s2" x={x} y={5} />
  </>
);

test('Arrow resolves a Box returned inside a fragment', () => {
  const { container } = render(
    <Diagram>
      <Box id="lb" x={0} y={3} />
      {servers(8)}
      <Arrow id="lb-s2" from="lb" to="s2" />
    </Diagram>,
  );
  expect(byId(container, 'lb-s2')).not.toBeNull();
});

test('a Box inside a fragment keeps its DOM node across rerender', () => {
  const { container, rerender } = render(<Diagram>{servers(8)}</Diagram>);
  const before = byId(container, 's2');
  rerender(
    <Diagram>
      <Box id="extra" x={0} y={0} />
      {servers(12)}
    </Diagram>,
  );
  expect(byId(container, 's2')).toBe(before);
});

test('two unnamed arrows between the same pair render without key clashes', () => {
  const err = vi.spyOn(console, 'error').mockImplementation(() => {});
  const { container } = render(
    <Diagram>
      <Box id="a" x={1} y={1} />
      <Box id="b" x={10} y={1} />
      <Arrow from="a" to="b" />
      <Arrow from="a" to="b" label="retry" />
    </Diagram>,
  );
  expect(container.querySelectorAll('path[marker-end]')).toHaveLength(2);
  expect(err).not.toHaveBeenCalled();
  err.mockRestore();
});
