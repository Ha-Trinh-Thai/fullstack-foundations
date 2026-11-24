import type { MDXContent } from 'mdx/types';
import type { ContentIndex, LessonMeta, TrackInfo } from './types';

export const findTrack = (index: ContentIndex, trackId: string): TrackInfo | undefined =>
  index.tracks.find((t) => t.id === trackId);

export const allLessons = (track: TrackInfo): LessonMeta[] => track.modules.flatMap((m) => m.lessons);

export function findLesson(index: ContentIndex, trackId: string, slug: string): LessonMeta | undefined {
  const track = findTrack(index, trackId);
  return track ? allLessons(track).find((l) => l.slug === slug) : undefined;
}

/** The next lesson in the same track that is not a stub, or null at the end. */
export function nextReadableLesson(index: ContentIndex, lesson: LessonMeta): LessonMeta | null {
  const track = findTrack(index, lesson.track);
  if (!track) return null;
  const list = allLessons(track);
  const i = list.findIndex((l) => l.slug === lesson.slug);
  return list.slice(i + 1).find((l) => l.status !== 'stub') ?? null;
}

export const progressKey = (lesson: Pick<LessonMeta, 'track' | 'slug'>) => `${lesson.track}/${lesson.slug}`;

export const lessonLoaders = import.meta.glob<{ default: MDXContent }>('/content/**/*.mdx');
