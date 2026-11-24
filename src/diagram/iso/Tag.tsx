import { Children, useRef, type ReactNode } from 'react';
import { motion, useIsPresent } from 'motion/react';
import { warnOnce } from '../geometry';
import { project, type Footprint } from './geometry';
import { ENTER, EXIT, useLive, useSceneValues, type SceneValues } from './registry';
import s from './iso.module.css';

export type TagTone = 'plain' | 'hot' | 'down' | 'good';

export interface TagProps {
  /** Id of the piece the tag floats above. */
  for: string;
  tone?: TagTone;
  children?: ReactNode;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
/** Pixels between the top face centre and the pill's centre. */
const LIFT = 18;
const PILL_H = 18;

/** Rough pill width from the text; jsdom and SSR cannot measure, and labels are short. */
function pillWidth(children: ReactNode) {
  const text = Children.toArray(children)
    .filter((c) => typeof c === 'string' || typeof c === 'number')
    .join('');
  return Math.max(28, text.length * 7 + 14);
}

/** A small pill floating above a piece, e.g. a load figure; follows the piece as it moves. */
export function Tag({ for: target, tone = 'plain', children }: TagProps) {
  const v = useSceneValues(target);
  const present = useIsPresent();
  // While the tag itself is exiting, keep the last values seen so it fades instead of vanishing.
  const last = useRef<SceneValues>();
  if (v) last.current = v;
  const live = v ?? (present ? undefined : last.current);
  if (!live) {
    if (present) warnOnce(`<Tag for="${target}">: unknown id "${target}"`);
    return null;
  }
  return (
    <Pill v={live} target={target} tone={tone}>
      {children}
    </Pill>
  );
}
Tag.layer = 'overlay' as const;

function Pill({ v, target, tone, children }: { v: SceneValues; target: string; tone: TagTone; children?: ReactNode }) {
  const at = (f: Footprint) => project(f.x + f.w / 2, f.y + f.d / 2, f.z + f.h);
  const x = useLive(v, (f) => r1(at(f).sx));
  const y = useLive(v, (f) => r1(at(f).sy - LIFT));
  const w = pillWidth(children);
  return (
    <motion.g data-tag={target} data-tone={tone} className={s.tag} style={{ x, y }}>
      <motion.g
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, transition: ENTER }}
        exit={{ scale: 0.6, opacity: 0, transition: EXIT }}
      >
        <rect x={-w / 2} y={-PILL_H / 2} width={w} height={PILL_H} rx={PILL_H / 2} />
        <text textAnchor="middle" dominantBaseline="central">
          {children}
        </text>
      </motion.g>
    </motion.g>
  );
}
