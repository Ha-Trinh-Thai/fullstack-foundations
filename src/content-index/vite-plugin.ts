import fs from 'node:fs';
import path from 'node:path';
import type { Plugin, ViteDevServer } from 'vite';
import { buildContentIndex } from './buildIndex';
import type { RawLessonFile, RawTrackFile } from './types';

export const VIRTUAL_ID = 'virtual:content-index';
export const RESOLVED_ID = '\0' + VIRTUAL_ID;

function walk(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : [full];
  });
}

/** Reads content/ from disk and builds + validates the index. */
export function readContent(dir: string) {
  const files = walk(dir);
  const tracks: RawTrackFile[] = [];
  const lessons: RawLessonFile[] = [];
  for (const file of files) {
    const rel = path.relative(dir, file).split(path.sep);
    if (rel.length === 2 && rel[1] === '_track.yaml')
      tracks.push({ track: rel[0], yamlText: fs.readFileSync(file, 'utf8') });
    else if (file.endsWith('.mdx'))
      lessons.push({ path: '/content/' + rel.join('/'), text: fs.readFileSync(file, 'utf8') });
  }
  return { files, ...buildContentIndex(tracks, lessons) };
}

const formatErrors = (errors: string[]) =>
  `Content errors (${errors.length}):\n` + errors.map((e) => `  • ${e}`).join('\n');

export function contentPlugin(opts: { root?: string } = {}): Plugin {
  let dir = path.resolve(opts.root ?? 'content');
  let server: ViteDevServer | undefined;
  let serving = false;

  return {
    name: 'foundations-content',

    configResolved(config) {
      dir = path.resolve(config.root, opts.root ?? 'content');
      serving = config.command === 'serve';
    },

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },

    buildStart() {
      const { files, errors } = readContent(dir);
      for (const f of files) this.addWatchFile(f);
      if (!errors.length) return;
      // A broken draft must not stop `npm run dev`: warn here, and load() shows the overlay.
      if (serving) this.warn(formatErrors(errors));
      else this.error(formatErrors(errors));
    },

    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      const { index, errors } = readContent(dir);
      if (errors.length) this.error(formatErrors(errors));
      return `export default ${JSON.stringify(index)};`;
    },

    configureServer(s) {
      server = s;
      // Covers add/unlink as well as change. Any content change re-validates and reloads the page.
      s.watcher.add(dir);
      s.watcher.on('all', (_event, file) => {
        if (!path.resolve(file).startsWith(dir + path.sep)) return;
        const mod = server!.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) server!.moduleGraph.invalidateModule(mod);
        const { errors } = readContent(dir);
        if (errors.length)
          server!.ws.send({ type: 'error', err: { message: formatErrors(errors), stack: '' } });
        else server!.ws.send({ type: 'full-reload' });
      });
    },
  };
}
