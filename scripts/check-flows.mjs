/**
 * Layout check for every <Flow> in lesson files: boxes inside the canvas and not overlapping,
 * labels that fit, known ids, arrows that do not pass through other boxes, room between boxes,
 * zone titles that no box covers.
 *
 *   node scripts/check-flows.mjs                 # every .mdx under content/
 *   node scripts/check-flows.mjs a.mdx b.mdx     # only these files
 *
 * Exits 1 when a flow has a problem that shows on screen (overlap, outside the canvas, unknown id,
 * an arrow through a box, a covered zone title, a label that cannot fit, a gap under 1.5 units). Gaps of 1.5-2.5 units and
 * tags longer than three words are printed as warnings only.
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { checkFlowLayout, isWarning } from './flow-layout.mjs';

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') ? [p] : [];
  });
const files = process.argv.length > 2 ? process.argv.slice(2) : walk('content');
let failed = 0;

function grab(src, name, from) {
  const i = src.indexOf(name + '={', from);
  if (i < 0) return null;
  let j = i + name.length + 2, depth = 1, q = null;
  for (; j < src.length && depth; j++) {
    const c = src[j];
    if (q) { if (c === '\\') j++; else if (c === q) q = null; continue; }
    if (c === "'" || c === '"' || c === '`') q = c;
    else if (c === '{' || c === '[') depth++;
    else if (c === '}' || c === ']') depth--;
  }
  return src.slice(i + name.length + 2, j - 1);
}

for (const file of files) {
  const src = readFileSync(file, 'utf8');
  let at = 0, n = 0;
  while ((at = src.indexOf('<Flow', at)) >= 0) {
    n++;
    const end = src.indexOf('/>\n', at);
    const chunk = src.slice(at, end);
    const w = /\bw=\{([\d.]+)\}/.exec(chunk)?.[1], h = /\bh=\{([\d.]+)\}/.exec(chunk)?.[1];
    const nodes = new Function('return ' + grab(chunk, 'nodes', 0))();
    const hops = new Function('return ' + grab(chunk, 'hops', 0))();
    const edges = grab(chunk, 'edges', 0) ? new Function('return ' + grab(chunk, 'edges', 0))() : [];
    const zones = grab(chunk, 'zones', 0) ? new Function('return ' + grab(chunk, 'zones', 0))() : [];
    const P = checkFlowLayout({ w: w && Number(w), h: h && Number(h), nodes, hops, edges, zones });
    const errors = P.filter((m) => !isWarning(m));
    failed += errors.length;
    if (P.length) console.log(`${file} flow ${n} (${hops.length} hops):\n  ${P.map((m) => (isWarning(m) ? 'warn  ' : 'ERROR ') + m).join('\n  ')}`);
    at = end;
  }
}
console.log(failed ? `${failed} flow layout error(s)` : `flows ok (${files.length} files checked)`);
process.exit(failed ? 1 : 0);
