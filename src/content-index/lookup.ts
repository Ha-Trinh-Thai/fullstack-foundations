import type { MDXContent } from 'mdx/types';
import type { ContentIndex, LessonMeta, ModuleInfo, TrackInfo } from './types';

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

/** The one lesson with this slug in any track (for links to a lesson that moved track); undefined if none or several. */
export function findLessonBySlug(index: ContentIndex, slug: string): LessonMeta | undefined {
  const found = index.tracks.flatMap(allLessons).filter((l) => l.slug === slug);
  return found.length === 1 ? found[0] : undefined;
}

export const progressKey = (lesson: Pick<LessonMeta, 'track' | 'slug'>) => `${lesson.track}/${lesson.slug}`;

export const lessonLoaders = import.meta.glob<{ default: MDXContent }>('/content/**/*.mdx');

/** Consecutive runs of a module's lessons by group; one untitled run when the module has no groups. */
export function lessonGroups(mod: ModuleInfo): { title?: string; lessons: LessonMeta[] }[] {
  if (!mod.groups) return [{ lessons: mod.lessons }];
  const runs: { title?: string; lessons: LessonMeta[] }[] = [];
  for (const l of mod.lessons) {
    const last = runs[runs.length - 1];
    if (last && last.title === l.group) last.lessons.push(l);
    else runs.push({ title: l.group, lessons: [l] });
  }
  return runs;
}
