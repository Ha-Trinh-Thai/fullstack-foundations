import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { TRACK_ICONS } from './accent';

const root = join(__dirname, '..', '..');
const css = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');

describe('track accents', () => {
  const folders = readdirSync(join(root, 'content')).filter((f) => existsSync(join(root, 'content', f, '_track.yaml')));
  it('finds the tracks', () => expect(folders.length).toBeGreaterThanOrEqual(10));
  for (const folder of folders) {
    it(`${folder} has an icon and a text colour`, () => {
      const { color } = parse(readFileSync(join(root, 'content', folder, '_track.yaml'), 'utf8'));
      expect(TRACK_ICONS[folder]).toBeDefined();
      expect(css).toContain(`--track-text-${color}:`);
    });
  }
});
