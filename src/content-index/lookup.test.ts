import { allLessons, findLesson, findTrack, nextReadableLesson } from './lookup';
import type { ContentIndex, LessonMeta, Status } from './types';

const L = (module: string, slug: string, order: number, status: Status = 'ready'): LessonMeta => ({
  track: 't', module, slug, title: slug, order, summary: '', status,
  path: `/content/t/${module}/${slug}.mdx`, steps: [], stepInfo: [], learn: [],
});

const index: ContentIndex = {
  tracks: [
    {
      id: 't', title: 'T', description: '', color: 't', order: 1,
      modules: [
        { id: 'm1', title: 'M1', lessons: [L('m1', 'a', 1), L('m1', 'b', 2, 'stub')] },
        { id: 'm2', title: 'M2', lessons: [] },
        { id: 'm3', title: 'M3', lessons: [L('m3', 'c', 1, 'draft'), L('m3', 'd', 2, 'stub')] },
      ],
    },
  ],
};

test('findTrack and findLesson', () => {
  expect(findTrack(index, 't')?.title).toBe('T');
  expect(findTrack(index, 'x')).toBeUndefined();
  expect(findLesson(index, 't', 'c')?.module).toBe('m3');
  expect(findLesson(index, 't', 'zzz')).toBeUndefined();
  expect(findLesson(index, 'x', 'a')).toBeUndefined();
});

test('allLessons follows module then lesson order', () => {
  expect(allLessons(index.tracks[0]).map((l) => l.slug)).toEqual(['a', 'b', 'c', 'd']);
});

test('nextReadableLesson skips stubs and empty modules', () => {
  expect(nextReadableLesson(index, findLesson(index, 't', 'a')!)?.slug).toBe('c');
});

test('nextReadableLesson returns null at the end of the track', () => {
  expect(nextReadableLesson(index, findLesson(index, 't', 'c')!)).toBeNull();
});

test('lessonGroups returns runs per group, or one untitled run', async () => {
  const { lessonGroups } = await import('./lookup');
  const mk = (slug: string, group?: string) => ({ slug, ...(group && { group }) }) as unknown as LessonMeta;
  const grouped = { id: 'r', title: 'R', groups: ['Core', 'Hooks'], lessons: [mk('a', 'Core'), mk('b', 'Core'), mk('c', 'Hooks')] };
  expect(lessonGroups(grouped).map((g) => [g.title, g.lessons.map((l) => l.slug)])).toEqual([
    ['Core', ['a', 'b']],
    ['Hooks', ['c']],
  ]);
  const plain = { id: 'p', title: 'P', lessons: [mk('x'), mk('y')] };
  expect(lessonGroups(plain)).toEqual([{ lessons: plain.lessons }]);
});
