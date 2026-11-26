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
});
