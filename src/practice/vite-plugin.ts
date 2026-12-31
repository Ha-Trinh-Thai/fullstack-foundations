import path from 'node:path';
import { runnerImport, type Plugin } from 'vite';
import type { StorySummary } from './index-types';

const VIRTUAL_ID = 'virtual:practice-index';
const RESOLVED_ID = '\0' + VIRTUAL_ID;

/**
 * Serves `virtual:practice-index`: every story's texts and scenario titles, taken from stories/index.ts.
 * Pages read this small list, and load a story's full data only when it is opened.
 */
export function practicePlugin(): Plugin {
  let dir = path.resolve('src/practice/stories');

  return {
    name: 'foundations-practice',

    configResolved(config) {
      dir = path.resolve(config.root, 'src/practice/stories');
    },

    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },

    async load(id) {
      if (id !== RESOLVED_ID) return undefined;
      const { module } = await runnerImport<{ stories: StorySummary[] }>(path.join(dir, 'index.ts'));
      // The stories hold whole scenarios; only these fields may reach the index.
      const index = module.stories.map(
        ({ id, title, topic, summary, intro, color, scenarios }): StorySummary => ({
          id,
          title,
          topic,
          summary,
          intro,
          color,
          scenarios: scenarios.map((scenario) => ({ id: scenario.id, title: scenario.title })),
        }),
      );
      return `export default ${JSON.stringify(index)};`;
    },

    configureServer(server) {
      // A renamed, added or removed story or scenario must show up in the index too.
      server.watcher.on('all', (_event, file) => {
        if (!path.resolve(file).startsWith(dir + path.sep)) return;
        const mod = server.moduleGraph.getModuleById(RESOLVED_ID);
        if (!mod) return;
        server.moduleGraph.invalidateModule(mod);
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
