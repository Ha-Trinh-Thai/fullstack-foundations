import { searchLessons } from './lessonSearch';
import { L } from '../test/fixtureIndex';
import type { ContentIndex } from '../content-index/types';

test('search returns every match, not just the first few', () => {
  const lessons = Array.from({ length: 30 }, (_, i) => L('frontend', 'react', `react-lesson-${i + 1}`, i + 1));
  const index: ContentIndex = {
    tracks: [
      { id: 'frontend', title: 'Frontend', description: '', color: 'frontend', order: 1, modules: [{ id: 'react', title: 'React', lessons }] },
    ],
  };
  const hits = searchLessons(index, 'react');
  expect(hits).toHaveLength(30);
  expect(hits[0].label).toBe('React - React lesson 1');
});

test('search matches the group title of a lesson', () => {
  const lessons = [
    { ...L('ai', 'claude', 'first-request', 1), group: 'Messages API' },
    { ...L('ai', 'claude', 'hooks', 2), group: 'Claude Code' },
  ];
  const index: ContentIndex = {
    tracks: [
      { id: 'ai', title: 'AI', description: '', color: 'ai', order: 12, modules: [{ id: 'claude', title: 'Claude', groups: ['Messages API', 'Claude Code'], lessons }] },
    ],
  };
  expect(searchLessons(index, 'messages api').map((h) => h.to)).toEqual(['/ai/first-request']);
});
