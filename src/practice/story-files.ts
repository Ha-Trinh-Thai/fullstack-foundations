/** One separate download per story file, fetched when its function is called. */
export const storyFiles = import.meta.glob<Record<string, unknown>>([
  './stories/*.ts',
  '!./stories/index.ts',
  '!./stories/*.test.ts',
]);
