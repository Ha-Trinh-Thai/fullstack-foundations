import { stepComponents } from '../lesson/StepContext';
import { Arrow, Box, Cells, Diagram, Edge, Flow, Group, Label, Node } from '../diagram';
import { Block, Crowd, Cubes, Link, Note, Scene, Stat, Tag, Tiles, Zone } from '../diagram/iso';
import { Callout } from './Callout';
import { Demo } from './Demo';

/** Available in every lesson without imports. */
export const mdxComponents = {
  ...stepComponents,
  Diagram,
  Flow,
  Box,
  Arrow,
  Cells,
  Node,
  Edge,
  Label,
  Group,
  Callout,
  Demo,
  Scene,
  Block,
  Cubes,
  Crowd,
  Tiles,
  Zone,
  Link,
  Tag,
  Note,
  Stat,
};
