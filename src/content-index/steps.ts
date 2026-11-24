import type { Root, RootContent } from 'mdast';
import { toString } from 'mdast-util-to-string';

/**
 * The single rule for what a step is, shared by the content index and the remark plugin:
 * every top-level depth-2 heading (ATX `##` or setext `---`) starts a step; its title is
 * the heading's plain text.
 */
export const isStepHeading = (node: RootContent) =>
  node.type === 'heading' && node.depth === 2;

export const stepTitle = (node: RootContent) => toString(node);

type AnyNode = { type: string; name?: string | null; children?: AnyNode[] };

export const isDiagram = (n: AnyNode) =>
  (n.type === 'mdxJsxFlowElement' || n.type === 'mdxJsxTextElement') && (n.name === 'Diagram' || n.name === 'Scene');

function countDiagrams(nodes: AnyNode[]): number {
  return nodes.reduce((n, c) => n + (isDiagram(c) ? 1 : 0) + countDiagrams(c.children ?? []), 0);
}

export function stepsOf(tree: Root): { title: string; diagrams: number }[] {
  const steps: { title: string; nodes: AnyNode[] }[] = [];
  for (const node of tree.children) {
    if (isStepHeading(node)) steps.push({ title: stepTitle(node), nodes: [] });
    else steps.at(-1)?.nodes.push(node as AnyNode);
  }
  return steps.map((s) => ({ title: s.title, diagrams: countDiagrams(s.nodes) }));
}
