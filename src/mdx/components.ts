import { stepComponents } from '../lesson/StepContext';
import { Arrow, Box, Cells, Diagram, Edge, Group, Label, Node } from '../diagram';
import { Callout } from './Callout';

/** Available in every lesson without imports. */
export const mdxComponents = {
  ...stepComponents,
  Diagram,
  Box,
  Arrow,
  Cells,
  Node,
  Edge,
  Label,
  Group,
  Callout,
};
