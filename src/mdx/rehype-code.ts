import rehypeShikiFromHighlighter from '@shikijs/rehype/core';
import type { RehypeShikiCoreOptions } from '@shikijs/rehype/core';
import { createHighlighter, createJavaScriptRegexEngine } from 'shiki';
import type { Element, Root } from 'hast';
import { toHtml } from 'hast-util-to-html';
import { visit } from 'unist-util-visit';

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

/**
 * Turns the token spans of each highlighted block into one HTML string on its `<code>`.
 * As elements, every coloured word compiles to its own JSX call: with hundreds of lessons that is most of the
 * build's syntax tree, and the build runs out of memory. The HTML comes from Shiki, which escapes the code.
 */
function inlineTokens(tree: Root) {
  visit(tree, 'element', (pre: Element) => {
    if (pre.tagName !== 'pre' || !String(pre.properties.class ?? pre.properties.className ?? '').includes('shiki')) return;
    const code = pre.children.find((c): c is Element => c.type === 'element' && c.tagName === 'code');
    if (!code) return;
    const html = toHtml(code.children);
    pre.children = [
      {
        type: 'mdxJsxFlowElement',
        name: 'code',
        attributes: [
          {
            type: 'mdxJsxAttribute',
            name: 'dangerouslySetInnerHTML',
            value: { type: 'mdxJsxAttributeValueExpression', value: '', data: { estree: htmlProp(html) } },
          },
        ],
        children: [],
      },
    ] as unknown as Element['children'];
    return 'skip';
  });
}

/** The program `({ __html: '…' })`, as MDX wants an attribute expression. */
const htmlProp = (html: string) => ({
  type: 'Program',
  sourceType: 'module',
  comments: [],
  body: [
    {
      type: 'ExpressionStatement',
      expression: {
        type: 'ObjectExpression',
        properties: [
          {
            type: 'Property',
            kind: 'init',
            method: false,
            shorthand: false,
            computed: false,
            key: { type: 'Identifier', name: '__html' },
            value: { type: 'Literal', value: html },
          },
        ],
      },
    },
  ],
});

let transformer: Promise<(tree: Root) => void> | undefined;

/** Rehype plugin: replaces each `<pre><code>` with Shiki's highlighted `<pre class="shiki">`. */
export function rehypeCode() {
  transformer ??= createHighlighter({
    themes: Object.values(CODE_THEMES),
    langs: [...CODE_LANGS],
    engine: createJavaScriptRegexEngine(),
  }).then((h) => rehypeShikiFromHighlighter(h, options) as (tree: Root) => void);
  return async (tree: Root) => {
    (await transformer!)(tree);
    inlineTokens(tree);
  };
}
