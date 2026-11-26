import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const CONTENT = join(__dirname, '..', '..', 'content');

function mdxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return mdxFiles(path);
    return path.endsWith('.mdx') ? [path] : [];
  });
}

describe('lesson sources', () => {
  // A `// comment` line right above `export` makes MDX read the whole block as page text, so the
  // export is never defined and the lesson crashes at runtime even though the build passes.
  it('never put a // comment line directly above an export', () => {
    const offenders = mdxFiles(CONTENT).flatMap((file) => {
      const lines = readFileSync(file, 'utf8').split('\n');
      return lines.flatMap((line, i) =>
        i > 0 && line.startsWith('export ') && lines[i - 1].startsWith('//') ? [`${file.slice(CONTENT.length + 1)}:${i + 1}`] : [],
      );
    });
    expect(offenders).toEqual([]);
  });

  // The lesson checklist in docs/authoring.md: a ready lesson with a learn list has 4-6 items and
  // 7-10 steps. Splitting a learn item during a fix has pushed lessons past the limit before.
  it('keeps ready lessons within 4-6 learn items and 7-10 steps', () => {
    const offenders = mdxFiles(CONTENT).flatMap((file) => {
      const text = readFileSync(file, 'utf8');
      const front = text.split('---')[1] ?? '';
      if (!/^status: ready$/m.test(front)) return [];
      const learnBlock = front.split(/^learn:$/m)[1]?.split(/^[a-z]+:/m)[0] ?? '';
      const learn = (learnBlock.match(/^\s*- text:/gm) ?? []).length;
      const steps = (text.match(/^## /gm) ?? []).length;
      const name = file.slice(CONTENT.length + 1);
      const bad: string[] = [];
      if (learn > 0 && (learn < 4 || learn > 6)) bad.push(`${name}: ${learn} learn items`);
      if (steps < 7 || steps > 10) bad.push(`${name}: ${steps} steps`);
      return bad;
    });
    expect(offenders).toEqual([]);
  });

  // In MDX body text a set like {A, C, E} is a JavaScript expression: letters crash the page and
  // numbers silently render only the last one. Sets belong in inline code or {'{A, C, E}'}.
  it('never writes brace sets as bare text in the lesson body', () => {
    const offenders = mdxFiles(CONTENT).flatMap((file) => {
      const parts = readFileSync(file, 'utf8').split(/^---$/m);
      const body = parts.slice(2).join('---')
        .replace(/\{\/\*[\s\S]*?\*\/\}/g, '')
        .replace(/^export [\s\S]*?^[)\]}];?\s*$/gm, '')
        .replace(/^(import|export) [\s\S]*?(?=\n\s*\n|$)/gm, '')
        .replace(/```[\s\S]*?```/g, '')
        .replace(/`[^`\n]*`/g, '')
        .replace(/\{'[^'\n]*'\}/g, '')
        .replace(/\{"[^"\n]*"\}/g, '');
      return body.split('\n').flatMap((line) =>
        /(^|[^=\w$({[])\{\s*[A-Za-z0-9]+\s*(,\s*[A-Za-z0-9]+\s*)+\}/.test(line) ? [`${file.slice(CONTENT.length + 1)}: ${line.trim().slice(0, 60)}`] : [],
      );
    });
    expect(offenders).toEqual([]);
  });
});

