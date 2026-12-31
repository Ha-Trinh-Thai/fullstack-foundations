import type { ComponentProps } from 'react';
import type { Flow } from '../diagram/flow/Flow';

/** The props of one practice `<Flow>`; it needs an accessible label, and the page decides on looping. */
export type FlowSpec = Omit<ComponentProps<typeof Flow>, 'loop'> & { label: string };

export interface Option {
  id: string;
  text: string;
  correct: boolean;
  why: string;
  flow: FlowSpec;
}

export interface Scenario {
  id: string;
  title: string;
  situation: string;
  question: string;
  problem: FlowSpec;
  options: Option[];
  explainSimply: string;
  costs: string;
  lesson: { track: string; slug: string };
  /** Id of the box that must recover. Only the content test uses it; no page reads it. */
  bottleneck: string;
}

export interface Story {
  id: string;
  title: string;
  /** Shown on the story card and above the story title, e.g. "DevOps". */
  topic: string;
  summary: string;
  intro: string;
  color: string;
  scenarios: Scenario[];
}
