import { parse as parseYaml } from 'yaml';
import { unified } from 'unified';
import remarkParse from 'remark-parse';
import remarkMdx from 'remark-mdx';
import type { Root } from 'mdast';
import { stepsOf } from './steps';

export function parseFrontmatter(text: string): { data: Record<string, unknown>; body: string } {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(text);
  if (!match) return { data: {}, body: text };
  const parsed: unknown = parseYaml(match[1]);
  const data =
    parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  return { data, body: text.slice(match[0].length) };
}

/** Parses an MDX body exactly as the lesson renderer does. Throws on invalid MDX. */
export const parseMdx = (body: string) =>
  unified().use(remarkParse).use(remarkMdx).parse(body) as Root;

export const stepTitles = (body: string): string[] => stepsOf(parseMdx(body)).map((s) => s.title);

export const diagramsPerStep = (body: string): number[] =>
  stepsOf(parseMdx(body)).map((s) => s.diagrams);

export const stepData = (body: string) => stepsOf(parseMdx(body));
