import { parse as parseYaml } from 'yaml';
import { parseFrontmatter, stepData } from './parse';
import { STEP_KINDS } from './steps';
import type {
  ContentIndex,
  LessonMeta,
  LearnItem,
  Level,
  RawLessonFile,
  RawTrackFile,
  Status,
  StepInfo,
  StepKind,
  TrackInfo,
} from './types';

const STATUSES: Status[] = ['stub', 'draft', 'ready'];
const LEVELS: Level[] = ['beginner', 'intermediate', 'advanced'];
const LESSON_PATH = /^\/content\/([^/]+)\/(?:([^/]+)\/)?([^/]+)\.mdx$/;

const isObj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === 'object' && !Array.isArray(v);

function parseTrack(raw: RawTrackFile, errors: string[]): TrackInfo | null {
  const where = `content/${raw.track}/_track.yaml`;
  let data: unknown;
  try {
    data = parseYaml(raw.yamlText);
  } catch (e) {
    errors.push(`${where}: invalid YAML (${(e as Error).message.split('\n')[0]})`);
    return null;
  }
  if (!isObj(data)) {
    errors.push(`${where}: expected a YAML mapping`);
    return null;
  }
  if (typeof data.title !== 'string') errors.push(`${where}: missing "title"`);
  if (!Array.isArray(data.modules)) {
    errors.push(`${where}: missing "modules" list`);
    return null;
  }
  const modules = [];
  for (const m of data.modules) {
    if (!isObj(m) || typeof m.id !== 'string' || typeof m.title !== 'string') {
      errors.push(`${where}: each module needs "id" and "title"`);
      continue;
    }
    if (m.groups !== undefined && !(Array.isArray(m.groups) && m.groups.every((g) => typeof g === 'string'))) {
      errors.push(`${where}: module "${m.id}": "groups" must be a list of titles`);
      continue;
    }
    modules.push({
      id: m.id,
      title: m.title,
      ...(Array.isArray(m.groups) && { groups: m.groups as string[] }),
      lessons: [] as LessonMeta[],
    });
  }
  return {
    id: raw.track,
    title: typeof data.title === 'string' ? data.title : raw.track,
    description: typeof data.description === 'string' ? data.description : '',
    color: typeof data.color === 'string' ? data.color : raw.track,
    order: typeof data.order === 'number' ? data.order : Number.MAX_SAFE_INTEGER,
    modules,
  };
}

function parseLearn(raw: unknown, stepCount: number, path: string, errors: string[]): LearnItem[] {
  if (raw === undefined) return [];
  if (!Array.isArray(raw)) {
    errors.push(`${path}: "learn" must be a list of { text, step }`);
    return [];
  }
  const items: LearnItem[] = [];
  raw.forEach((item, i) => {
    if (!isObj(item) || typeof item.text !== 'string' || typeof item.step !== 'number') {
      errors.push(`${path}: learn[${i}]: needs "text" and numeric "step"`);
    } else if (!Number.isInteger(item.step) || item.step < 1 || item.step > stepCount) {
      errors.push(`${path}: learn[${i}]: step ${item.step} does not exist (lesson has ${stepCount} steps)`);
    } else items.push({ text: item.text, step: item.step });
  });
  return items;
}

export function buildContentIndex(
  rawTracks: RawTrackFile[],
  rawLessons: RawLessonFile[],
): { index: ContentIndex; errors: string[] } {
  const errors: string[] = [];
  const tracks = new Map<string, TrackInfo>();
  for (const raw of rawTracks) {
    const t = parseTrack(raw, errors);
    if (t) tracks.set(t.id, t);
  }
  const trackIdsWithYaml = new Set(rawTracks.map((t) => t.track));
  const seenSlugs = new Map<string, string>(); // "track/slug" -> path
  const reportedMissingTrack = new Set<string>();

  for (const file of [...rawLessons].sort((a, b) => a.path.localeCompare(b.path))) {
    const m = LESSON_PATH.exec(file.path);
    if (!m) {
      errors.push(`${file.path}: not a valid lesson path (content/<track>/<module>/<slug>.mdx)`);
      continue;
    }
    const [, trackId, moduleId, slug] = m;
    if (!trackIdsWithYaml.has(trackId)) {
      if (!reportedMissingTrack.has(trackId)) {
        errors.push(`content/${trackId}: track folder has no _track.yaml`);
        reportedMissingTrack.add(trackId);
      }
      continue;
    }
    if (!moduleId) {
      errors.push(`${file.path}: lessons must live inside a module folder`);
      continue;
    }
    const track = tracks.get(trackId);
    if (!track) continue; // its _track.yaml already reported an error
    const mod = track.modules.find((x) => x.id === moduleId);
    if (!mod) {
      errors.push(`${file.path}: module "${moduleId}" is not listed in content/${trackId}/_track.yaml`);
      continue;
    }

    let data: Record<string, unknown>;
    let body: string;
    try {
      ({ data, body } = parseFrontmatter(file.text));
    } catch (e) {
      errors.push(`${file.path}: invalid frontmatter YAML (${(e as Error).message.split('\n')[0]})`);
      continue;
    }

    const before = errors.length;
    if (typeof data.title !== 'string' || !data.title.trim())
      errors.push(`${file.path}: missing "title"`);
    if (typeof data.order !== 'number') errors.push(`${file.path}: missing numeric "order"`);
    const status = data.status ?? 'draft';
    if (!STATUSES.includes(status as Status))
      errors.push(`${file.path}: invalid status "${String(status)}" (use ${STATUSES.join(' | ')})`);
    if (data.level !== undefined && !LEVELS.includes(data.level as Level))
      errors.push(`${file.path}: invalid level "${String(data.level)}" (use ${LEVELS.join(' | ')})`);
    if (data.minutes !== undefined && typeof data.minutes !== 'number')
      errors.push(`${file.path}: "minutes" must be a number`);

    let stepInfo: StepInfo[] = [];
    try {
      const steps = stepData(body);
      stepInfo = steps.map(({ title, short, kind }) => ({ title, short, ...(kind && { kind: kind as StepKind }) }));
      steps.forEach((s) => {
        if (s.diagrams > 1) errors.push(`${file.path}: step "${s.title}" has more than one <Diagram>/<Scene>`);
        if (s.kind !== undefined && !STEP_KINDS.includes(s.kind as StepKind))
          errors.push(`${file.path}: step "${s.title}": invalid StepMeta kind "${s.kind}" (use ${STEP_KINDS.join(' | ')})`);
      });
    } catch (e) {
      errors.push(`${file.path}: invalid MDX (${(e as Error).message.split('\n')[0]})`);
    }

    const learn = parseLearn(data.learn, stepInfo.length, file.path, errors);

    const group = data.group;
    if (mod.groups) {
      if (group === undefined) errors.push(`${file.path}: module "${moduleId}" has groups, so the lesson needs a "group"`);
      else if (typeof group !== 'string' || !mod.groups.includes(group))
        errors.push(`${file.path}: group "${String(group)}" is not listed in module "${moduleId}" (use ${mod.groups.join(' | ')})`);
    } else if (group !== undefined) {
      errors.push(`${file.path}: "group" is set but module "${moduleId}" has no groups`);
    }

    const key = `${trackId}/${slug}`;
    const prev = seenSlugs.get(key);
    if (prev) errors.push(`${file.path}: duplicate slug "${slug}" in track "${trackId}" (also ${prev})`);
    else seenSlugs.set(key, file.path);

    if (errors.length > before) continue;
    mod.lessons.push({
      track: trackId,
      module: moduleId,
      slug,
      title: data.title as string,
      order: data.order as number,
      summary: typeof data.summary === 'string' ? data.summary : '',
      ...(data.minutes !== undefined && { minutes: data.minutes as number }),
      ...(data.level !== undefined && { level: data.level as Level }),
      status: status as Status,
      path: file.path,
      steps: stepInfo.map((s) => s.title),
      stepInfo,
      learn,
      ...(typeof group === 'string' && { group }),
    });
  }

  for (const t of tracks.values())
    for (const mod of t.modules) {
      const rank = (l: LessonMeta) => (mod.groups && l.group ? mod.groups.indexOf(l.group) : 0);
      mod.lessons.sort((a, b) => rank(a) - rank(b) || a.order - b.order);
    }
  const ordered = [...tracks.values()].sort((a, b) => a.order - b.order || a.id.localeCompare(b.id));
  return { index: { tracks: ordered }, errors };
}
