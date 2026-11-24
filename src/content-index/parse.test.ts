import { diagramsPerStep, parseFrontmatter, stepTitles } from './parse';

test('stepTitles returns ## headings in order', () => {
  expect(stepTitles('intro\n## A\ntext\n## B')).toEqual(['A', 'B']);
});

test('stepTitles ignores ## inside fenced code blocks', () => {
  const body = 'intro\n## A\n```md\n## not a step\n```\n~~~\n## nor this\n~~~\n## B\n';
  expect(stepTitles(body)).toEqual(['A', 'B']);
});

test('stepTitles ignores ### and deeper headings', () => {
  expect(stepTitles('## A\n### sub\n## B')).toEqual(['A', 'B']);
});

test('diagramsPerStep counts <Diagram per step', () => {
  const body = 'intro <Diagram />\n## A\n<Diagram>\n</Diagram>\n## B\nnone\n## C\n<Diagram />\n<Diagram />';
  expect(diagramsPerStep(body)).toEqual([1, 0, 2]);
});

test('diagramsPerStep ignores <Diagram inside code fences', () => {
  expect(diagramsPerStep('## A\n```\n<Diagram />\n```\n')).toEqual([0]);
});

test('parseFrontmatter returns data and body without the fence', () => {
  const { data, body } = parseFrontmatter('---\ntitle: X\norder: 2\n---\nhello\n');
  expect(data.title).toBe('X');
  expect(data.order).toBe(2);
  expect(body).toBe('hello\n');
});

test('parseFrontmatter with no frontmatter returns empty data', () => {
  expect(parseFrontmatter('hello')).toEqual({ data: {}, body: 'hello' });
});

test('parseFrontmatter throws on invalid YAML', () => {
  expect(() => parseFrontmatter('---\ntitle: [oops\n---\n')).toThrow();
});
