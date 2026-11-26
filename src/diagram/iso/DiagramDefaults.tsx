import { createContext } from 'react';

export type LinkRoute = 'straight' | 'elbow';

/** Looks a whole lesson's scenes share unless a piece says otherwise. */
export interface DiagramDefaults {
  /** How a `<Link>` without its own `route` is drawn. */
  linkRoute: LinkRoute;
}

/** Outside a lesson (tests, docs) links are straight. */
export const DiagramDefaultsContext = createContext<DiagramDefaults>({ linkRoute: 'straight' });

/** System Design draws its boxes-and-arrows with elbow links; trees and graphs elsewhere stay straight. */
export function linkRouteFor(trackId: string): LinkRoute {
  return trackId === 'system-design' ? 'elbow' : 'straight';
}
