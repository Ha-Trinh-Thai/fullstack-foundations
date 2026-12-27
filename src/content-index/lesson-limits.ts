/**
 * Size limits on code in a lesson, checked by content-lint.test.ts.
 * Every track: at most 2 fenced code blocks per step (the intro counts as one segment), each at most 25 lines
 * of at most 80 characters (a longer line scrolls sideways on a phone; literal output blocks are exempt).
 */
export const MAX_FENCES_PER_STEP = 2;
export const MAX_FENCE_LINES = 25;
export const MAX_FENCE_LINE_CHARS = 80;
/** Blocks that show literal output (an HTTP exchange, a log): their lines cannot be rewrapped, so length is not checked. */
const OUTPUT_LANGS = new Set(['http', 'text', 'console']);
export const MAX_DEMOS = 2;
export const MAX_DEMO_SOURCE_LINES = 20;
export const MAX_DEMO_KNOBS = 3;
/** Lessons whose every step shows an animated <Flow>: the Frameworks, System Design, Testing, TypeScript, Python, Rust, Go, Claude and DevOps tracks and both Design Patterns modules. */
export const needsFlowOnEveryStep = (name: string) => /^(frameworks|system-design|testing|typescript|python|rust|go|claude|devops)[\\/]|[\\/]design-patterns[\\/]/.test(name);

const FENCE = /^[ \t]*```[^\n]*\n[\s\S]*?^[ \t]*```[ \t]*$/gm;

/**
 * The MDX body with frontmatter, `{/* *\/}` comments and `export`/`import` blocks removed.
 * Fenced code blocks are kept as they are: they are masked while exports and imports are stripped,
 * so an `export` line inside a code sample is neither removed nor allowed to swallow later fences.
 */
export function lessonBody(text: string): string {
  const fences: string[] = [];
  return text
    .split(/^---$/m)
    .slice(2)
    .join('---')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(FENCE, (f) => `\uE000${fences.push(f) - 1}\uE000`)
    .replace(/^export [^\n]*[;\]})]\s*$/gm, '')
    .replace(/^export [\s\S]*?^[)\]}]+;?\s*$/gm, '')
    .replace(/^(import|export) [\s\S]*?(?=\n\s*\n|$)/gm, '')
    .replace(/\uE000(\d+)\uE000/g, (_, i: string) => fences[Number(i)]);
}

/**
 * Finds each `<Demo … />` element. Template strings and quoted strings are skipped while looking
 * for the closing `/>`, so `<br/>` inside an `html` prop does not end the element early.
 */
export function demoElements(body: string): { start: number; end: number; source: string }[] {
  const found: { start: number; end: number; source: string }[] = [];
  const re = /<Demo\b/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    let i = m.index + m[0].length;
    let quote: string | null = null;
    for (; i < body.length; i++) {
      const c = body[i];
      if (quote) {
        if (c === '\\') i++;
        else if (c === quote) quote = null;
      } else if (c === '`' || c === '"' || c === "'") quote = c;
      else if (c === '/' && body[i + 1] === '>') break;
    }
    const end = Math.min(i + 2, body.length);
    found.push({ start: m.index, end, source: body.slice(m.index, end) });
    re.lastIndex = end;
  }
  return found;
}

/** Problems with the lesson's code blocks and demos; `name` is the path under content/. */
export function lessonLimitProblems(name: string, text: string): string[] {
  const body = lessonBody(text);
  const demos = demoElements(body);
  const problems: string[] = [];

  // Stage demos replace a step's diagram (one per step, enforced by the build), so only the
  // demos in the step text count toward the per-lesson limit.
  const inText = demos.filter((d) => !/^<Demo\b[^>]*?\sstage(?=[\s/>=])/.test(d.source)).length;
  if (inText > MAX_DEMOS) problems.push(`${name}: ${inText} <Demo> elements (max ${MAX_DEMOS})`);
  for (const d of demos) {
    const knobs = (/\bknobs=\{\s*\[([\s\S]*)\]\s*\}/.exec(d.source)?.[1].match(/\bselector\s*:/g) ?? []).length;
    if (knobs > MAX_DEMO_KNOBS) problems.push(`${name}: a <Demo> has ${knobs} knobs (max ${MAX_DEMO_KNOBS})`);
    for (const p of d.source.matchAll(/\b(html|css|js)=\{\s*`((?:\\.|[^`\\])*)`\s*\}/g)) {
      const lines = p[2].replace(/^\n|\n\s*$/g, '').split('\n').length;
      if (lines > MAX_DEMO_SOURCE_LINES) problems.push(`${name}: <Demo> ${p[1]} is ${lines} lines (max ${MAX_DEMO_SOURCE_LINES})`);
    }
  }

  if (needsFlowOnEveryStep(name)) {
    const noFences = body.replace(FENCE, '');
    noFences
      .split(/^## /m)
      .slice(1)
      .forEach((step, i) => {
        if (!/<Flow\b/.test(step)) problems.push(`${name}: step ${i + 1} "${step.split('\n')[0].trim()}" has no <Flow>`);
      });
  }

  let rest = body;
  for (const d of [...demos].reverse()) rest = rest.slice(0, d.start) + rest.slice(d.end);
  const blocks: string[] = [];
  const masked = rest.replace(FENCE, (f) => `\uE000${blocks.push(f) - 1}\uE000`);
  masked.split(/^## /m).forEach((segment, i) => {
    const n = (segment.match(/\uE000\d+\uE000/g) ?? []).length;
    if (n > MAX_FENCES_PER_STEP) {
      const where = i === 0 ? 'intro' : `step ${i} "${segment.split('\n')[0].trim()}"`;
      problems.push(`${name}: ${where} has ${n} code blocks (max ${MAX_FENCES_PER_STEP})`);
    }
  });
  for (const f of blocks) {
    const code = f.replace(/^[^\n]*\n/, '').replace(/\n?[ \t]*```[ \t]*$/, '').split('\n');
    if (code.length > MAX_FENCE_LINES) problems.push(`${name}: a code block is ${code.length} lines (max ${MAX_FENCE_LINES})`);
    const lang = /^[ \t]*```(\w*)/.exec(f)?.[1] ?? '';
    for (const line of OUTPUT_LANGS.has(lang) ? [] : code) {
      const chars = [...line].length;
      if (chars > MAX_FENCE_LINE_CHARS)
        problems.push(`${name}: a code line is ${chars} characters (max ${MAX_FENCE_LINE_CHARS}): "${line.trim().slice(0, 40)}…"`);
    }
  }
  return problems;
}
