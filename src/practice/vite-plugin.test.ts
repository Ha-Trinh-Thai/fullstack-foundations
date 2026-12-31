// @vitest-environment node
import path from 'node:path';
import practiceIndex from 'virtual:practice-index';
import { stories } from './stories';
import { practicePlugin } from './vite-plugin';

test('the index lists every story in order, with its texts and scenario titles', () => {
  expect(practiceIndex).toEqual(
    stories.map(({ scenarios, ...story }) => ({
      ...story,
      scenarios: scenarios.map(({ id, title }) => ({ id, title })),
    })),
  );
  expect(practiceIndex.length).toBeGreaterThan(0);
});

test('in dev, a changed story file refreshes the index and the page; other files do not', () => {
  const plugin = practicePlugin();
  const index = {};
  let changed = (...args: [event: string, file: string]) => void args;
  const server = {
    watcher: { on: (_: string, listener: typeof changed) => (changed = listener) },
    moduleGraph: { getModuleById: () => index, invalidateModule: vi.fn() },
    ws: { send: vi.fn() },
  };
  (plugin.configureServer as (s: unknown) => void)(server);

  changed('change', path.resolve('src/practice/ScenarioPage.tsx'));
  expect(server.ws.send).not.toHaveBeenCalled();
  changed('change', path.resolve('src/practice/stories/sale-day/slow-orders.ts'));
  expect(server.moduleGraph.invalidateModule).toHaveBeenCalledWith(index);
  expect(server.ws.send).toHaveBeenCalledWith({ type: 'full-reload' });
});
