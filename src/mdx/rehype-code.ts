import rehypeShikiFromHighlighter from '@shikijs/rehype/core';
import type { RehypeShikiCoreOptions } from '@shikijs/rehype/core';
import { createHighlighter, createJavaScriptRegexEngine } from 'shiki';
import type { Root } from 'hast';

/**
 * Build-time syntax highlighting for fenced code blocks (Shiki, JavaScript regex engine, no WASM).
 * Both themes are emitted as CSS variables (`--shiki-light`, `--shiki-dark`) and src/mdx/code.css
 * picks one by `data-theme`, so nothing highlights at runtime.
 */
export const CODE_LANGS = ['html', 'css', 'javascript', 'typescript', 'jsx', 'tsx', 'json', 'bash', 'sql', 'http', 'yaml', 'vue', 'angular-html', 'angular-ts', 'python', 'rust', 'go', 'toml', 'ini', 'hcl', 'dockerfile'] as const;
export const CODE_THEMES = { light: 'github-light', dark: 'github-dark' } as const;

/** Fences that render plain: unknown languages fall back to this and get no language tag. */
const PLAIN = 'text';

const options: RehypeShikiCoreOptions = {
  themes: CODE_THEMES,
  defaultColor: false,
  defaultLanguage: PLAIN,
  fallbackLanguage: PLAIN,
  transformers: [
    {
      name: 'foundations:language-tag',
      pre(node) {
        const lang = this.options.lang;
        if (lang && lang !== PLAIN) node.properties['data-lang'] = lang;
      },
    },
  ],
};

let transformer: Promise<(tree: Root) => void> | undefined;

/** Rehype plugin: replaces each `<pre><code>` with Shiki's highlighted `<pre class="shiki">`. */
export function rehypeCode() {
  transformer ??= createHighlighter({
    themes: Object.values(CODE_THEMES),
    langs: [...CODE_LANGS],
    engine: createJavaScriptRegexEngine(),
  }).then((h) => rehypeShikiFromHighlighter(h, options) as (tree: Root) => void);
  return async (tree: Root) => (await transformer!)(tree);
}
