import { Children, useRef, type ReactNode } from 'react';
import { motion, useIsPresent } from 'motion/react';
import { warnOnce } from '../geometry';
import { project, type Bounds, type Footprint } from './geometry';
import { EXIT, TAG_ENTER, useLive, useScene, useSceneValues, type SceneValues } from './registry';
import { Icon, type IconName } from '../../ui/Icon';
import s from './iso.module.css';

export type TagTone = 'plain' | 'hot' | 'down' | 'good';

export interface TagProps {
  /** Id of the piece the tag floats above. */
  for: string;
  tone?: TagTone;
  /** Icon name (see ui/Icon), drawn before the text. */
  icon?: IconName;
  /** 0..1 (clamped): a small bar after the text. */
  meter?: number;
  children?: ReactNode;
}

const r1 = (n: number) => Math.round(n * 10) / 10;
/** Pixels between the top face centre and the pill's centre. */
const LIFT = 18;
const PILL_H = 18;

const PAD = 8;
const GLYPH = 7;
const ICON = 12;
const GAP = 4;
const METER_W = 22;
const METER_H = 5;
const clamp01 = (n: number) => (Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0);

/** Rough pill layout from the text; jsdom and SSR cannot measure, and labels are short. */
function layout(children: ReactNode, icon?: string, meter?: number) {
  const text = Children.toArray(children)
    .filter((c) => typeof c === 'string' || typeof c === 'number')
    .join('');
  const textW = text.length * GLYPH;
  const iconW = icon ? ICON + GAP : 0;
  const meterW = meter === undefined ? 0 : METER_W + (text ? GAP + 2 : 0);
  const inner = iconW + textW + meterW;
  const w = Math.max(28, inner + PAD * 2);
  const left = -inner / 2;
  return { w, iconX: left, textX: left + iconW, meterX: left + iconW + textW + (text ? GAP + 2 : 0), hasText: text !== '' };
}

/** Centre of the pill (`w` px wide) over a piece, which may ask for another place than its middle. */
function pillAt(f: Footprint, w: number, place = f.tag) {
  const p = project(f.x + (place?.dx ?? f.w / 2), f.y + f.d / 2, f.z + f.h);
  const shift = place ? Math.max(0, w / 2 - place.right) : 0;
  return { sx: p.sx - shift, sy: p.sy - LIFT - (place?.lift ?? 0) };
}

/** Screen box of the pill, so the Scene can frame it. */
export function tagBounds({ children, icon, meter }: TagProps, f: Footprint): Bounds {
  const { w } = layout(children, icon, meter);
  const { sx, sy } = pillAt(f, w);
  return { minX: sx - w / 2, maxX: sx + w / 2, minY: sy - PILL_H / 2, maxY: sy + PILL_H / 2 };
}

/** A small pill floating above a piece, e.g. a load figure; follows the piece as it moves. */
export function Tag({ for: target, tone = 'plain', icon, meter, children }: TagProps) {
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
    <Pill v={live} target={target} tone={tone} icon={icon} meter={meter}>
      {children}
    </Pill>
  );
}
Tag.layer = 'overlay' as const;

function Pill({
  v,
  target,
  tone,
  icon,
  meter,
  children,
}: {
  v: SceneValues;
  target: string;
  tone: TagTone;
  icon?: IconName;
  meter?: number;
  children?: ReactNode;
}) {
  // A piece may ask for its tag elsewhere (a row of tiles: over its first tile, clear of the pins).
  // Once the piece is gone, the leaving tag stays where it was.
  const footprint = useScene()?.targets.get(target);
  const lastPlace = useRef(footprint?.tag);
  if (footprint) lastPlace.current = footprint.tag;
  const place = lastPlace.current;
  const m = meter === undefined ? undefined : clamp01(meter);
  const L = layout(children, icon, m);
  const w = L.w;
  const x = useLive(v, (f) => r1(pillAt(f, w, place).sx));
  const y = useLive(v, (f) => r1(pillAt(f, w, place).sy));
  return (
    <motion.g data-tag={target} data-tone={tone} className={s.tag} style={{ x, y }}>
      <motion.g
        initial={{ scale: 0, opacity: 0 }}
        animate={{ scale: 1, opacity: 1, transition: TAG_ENTER }}
        exit={{ scale: 0.6, opacity: 0, transition: EXIT }}
      >
        <rect className={s.tagPill} x={-w / 2} y={-PILL_H / 2} width={w} height={PILL_H} rx={PILL_H / 2} />
        {icon && (
          <g data-tag-icon transform={`translate(${r1(L.iconX)} ${-ICON / 2})`}>
            <Icon name={icon} size={ICON} />
          </g>
        )}
        {Children.count(children) > 0 && (
          <text x={r1(L.textX)} textAnchor="start" dominantBaseline="central">
            {children}
          </text>
        )}
        {m !== undefined && (
          <g data-tag-meter transform={`translate(${r1(L.meterX)} ${-METER_H / 2})`}>
            <title>{`${Math.round(m * 100)}%`}</title>
            <rect data-tag-meter-track className={s.tagMeterTrack} width={METER_W} height={METER_H} rx={METER_H / 2} />
            <rect data-tag-meter-fill className={s.tagMeterFill} width={r1(METER_W * m)} height={METER_H} rx={METER_H / 2} />
          </g>
        )}
      </motion.g>
    </motion.g>
  );
}
