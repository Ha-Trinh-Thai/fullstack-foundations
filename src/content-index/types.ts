export type Status = 'stub' | 'draft' | 'ready';
export type Level = 'beginner' | 'intermediate' | 'advanced';

export type StepKind = 'problem' | 'idea' | 'technique' | 'solution' | 'case' | 'recap';

export interface StepInfo {
  title: string;
  /** Short stepper label; defaults to the title. */
  short: string;
  kind?: StepKind;
}

export interface LearnItem {
  text: string;
  /** 1-based step number this item is taught in. */
  step: number;
}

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
  /** Per-step title, short label and kind (same order as `steps`). */
  stepInfo: StepInfo[];
  /** "You'll learn" checklist from frontmatter; empty when missing. */
  learn: LearnItem[];
  /** Group title inside its module; set only when the module declares `groups`. */
  group?: string;
}

export interface ModuleInfo {
  id: string;
  title: string;
  /** Ordered group titles; lessons are sorted by group, then order. Absent for ungrouped modules. */
  groups?: string[];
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
