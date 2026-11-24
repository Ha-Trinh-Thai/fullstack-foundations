export type Status = 'stub' | 'draft' | 'ready';
export type Level = 'beginner' | 'intermediate' | 'advanced';

export interface LessonMeta {
  track: string;
  module: string;
  slug: string;
  title: string;
  order: number;
  summary: string;
  minutes?: number;
  level?: Level;
  status: Status;
  /** '/content/<track>/<module>/<slug>.mdx' — matches import.meta.glob keys */
  path: string;
  /** Step titles in order (intro excluded). */
  steps: string[];
}

export interface ModuleInfo {
  id: string;
  title: string;
  lessons: LessonMeta[];
}

export interface TrackInfo {
  id: string;
  title: string;
  description: string;
  color: string;
  order: number;
  modules: ModuleInfo[];
}

export interface ContentIndex {
  tracks: TrackInfo[];
}

export interface RawTrackFile {
  track: string;
  yamlText: string;
}

export interface RawLessonFile {
  path: string;
  text: string;
}
