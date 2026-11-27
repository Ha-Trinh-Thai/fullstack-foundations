/**
 * Per-track size limits on code in a lesson, checked by content-lint.test.ts.
 * Frontend lessons may show more code (they are about code); every other track keeps one block.
 */
export const FENCE_LIMITS = {
  frontend: { count: 3, lines: 15 },
  other: { count: 1, lines: Infinity },
} as const;
export const MAX_DEMOS = 2;
export const MAX_DEMO_SOURCE_LINES = 20;
export const MAX_DEMO_KNOBS = 3;

/** The MDX body with frontmatter, `{/* *\/}` comments and `export` blocks removed. */
export function lessonBody(text: string): string {
  return text
    .split(/^---$/m)
    .slice(2)
    .join('---')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
    .replace(/^export [^\n]*[;\]})]\s*$/gm, '')
    .replace(/^export [\s\S]*?^[)\]}]+;?\s*$/gm, '')
    .replace(/^(import|export) [\s\S]*?(?=\n\s*\n|$)/gm, '');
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
  const track = name.split(/[\\/]/)[0];
  const limit = track === 'frontend' ? FENCE_LIMITS.frontend : FENCE_LIMITS.other;
  const body = lessonBody(text);
  const demos = demoElements(body);
  const problems: string[] = [];

  if (demos.length > MAX_DEMOS) problems.push(`${name}: ${demos.length} <Demo> elements (max ${MAX_DEMOS})`);
  for (const d of demos) {
    const knobs = (/\bknobs=\{\s*\[([\s\S]*)\]\s*\}/.exec(d.source)?.[1].match(/\bselector\s*:/g) ?? []).length;
    if (knobs > MAX_DEMO_KNOBS) problems.push(`${name}: a <Demo> has ${knobs} knobs (max ${MAX_DEMO_KNOBS})`);
    for (const p of d.source.matchAll(/\b(html|css|js)=\{\s*`((?:\\.|[^`\\])*)`\s*\}/g)) {
      const lines = p[2].replace(/^\n|\n\s*$/g, '').split('\n').length;
      if (lines > MAX_DEMO_SOURCE_LINES) problems.push(`${name}: <Demo> ${p[1]} is ${lines} lines (max ${MAX_DEMO_SOURCE_LINES})`);
    }
  }

  let rest = body;
  for (const d of [...demos].reverse()) rest = rest.slice(0, d.start) + rest.slice(d.end);
  const fences = [...rest.matchAll(/^[ \t]*```[^\n]*\n([\s\S]*?)^[ \t]*```[ \t]*$/gm)];
  if (fences.length > limit.count) problems.push(`${name}: ${fences.length} code blocks (max ${limit.count})`);
  for (const f of fences) {
    const lines = f[1].replace(/\n$/, '').split('\n').length;
    if (lines > limit.lines) problems.push(`${name}: a code block is ${lines} lines (max ${limit.lines})`);
  }
  return problems;
}
