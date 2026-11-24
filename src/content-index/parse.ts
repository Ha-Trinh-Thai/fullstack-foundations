import { parse as parseYaml } from 'yaml';

const FENCE = /^\s*(```|~~~)/;
const STEP_HEADING = /^##\s+(.+?)\s*#*\s*$/;

export function parseFrontmatter(text: string): { data: Record<string, unknown>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { data: {}, body: text };
  const parsed: unknown = parseYaml(match[1]);
  const data =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  return { data, body: text.slice(match[0].length) };
}

/** Splits a lesson body into its intro and `##` sections, skipping fenced code. */
function sections(body: string): { intro: string[]; steps: { title: string; lines: string[] }[] } {
  const intro: string[] = [];
  const steps: { title: string; lines: string[] }[] = [];
  let fence: string | null = null;
  for (const line of body.split(/\r?\n/)) {
    const f = FENCE.exec(line);
    if (f) {
      if (fence === null) fence = f[1];
      else if (fence === f[1]) fence = null;
      (steps.at(-1)?.lines ?? intro).push('');
      continue;
    }
    if (fence !== null) {
      (steps.at(-1)?.lines ?? intro).push('');
      continue;
    }
    const h = STEP_HEADING.exec(line);
    if (h) steps.push({ title: h[1], lines: [] });
    else (steps.at(-1)?.lines ?? intro).push(line);
  }
  return { intro, steps };
}

export function stepTitles(body: string): string[] {
  return sections(body).steps.map((s) => s.title);
}

export function diagramsPerStep(body: string): number[] {
  return sections(body).steps.map(
    (s) => s.lines.join('\n').match(/<Diagram(?=[\s/>])/g)?.length ?? 0,
  );
}
