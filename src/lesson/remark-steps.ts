import type { Root, RootContent, Parent } from 'mdast';
import type { VFile } from 'vfile';
import { isDiagram, isStageDemo, isStepHeading, stepTitle } from '../content-index/steps';

/**
 * Turns a lesson's mdast into:
 *   <Intro>…content before the first ##…</Intro>
 *   <Step index="1" title="…" hasDiagram="true|false">
 *     <StepDiagram><Diagram …/></StepDiagram>   (own diagram, or a clone of the nearest earlier one)
 *     <StepBody>…</StepBody>
 *   </Step>
 * Frontmatter/ESM nodes stay at the top level.
 */

type AnyNode = { type: string; name?: string | null; children?: AnyNode[]; [k: string]: unknown };

const KEEP_TOP = new Set(['yaml', 'toml', 'mdxjsEsm']);

const attr = (name: string, value: string) => ({ type: 'mdxJsxAttribute', name, value });

const element = (name: string, attributes: unknown[], children: AnyNode[]): AnyNode => ({
  type: 'mdxJsxFlowElement',
  name,
  attributes,
  children,
});

/** Removes every Diagram element under `nodes` and returns them. Empty paragraphs left behind are dropped. */
function extractDiagrams(nodes: AnyNode[]): AnyNode[] {
  const found: AnyNode[] = [];
  for (let i = nodes.length - 1; i >= 0; i--) {
    const n = nodes[i];
    if (isDiagram(n)) {
      found.unshift(n);
      nodes.splice(i, 1);
      continue;
    }
    if (n.children) {
      found.unshift(...extractDiagrams(n.children));
      const onlyWhitespace = n.children.every((c) => c.type === 'text' && !String(c.value).trim());
      if (n.type === 'paragraph' && onlyWhitespace) nodes.splice(i, 1);
    }
  }
  return found;
}

export function remarkSteps() {
  return (tree: Root, file: VFile) => {
    const top: AnyNode[] = [];
    const intro: AnyNode[] = [];
    const sections: { title: string; nodes: AnyNode[] }[] = [];

    for (const node of tree.children as unknown as AnyNode[]) {
      if (KEEP_TOP.has(node.type)) top.push(node);
      else if (isStepHeading(node as unknown as RootContent))
        sections.push({ title: stepTitle(node as unknown as RootContent), nodes: [] });
      else (sections.at(-1)?.nodes ?? intro).push(node);
    }

    // Diagrams in the intro are not shown (the intro never has a stage); drop them.
    if (extractDiagrams(intro).length)
      file.message('A <Diagram>/<Scene> before the first ## step is ignored (the intro has no stage)');

    let previous: AnyNode | null = null;
    const steps = sections.map((section, i) => {
      const own = extractDiagrams(section.nodes);
      if (own.length > 1)
        file.fail(`Step "${section.title}" has more than one <Diagram>/<Scene>/<Demo stage>`);
      const diagram: AnyNode | null = own[0] ?? (previous ? structuredClone(previous) : null);
      // A live stage demo belongs to its own step; later steps fall back to the last real diagram.
      if (own[0] && !isStageDemo(own[0])) previous = own[0];
      const children = [
        ...(diagram ? [element('StepDiagram', [], [diagram])] : []),
        element('StepBody', [], section.nodes),
      ];
      return element(
        'Step',
        [attr('index', String(i + 1)), attr('title', section.title), attr('hasDiagram', String(!!diagram))],
        children,
      );
    });

    (tree as Parent).children = [
      ...top,
      element('Intro', [], intro),
      ...steps,
    ] as unknown as RootContent[];
  };
}
