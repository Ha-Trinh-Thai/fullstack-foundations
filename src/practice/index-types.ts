/** What the home page, sidebar and breadcrumb know about a story, without loading it. */
export interface StorySummary {
  id: string;
  title: string;
  /** Shown on the story card and above the story title, e.g. "DevOps". */
  topic: string;
  summary: string;
  intro: string;
  color: string;
  scenarios: { id: string; title: string }[];
}
