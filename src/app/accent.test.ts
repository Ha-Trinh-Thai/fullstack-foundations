import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { MODULE_ICONS, TRACK_ICONS } from './accent';

const root = join(__dirname, '..', '..');
const css = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');

describe('track accents', () => {
  const folders = readdirSync(join(root, 'content')).filter((f) => existsSync(join(root, 'content', f, '_track.yaml')));
  it('finds the tracks', () => expect(folders.length).toBeGreaterThanOrEqual(12));
  for (const folder of folders) {
    it(`${folder} has an icon and a text colour`, () => {
      const { color } = parse(readFileSync(join(root, 'content', folder, '_track.yaml'), 'utf8'));
      expect(TRACK_ICONS[folder]).toBeDefined();
      expect(css).toContain(`--track-text-${color}:`);
    });
  }
});

describe('brand icons', () => {
  it('tracks use their language logo', () => {
    expect(TRACK_ICONS.python).toBe('python');
    expect(TRACK_ICONS.rust).toBe('rust');
    expect(TRACK_ICONS.go).toBe('go');
  });
  it('modules use their logo or topic icon', () => {
    expect(MODULE_ICONS).toEqual({ react: 'react', nextjs: 'nextjs', vue: 'vue', nuxt: 'nuxt', angular: 'angular', express: 'express', nestjs: 'nestjs', docker: 'docker', kubernetes: 'kubernetes', llm: 'brain', genai: 'wand-sparkles', 'vector-databases': 'database', rag: 'file-search', langchain: 'langchain', langgraph: 'langgraph', fastapi: 'fastapi', 'agent-harness': 'cog', claude: 'claude' });
  });
});
