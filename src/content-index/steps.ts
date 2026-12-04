import type { Root, RootContent } from 'mdast';
import { toString } from 'mdast-util-to-string';
import type { StepKind } from './types';

/**
 * The single rule for what a step is, shared by the content index and the remark plugin:
 * every top-level depth-2 heading (ATX `##` or setext `---`) starts a step; its title is
 * the heading's plain text.
 */
export const isStepHeading = (node: RootContent) =>
  node.type === 'heading' && node.depth === 2;

export const stepTitle = (node: RootContent) => toString(node);

type AnyNode = { type: string; name?: string | null; attributes?: unknown[]; children?: AnyNode[] };

/** A live `<Demo stage …>`: shown in the stage in place of a diagram (CSS lessons). */
export const isStageDemo = (n: AnyNode) =>
  (n.type === 'mdxJsxFlowElement' || n.type === 'mdxJsxTextElement') &&
  n.name === 'Demo' &&
  ((n.attributes ?? []) as { type: string; name?: string }[]).some(
    (a) => a.type === 'mdxJsxAttribute' && a.name === 'stage',
  );

export const isDiagram = (n: AnyNode) =>
  ((n.type === 'mdxJsxFlowElement' || n.type === 'mdxJsxTextElement') &&
    (n.name === 'Diagram' || n.name === 'Scene' || n.name === 'Flow')) ||
  isStageDemo(n);

function countDiagrams(nodes: AnyNode[]): number {
  return nodes.reduce((n, c) => n + (isDiagram(c) ? 1 : 0) + countDiagrams(c.children ?? []), 0);
}

export const STEP_KINDS: StepKind[] = ['problem', 'idea', 'technique', 'solution', 'case', 'recap'];

const isJsx = (n: AnyNode) => n.type === 'mdxJsxFlowElement' || n.type === 'mdxJsxTextElement';

function findStepMeta(nodes: AnyNode[]): AnyNode | undefined {
  for (const n of nodes) {
    if (isJsx(n) && n.name === 'StepMeta') return n;
    const inner = findStepMeta(n.children ?? []);
    if (inner) return inner;
  }
}

/** String-literal attribute value of a JSX node, if present. */
function stringAttr(node: AnyNode, name: string): string | undefined {
  const attrs = (node.attributes ?? []) as { type: string; name?: string; value?: unknown }[];
  const found = attrs.find((a) => a.type === 'mdxJsxAttribute' && a.name === name);
  return typeof found?.value === 'string' ? found.value : undefined;
}

export interface StepData {
  title: string;
  short: string;
  /** Raw `kind` from the first <StepMeta>; not validated here. */
  kind?: string;
  diagrams: number;
}

export function stepsOf(tree: Root): StepData[] {
  const steps: { title: string; nodes: AnyNode[] }[] = [];
  for (const node of tree.children) {
    if (isStepHeading(node)) steps.push({ title: stepTitle(node), nodes: [] });
    else steps.at(-1)?.nodes.push(node as AnyNode);
  }
  return steps.map((s) => {
    const meta = findStepMeta(s.nodes);
    const kind = meta && stringAttr(meta, 'kind');
    return {
      title: s.title,
      short: (meta && stringAttr(meta, 'short')) || s.title,
      ...(kind !== undefined && { kind }),
      diagrams: countDiagrams(s.nodes),
    };
  });
}
