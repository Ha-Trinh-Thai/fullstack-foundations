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

const walk = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.mdx') ? [p] : [];
  });
const files = process.argv.length > 2 ? process.argv.slice(2) : walk('content');
let failed = 0;
const isWarning = (msg) => /tag >3 words/.test(msg) || (/ gap ([\d.]+)$/.test(msg) && Number(/ gap ([\d.]+)$/.exec(msg)[1]) >= 1.5);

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

function segBox(p, q, b) {
  // Liang-Barsky clip test
  let t0 = 0, t1 = 1;
  const dx = q.x - p.x, dy = q.y - p.y;
  const cs = [[-dx, p.x - b.x0], [dx, b.x1 - p.x], [-dy, p.y - b.y0], [dy, b.y1 - p.y]];
  for (const [pp, qq] of cs) {
    if (pp === 0) { if (qq < 0) return false; continue; }
    const r = qq / pp;
    if (pp < 0) { if (r > t1) return false; if (r > t0) t0 = r; }
    else { if (r < t0) return false; if (r < t1) t1 = r; }
  }
  return true;
}
function exit(b, tx, ty) {
  const dx = tx - b.cx, dy = ty - b.cy;
  const t = Math.min(dx ? b.hw / Math.abs(dx) : Infinity, dy ? b.hh / Math.abs(dy) : Infinity);
  return { x: b.cx + dx * t, y: b.cy + dy * t };
}

for (const file of files) {
  const src = readFileSync(file, 'utf8');
  let at = 0, n = 0;
  while ((at = src.indexOf('<Flow', at)) >= 0) {
    n++;
    const end = src.indexOf('/>\n', at);
    const chunk = src.slice(at, end);
    const W = Number(/\bw=\{([\d.]+)\}/.exec(chunk)?.[1] ?? 24), H = Number(/\bh=\{([\d.]+)\}/.exec(chunk)?.[1] ?? 12);
    const nodes = new Function('return ' + grab(chunk, 'nodes', 0))();
    const hops = new Function('return ' + grab(chunk, 'hops', 0))();
    const edges = grab(chunk, 'edges', 0) ? new Function('return ' + grab(chunk, 'edges', 0))() : [];
    const P = [];
    const B = new Map(nodes.map((d) => { const w = d.w ?? 4, h = d.h ?? 2; return [d.id, { ...d, w, h, cx: d.x + w / 2, cy: d.y + h / 2, hw: w / 2, hh: h / 2, x0: d.x, x1: d.x + w, y0: d.y, y1: d.y + h }]; }));
    for (const b of B.values()) {
      if (b.x0 < 0 || b.y0 < 0 || b.x1 > W || b.y1 > H) P.push(`node ${b.id} outside canvas`);
      const fs = (b.w * 40 - 16) / b.label.length / 0.6;
      if (fs < 10) P.push(`label "${b.label}" too long (fs ${fs.toFixed(1)})`);
      if (b.sub && b.sub.length * 6.6 > b.w * 40 - 10) P.push(`sub "${b.sub}" too wide for ${b.id}`);
      for (const c of B.values()) if (c.id < b.id && b.x0 < c.x1 + 0.3 && c.x0 < b.x1 + 0.3 && b.y0 < c.y1 + 0.3 && c.y0 < b.y1 + 0.3) P.push(`overlap ${b.id} ${c.id}`);
    }
    const zones = grab(chunk, 'zones', 0) ? new Function('return ' + grab(chunk, 'zones', 0))() : [];
    for (const z of zones) {
      if (!z.title) continue;
      // The title's box: 12px in from the zone's corner, 12px bold capitals on a baseline 20px down.
      const t = { x0: z.x + 0.3, x1: z.x + 0.3 + z.title.length * 0.2, y0: z.y + 0.2, y1: z.y + 0.55 };
      for (const c of B.values()) if (t.x0 < c.x1 && c.x0 < t.x1 && t.y0 < c.y1 && c.y0 < t.y1) P.push(`zone title "${z.title}" under ${c.id}`);
    }
    const pairs = new Set(edges.map((e) => e.from + '>' + e.to));
    hops.forEach((h, i) => {
      const ids = [...(h.to ? [].concat(h.to) : []), ...(h.at ? [].concat(h.at) : []), h.from].filter(Boolean)
        .concat(Object.keys(h.set ?? {}), Object.keys(h.tag ?? {}));
      for (const id of ids) if (!B.has(id)) P.push(`hop ${i + 1}: unknown id ${id}`);
      if (h.from) for (const t of [].concat(h.to)) pairs.add(h.from + '>' + t);
      if ((h.label ?? '').length > 22) P.push(`hop ${i + 1}: long label "${h.label}"`);
      for (const t of Object.values(h.tag ?? {})) if (t.split(' ').length > 3) P.push(`hop ${i + 1}: tag >3 words "${t}"`);
    });
    for (const pr of pairs) {
      const [f, t] = pr.split('>');
      const a = B.get(f), b = B.get(t);
      if (!a || !b) continue;
      const p = exit(a, b.cx, b.cy), q = exit(b, a.cx, a.cy);
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      if (len < 2.5) P.push(`${f}->${t} gap ${len.toFixed(2)}`);
      for (const c of B.values()) {
        if (c.id === f || c.id === t) continue;
        const e = { x0: c.x0 - 0.2, x1: c.x1 + 0.2, y0: c.y0 - 0.2, y1: c.y1 + 0.2 };
        if (segBox({ x: a.cx, y: a.cy }, { x: b.cx, y: b.cy }, e)) P.push(`${f}->${t} crosses ${c.id}`);
      }
    }
    const errors = P.filter((m) => !isWarning(m));
    failed += errors.length;
    if (P.length) console.log(`${file} flow ${n} (${hops.length} hops):\n  ${P.map((m) => (isWarning(m) ? 'warn  ' : 'ERROR ') + m).join('\n  ')}`);
    at = end;
  }
}
console.log(failed ? `${failed} flow layout error(s)` : `flows ok (${files.length} files checked)`);
process.exit(failed ? 1 : 0);
