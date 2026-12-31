import type { FlowEdge, FlowHop, FlowNode, FlowZone } from '../src/diagram/flow/Flow';

export interface FlowLayoutInput {
  /** Canvas size in grid units (defaults: 24 by 12). */
  w?: number;
  h?: number;
  nodes: FlowNode[];
  edges?: FlowEdge[];
  zones?: FlowZone[];
  hops: FlowHop[];
}

/** Every layout problem of one flow, worded as `npm run check:flows` prints it. */
export function checkFlowLayout(flow: FlowLayoutInput): string[];
/** True for messages that do not fail the check. */
export function isWarning(message: string): boolean;
