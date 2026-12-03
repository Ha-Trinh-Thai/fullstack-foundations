import { buildContentIndex } from './buildIndex';
import type { RawLessonFile, RawTrackFile } from './types';

const trackYaml = (modules: string[], order = 1) =>
  `title: Backend\ndescription: d\ncolor: backend\norder: ${order}\nmodules:\n` +
  modules.map((m) => `  - id: ${m}\n    title: ${m.toUpperCase()}\n`).join('');

const lesson = (path: string, fm: string, body = '') => ({
  path,
  text: `---\n${fm}\n---\n${body}`,
});
const ok = (title: string, order: number) => `title: ${title}\norder: ${order}\nsummary: s\nstatus: ready`;

const backend: RawTrackFile = { track: 'backend', yamlText: trackYaml(['http', 'apis']) };

function errorsFor(lessons: RawLessonFile[], tracks: RawTrackFile[] = [backend]) {
  return buildContentIndex(tracks, lessons).errors;
}

test('duplicate slug within a track', () => {
  const errs = errorsFor([
    lesson('/content/backend/http/a.mdx', ok('A', 1)),
    lesson('/content/backend/apis/a.mdx', ok('A2', 1)),
  ]);
  expect(errs.join('\n')).toMatch(/duplicate slug.*\/content\/backend\/apis\/a\.mdx/i);
});

test('module folder not listed in _track.yaml', () => {
  const errs = errorsFor([lesson('/content/backend/nope/a.mdx', ok('A', 1))]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/nope\/a\.mdx.*"nope" is not listed/);
});

test('lesson missing title', () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', 'order: 1\nstatus: ready')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx.*title/);
});

test('lesson missing order', () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', 'title: A\nstatus: ready')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx.*order/);
});

test("invalid status 'done'", () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', 'title: A\norder: 1\nstatus: done')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx.*status/);
});

test('more than one Diagram in a step', () => {
  const errs = errorsFor([
    lesson('/content/backend/http/a.mdx', ok('A', 1), '## One\n<Diagram />\n<Diagram />\n'),
  ]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx.*One.*more than one <Diagram>\/<Scene>/);
});

test('a Scene and a Diagram in one step is an error', () => {
  const errs = errorsFor([
    lesson('/content/backend/http/a.mdx', ok('A', 1), '## One\n<Scene />\n<Diagram />\n'),
  ]);
  expect(errs.join('\n')).toMatch(/One.*more than one <Diagram>\/<Scene>/);
});

test('lesson file outside a module folder', () => {
  const errs = errorsFor([lesson('/content/backend/a.mdx', ok('A', 1))]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/a\.mdx.*module folder/);
});

test('track folder without _track.yaml', () => {
  const errs = errorsFor([lesson('/content/frontend/css/a.mdx', ok('A', 1))]);
  expect(errs.join('\n')).toMatch(/frontend.*_track\.yaml/);
});

test('invalid YAML in lesson frontmatter', () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', 'title: [oops')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx/);
});

test('invalid YAML in track file', () => {
  const errs = errorsFor([], [{ track: 'backend', yamlText: 'title: [oops' }]);
  expect(errs.join('\n')).toMatch(/backend\/_track\.yaml/);
});

test('track yaml missing modules list', () => {
  const errs = errorsFor([], [{ track: 'backend', yamlText: 'title: B\norder: 1' }]);
  expect(errs.join('\n')).toMatch(/backend\/_track\.yaml.*modules/);
});

test('valid input builds an ordered index', () => {
  const { index, errors } = buildContentIndex(
    [
      backend,
      { track: 'frontend', yamlText: trackYaml(['css'], 0).replace('Backend', 'Frontend') },
    ],
    [
      lesson('/content/backend/http/b.mdx', ok('B', 2), 'intro\n## S1\n## S2\n'),
      lesson('/content/backend/http/a.mdx', ok('A', 1)),
      lesson('/content/backend/apis/c.mdx', `${ok('C', 1)}\nminutes: 5\nlevel: beginner`),
    ],
  );
  expect(errors).toEqual([]);
  expect(index.tracks.map((t) => t.id)).toEqual(['frontend', 'backend']);
  const be = index.tracks[1];
  expect(be.modules.map((m) => m.id)).toEqual(['http', 'apis']);
  expect(be.modules[0].title).toBe('HTTP');
  expect(be.modules[0].lessons.map((l) => l.slug)).toEqual(['a', 'b']);
  expect(be.modules[0].lessons[1]).toMatchObject({
    track: 'backend',
    module: 'http',
    title: 'B',
    status: 'ready',
    path: '/content/backend/http/b.mdx',
    steps: ['S1', 'S2'],
  });
  expect(be.modules[1].lessons[0]).toMatchObject({ minutes: 5, level: 'beginner' });
  expect(index.tracks[0].modules[0]).toEqual({ id: 'css', title: 'CSS', lessons: [] });
});

test('status defaults to draft when omitted; summary defaults to empty', () => {
  const { index, errors } = buildContentIndex(
    [backend],
    [lesson('/content/backend/http/a.mdx', 'title: A\norder: 1')],
  );
  expect(errors).toEqual([]);
  expect(index.tracks[0].modules[0].lessons[0]).toMatchObject({ status: 'draft', summary: '' });
});

test('invalid MDX syntax is reported with the file path, not thrown', () => {
  const errs = errorsFor([lesson('/content/backend/http/a.mdx', ok('A', 1), '## One\n\n<Box\n')]);
  expect(errs.join('\n')).toMatch(/\/content\/backend\/http\/a\.mdx: invalid MDX/);
});

const withBody = (fm: string, body: string) =>
  buildContentIndex([backend], [lesson('/content/backend/http/a.mdx', fm, body)]);

test('stepInfo and learn are read from the lesson', () => {
  const { index, errors } = withBody(
    `${ok('A', 1)}\nlearn:\n  - text: Find it\n    step: 1\n  - text: Use it\n    step: 2`,
    '## One\n<StepMeta short="1st" kind="idea" />\n## Two\n',
  );
  expect(errors).toEqual([]);
  const l = index.tracks[0].modules[0].lessons[0];
  expect(l.steps).toEqual(['One', 'Two']);
  expect(l.stepInfo).toEqual([
    { title: 'One', short: '1st', kind: 'idea' },
    { title: 'Two', short: 'Two' },
  ]);
  expect(l.learn).toEqual([{ text: 'Find it', step: 1 }, { text: 'Use it', step: 2 }]);
});

test('a lesson without StepMeta or learn gets title-only stepInfo and empty learn', () => {
  const l = withBody(ok('A', 1), '## One\n## Two\n').index.tracks[0].modules[0].lessons[0];
  expect(l.stepInfo).toEqual([{ title: 'One', short: 'One' }, { title: 'Two', short: 'Two' }]);
  expect(l.learn).toEqual([]);
});

test('invalid StepMeta kind', () => {
  const { errors } = withBody(ok('A', 1), '## One\n<StepMeta kind="bogus" />\n');
  expect(errors.join('\n')).toMatch(/step "One": invalid StepMeta kind "bogus" \(use problem \| idea/);
});

test('learn step out of range', () => {
  const { errors } = withBody(`${ok('A', 1)}\nlearn:\n  - text: x\n    step: 1\n  - text: y\n    step: 3`, '## One\n## Two\n');
  expect(errors.join('\n')).toMatch(/learn\[1\]: step 3 does not exist \(lesson has 2 steps\)/);
});

test('learn item needs text and numeric step', () => {
  const { errors } = withBody(`${ok('A', 1)}\nlearn:\n  - text: x\n  - step: 1\n  - hello`, '## One\n');
  const all = errors.join('\n');
  expect(all).toMatch(/learn\[0\]: needs "text" and numeric "step"/);
  expect(all).toMatch(/learn\[1\]: needs "text" and numeric "step"/);
  expect(all).toMatch(/learn\[2\]: needs "text" and numeric "step"/);
});

describe('lesson groups', () => {
  const grouped: RawTrackFile = {
    track: 'frontend',
    yamlText:
      'title: Frontend\norder: 1\nmodules:\n  - id: react\n    title: React\n    groups: ["Core", "Hooks"]\n  - id: css\n    title: CSS\n',
  };
  const g = (path: string, title: string, order: number, group?: string) =>
    lesson(path, `${ok(title, order)}${group ? `\ngroup: "${group}"` : ''}`);

  test('groups are parsed and lessons sort by group, then order', () => {
    const { index, errors } = buildContentIndex(
      [grouped],
      [
        g('/content/frontend/react/hooks.mdx', 'Hooks', 1, 'Hooks'),
        g('/content/frontend/react/model.mdx', 'Model', 2, 'Core'),
        g('/content/frontend/react/state.mdx', 'State', 3, 'Core'),
      ],
    );
    expect(errors).toEqual([]);
    const react = index.tracks[0].modules[0];
    expect(react.groups).toEqual(['Core', 'Hooks']);
    expect(react.lessons.map((l) => [l.slug, l.group])).toEqual([
      ['model', 'Core'],
      ['state', 'Core'],
      ['hooks', 'Hooks'],
    ]);
    expect(index.tracks[0].modules[1]).toEqual({ id: 'css', title: 'CSS', lessons: [] });
  });

  test('a group not listed on the module is an error', () => {
    const errs = buildContentIndex([grouped], [g('/content/frontend/react/a.mdx', 'A', 1, 'Basics')]).errors;
    expect(errs.join('\n')).toMatch(/\/content\/frontend\/react\/a\.mdx.*group "Basics"/);
  });

  test('a lesson without a group in a grouped module is an error', () => {
    const errs = buildContentIndex([grouped], [g('/content/frontend/react/a.mdx', 'A', 1)]).errors;
    expect(errs.join('\n')).toMatch(/\/content\/frontend\/react\/a\.mdx.*needs a "group"/);
  });

  test('a group on a lesson whose module has no groups is an error', () => {
    const errs = buildContentIndex([grouped], [g('/content/frontend/css/a.mdx', 'A', 1, 'Core')]).errors;
    expect(errs.join('\n')).toMatch(/\/content\/frontend\/css\/a\.mdx.*no groups/);
  });

  test('groups must be a list of strings', () => {
    const bad = { track: 'frontend', yamlText: grouped.yamlText.replace('["Core", "Hooks"]', 'Core') };
    const errs = buildContentIndex([bad], []).errors;
    expect(errs.join('\n')).toMatch(/frontend\/_track\.yaml.*"groups"/);
  });
});
