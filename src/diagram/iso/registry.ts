import { createContext, useContext } from 'react';
import { useTransform, type MotionValue, type Transition } from 'motion/react';
import { warnOnce } from '../geometry';
import type { Footprint } from './geometry';

/** Paint layers inside a Scene, back to front. 'html' pieces (Stat, Note) render outside the svg. */
export type IsoLayer = 'floor' | 'links' | 'pieces' | 'overlay' | 'html';

/**
 * Static descriptor on a piece component, like the flat kit's `sizeOf`:
 * `iso` turns props into the piece's target footprint (null = takes no space),
 * `layer` picks where it paints (default 'pieces').
 */
export type IsoPiece<P = never> = {
  iso?: (props: P) => Footprint | null;
  layer?: IsoLayer;
};

/** One live Motion value per footprint field; Scene springs them to each step's target. */
export type SceneValues = { [K in Exclude<keyof Footprint, 'tag'>]: MotionValue<number> };

export interface SceneState {
  /** Live values by id. Kept while a removed piece is still exiting. */
  values: Map<string, SceneValues>;
  /** This step's target footprints by id (pieces that are leaving are absent). */
  targets: Map<string, Footprint>;
  /** False while paused (flowing dots stop). */
  playing: boolean;
  /** Bumped by each Replay (a changed stat flashes again). */
  epoch: number;
  /**
   * True for the one frame Replay shows the previous scene: pieces mount without enter motion,
   * nested AnimatePresence included (`initial={!snapping}`).
   */
  snapping: boolean;
  /** Stat ids whose value differs from the previous scene (none on the first scene). */
  changed: ReadonlySet<string>;
  /** The reader prefers reduced motion. */
  reduced: boolean;
  /** Pattern id for hatched faces. */
  hatchId: string;
}

/** Same id, new place/size: a calm spring with little overshoot. */
export const MOVE: Transition = { type: 'spring', visualDuration: 0.6, bounce: 0.15 };
/** New piece dropping in: bouncier, slightly after the moves. */
export const ENTER: Transition = { type: 'spring', visualDuration: 0.5, bounce: 0.4, delay: 0.3 };
/** Tag pill: pops in after the other arrivals, a little springier. */
export const TAG_ENTER: Transition = { type: 'spring', visualDuration: 0.45, bounce: 0.5, delay: 0.45 };
/** Leaving piece: fade and lift. */
export const EXIT: Transition = { duration: 0.25, ease: 'easeIn' };

export const SceneContext = createContext<SceneState | null>(null);

export const useScene = () => useContext(SceneContext);

/** Live values for a piece id, or undefined outside a Scene / for an unknown id. */
export function useSceneValues(id: string): SceneValues | undefined {
  return useContext(SceneContext)?.values.get(id);
}

/**
 * Live values for a piece's own id. Scene registers only its direct children (and pieces in helper
 * fragments), so a piece wrapped in a custom component, or used outside a Scene, has none: it
 * warns once and the caller renders nothing.
 */
export function usePieceValues(kind: string, id: string): SceneValues | undefined {
  const v = useSceneValues(id);
  if (!v) warnOnce(`<${kind} id="${id}">: not registered; it must be a direct child of <Scene> (or inside a helper fragment)`);
  return v;
}

/**
 * A Motion value derived from a piece's live footprint, recomputed every frame while it moves.
 * Pieces use it for their own shapes; Link/Tag use it on another piece's values to follow it.
 */
export function useLive<T>(v: SceneValues, fn: (f: Footprint) => T): MotionValue<T> {
  return useTransform([v.x, v.y, v.z, v.w, v.d, v.h], ([x, y, z, w, d, h]: number[]) => fn({ x, y, z, w, d, h }));
}
