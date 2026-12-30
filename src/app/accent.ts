import type { CSSProperties } from 'react';
import type { IconName } from '../ui/Icon';
export const accent = (color: string) =>
  ({
    '--accent': `var(--track-${color}, var(--text))`,
    '--accent-text': `var(--track-text-${color}, var(--text))`,
  }) as CSSProperties;
export const moduleNum = (i: number) => String(i + 1).padStart(2, '0');

/** Module folder colour: index into a 6-colour palette (see `data-folder-color` in Layout.module.css). */
export const folderColor = (moduleIndex: number) => moduleIndex % 6;

/** One icon per track on the sidebar header. */
export const TRACK_ICONS: Record<string, IconName> = {
  'generic-cs': 'cpu',
  frontend: 'app-window',
  backend: 'server',
  'system-design': 'network',
  frameworks: 'layers',
  testing: 'flask-conical',
  typescript: 'braces',
  python: 'python',
  rust: 'rust',
  go: 'go',
  ai: 'sparkles',
  devops: 'infinity',
};

/** Modules that show a logo or topic icon instead of a folder in the sidebar. */
export const MODULE_ICONS: Record<string, IconName> = {
  react: 'react',
  nextjs: 'nextjs',
  vue: 'vue',
  nuxt: 'nuxt',
  angular: 'angular',
  express: 'express',
  nestjs: 'nestjs',
  docker: 'docker',
  kubernetes: 'kubernetes',
  llm: 'brain',
  genai: 'wand-sparkles',
  'vector-databases': 'database',
  rag: 'file-search',
  langchain: 'langchain',
  langgraph: 'langgraph',
  fastapi: 'fastapi',
  'agent-harness': 'cog',
  claude: 'claude',
};
