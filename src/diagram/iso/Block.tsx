import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { motion, useMotionValueEvent, type MotionValue } from 'motion/react';
import { Icon, type IconName } from '../../ui/Icon';
import { DEVICE_VARIANTS, DRAWINGS, type DeviceVariant } from './drawings';
import { C, project, roundedTop, softSides, type Bounds, type Footprint } from './geometry';
import { ENTER, EXIT, useLive, useScene, usePieceValues, type SceneValues } from './registry';
import s from './iso.module.css';

export type BlockVariant = 'plain' | 'hatched' | 'server' | 'db' | 'cache' | 'queue'
  | 'client'
  | 'phone'
  | 'browser'
  | 'cdn'
  | 'gateway'
  | 'worker'
  | 'bucket'
  | 'lock'
  | 'dns'
  /** A small figure standing on a platform slab (the same drawing as a Crowd member). */
  | 'person'
  /** A low, wide slab that devices stand on (default `h` 0.3). */
  | 'platform';
/** `active` and `done` mark the current and the visited/settled node in algorithm scenes. */
export type BlockStatus = 'normal' | 'hot' | 'down' | 'active' | 'done';

export interface BlockProps {
  id: string;
  x: number;
  y: number;
  z?: number;
  w?: number;
  d?: number;
  h?: number;
  label?: string;
  variant?: BlockVariant;
  status?: BlockStatus;
  /** `front` puts the label on the front faces (as with an icon) for any block, e.g. under a pile on the top face. */
  labelAt?: 'top' | 'front';
}


/** Corner radius of a soft cube's top face, in floor units (clamped for small blocks). */
export const CUBE_RADIUS = 0.3;
/** A block's top face must be at least this many units on both sides to carry an icon. */
export const ICON_MIN_SIDE = 1.5;
/** Icon edge length on the top face, in floor units: this share of the shorter side, capped. */
export const ICON_SHARE = 0.5;
export const ICON_MAX = 1.2;
/** Label font size in px (keep in step with `.label` in iso.module.css). */
export const LABEL_FONT = 12;
/** With an icon, the label's centre sits this far below the front top corner (at most mid-height). */
export const LABEL_GAP = LABEL_FONT / 2 + 3;
/** The plate behind a label: padding around the text, corner radius (px). */
export const PLATE_PAD_X = 4;
export const PLATE_PAD_Y = 2;
export const PLATE_RADIUS = 4;
/** JetBrains Mono advances 0.6 em per character. */
const MONO_ADVANCE = 0.6;
/** Default slab height for `variant="platform"`. */
export const PLATFORM_H = 0.3;

/** Fill per variant (CSS custom properties defined in tokens.css for both themes). */
export const ROLE_FILL: Record<BlockVariant, string> = {
  plain: 'var(--role-plain)',
  hatched: 'var(--role-plain)',
  server: 'var(--role-server)',
  db: 'var(--role-db)',
  cache: 'var(--role-cache)',
  queue: 'var(--role-queue)',
  client: 'var(--role-client)',
  phone: 'var(--role-client)',
  browser: 'var(--role-client)',
  cdn: 'var(--role-cdn)',
  gateway: 'var(--role-gateway)',
  worker: 'var(--role-worker)',
  bucket: 'var(--role-bucket)',
  lock: 'var(--role-lock)',
  dns: 'var(--role-dns)',
  person: 'var(--role-client)',
  platform: 'var(--role-platform)',
};

/** Lucide icon drawn flat on the top face (device variants are drawings instead). */
export const ROLE_ICON: Partial<Record<BlockVariant, IconName>> = {
  server: 'server',
  db: 'database',
  cache: 'zap',
  queue: 'list',
  cdn: 'globe',
  gateway: 'door-open',
  worker: 'cog',
  bucket: 'archive',
  lock: 'lock',
  dns: 'network',
};

const r1 = (n: number) => Math.round(n * 10) / 10;
const r3 = (n: number) => Math.round(n * 1000) / 1000;

function cylinder(f: Footprint) {
  const r = Math.min(f.w, f.d) / 2;
  const rx = r * Math.SQRT2 * project(1, 0).sx;
  const ry = r * Math.SQRT2 * project(1, 0).sy;
  const base = project(f.x + f.w / 2, f.y + f.d / 2, f.z);
  const top = project(f.x + f.w / 2, f.y + f.d / 2, f.z + f.h);
  const [L, R] = [r1(base.sx - rx), r1(base.sx + rx)];
  const [a, b] = [r1(rx), r1(ry)];
  return {
    body: `M${L} ${r1(top.sy)} L${L} ${r1(base.sy)} A${a} ${b} 0 0 0 ${R} ${r1(base.sy)} L${R} ${r1(top.sy)} Z`,
    lid: `M${L} ${r1(top.sy)} A${a} ${b} 0 1 0 ${R} ${r1(top.sy)} A${a} ${b} 0 1 0 ${L} ${r1(top.sy)} Z`,
  };
}

/**
 * SVG matrix laying a 24 x 24 icon flat on the top face, centred: icon x runs along floor +x,
 * icon y along floor +y (so it reads unmirrored, turned with the floor).
 */
export function topIconMatrix(f: Footprint): string {
  const size = Math.min(ICON_MAX, Math.min(f.w, f.d) * ICON_SHARE);
  const k = size / 24;
  const o = project(f.x + (f.w - size) / 2, f.y + (f.d - size) / 2, f.z + f.h);
  const ex = project(k, 0, 0);
  const ey = project(0, k, 0);
  return `matrix(${r3(ex.sx)} ${r3(ex.sy)} ${r3(ey.sx)} ${r3(ey.sy)} ${r1(o.sx)} ${r1(o.sy)})`;
}

/** Device variants are drawn standing on a platform slab instead of carrying a top-face icon. */
export const isDevice = (v: BlockVariant): v is DeviceVariant => (DEVICE_VARIANTS as readonly string[]).includes(v);

/** The platform slab under a device: the bottom of the block's own footprint. */
export const deviceSlab = (f: Footprint): Footprint => ({ ...f, h: Math.min(PLATFORM_H, f.h * 0.3) });
/** The room above the slab the device drawing fills. */
export const deviceRoom = (f: Footprint): Footprint => {
  const slab = deviceSlab(f).h;
  return { ...f, z: f.z + slab, h: f.h - slab };
};

const same = (f: Footprint) => f;

function Faces({ v, hatched, shape = same }: { v: SceneValues; hatched: boolean; shape?: (f: Footprint) => Footprint }) {
  const scene = useScene();
  const radius = (f: Footprint) => Math.min(CUBE_RADIUS, Math.min(f.w, f.d) / 4);
  const top = useLive(v, (f) => roundedTop(shape(f), radius(f)));
  const left = useLive(v, (f) => softSides(shape(f), radius(f)).left);
  const right = useLive(v, (f) => softSides(shape(f), radius(f)).right);
  return (
    <>
      <motion.path data-face="left" className={`${s.face} ${s.left}`} d={left} />
      <motion.path
        data-face="right"
        className={`${s.face} ${s.right}`}
        d={right}
        style={hatched && scene ? { fill: `url(#${scene.hatchId})` } : undefined}
      />
      <motion.path data-face="top" className={`${s.face} ${s.top}`} d={top} />
    </>
  );
}

/** A device drawing over the slab, redrawn as the block's live footprint moves or resizes. */
function Device({ v, name }: { v: SceneValues; name: DeviceVariant }) {
  // A string key: the transform is rebuilt each render, and an equal string fires no change.
  const live = useLive(v, (f) => JSON.stringify(deviceRoom(f)));
  const [room, setRoom] = useState(() => live.get());
  useMotionValueEvent(live, 'change', setRoom);
  return <>{DRAWINGS[name](JSON.parse(room) as Footprint)}</>;
}

function Cylinder({ v }: { v: SceneValues }) {
  const body = useLive(v, (f) => cylinder(f).body);
  const lid = useLive(v, (f) => cylinder(f).lid);
  return (
    <g data-cylinder>
      <motion.path className={`${s.face} ${s.left}`} d={body} />
      <motion.path className={`${s.face} ${s.top}`} d={lid} />
    </g>
  );
}

/** Keeps an svg attribute in step with a Motion value without re-rendering. */
function useAttr<T extends Element>(name: string, mv: MotionValue<string>) {
  const ref = useRef<T>(null);
  useMotionValueEvent(mv, 'change', (val) => ref.current?.setAttribute(name, val));
  useEffect(() => {
    ref.current?.setAttribute(name, mv.get());
  }, [name, mv]);
  return ref;
}

function TopIcon({ v, name }: { v: SceneValues; name: IconName }) {
  const transform = useLive(v, topIconMatrix);
  const ref = useAttr<SVGGElement>('transform', transform);
  return (
    <g ref={ref} data-icon={name} className={s.topIcon} transform={transform.get()}>
      <Icon name={name} size={24} />
    </g>
  );
}

/**
 * Screen point the label is centred on. Without an icon: the middle of the top face. With one:
 * on the front faces just under the top face's front corner (for a cylinder, the front of its
 * rim), so the bottom outline stays clear of the text.
 */
export function labelAnchor(f: Footprint, front: boolean, round: boolean) {
  if (!front) return project(f.x + f.w / 2, f.y + f.d / 2, f.z + f.h);
  const reach = round ? Math.min(f.w, f.d) / 2 / Math.SQRT2 : 0;
  const p = round
    ? project(f.x + f.w / 2 + reach, f.y + f.d / 2 + reach, f.z + f.h)
    : project(f.x + f.w, f.y + f.d, f.z + f.h);
  return { sx: p.sx, sy: p.sy + Math.min(LABEL_GAP, (f.h * C) / 2) };
}

const plateWidth = (text: string) => text.length * LABEL_FONT * MONO_ADVANCE + PLATE_PAD_X * 2;

function BlockLabel({
  v,
  text,
  front,
  round,
  shape = same,
}: {
  v: SceneValues;
  text: string;
  front: boolean;
  round: boolean;
  shape?: (f: Footprint) => Footprint;
}) {
  const x = useLive(v, (f) => r1(labelAnchor(shape(f), front, round).sx));
  const y = useLive(v, (f) => r1(labelAnchor(shape(f), front, round).sy));
  const width = plateWidth(text);
  const height = LABEL_FONT + PLATE_PAD_Y * 2;
  return (
    <motion.g style={{ x, y }} data-label-at={front ? 'front' : 'top'}>
      {/* A plate in the block's fill: outlines and links under the label never cut the text. */}
      <rect
        data-label-plate
        className={s.labelPlate}
        x={r1(-width / 2)}
        y={-height / 2}
        width={r1(width)}
        height={height}
        rx={PLATE_RADIUS}
      />
      <text className={s.label} textAnchor="middle" dominantBaseline="central">
        {text}
      </text>
    </motion.g>
  );
}

/** The icon on the top face, if the block is big enough for one; the label is then on the front. */
function topIcon({ variant = 'plain', w = 2, d = 2 }: Pick<BlockProps, 'variant' | 'w' | 'd'>): IconName | undefined {
  return !isDevice(variant) && w >= ICON_MIN_SIDE && d >= ICON_MIN_SIDE ? ROLE_ICON[variant] : undefined;
}

/** Screen box of the block's label, so the Scene can frame it; it is often wider than the block. */
export function labelBounds(p: BlockProps, f: Footprint): Bounds | null {
  if (!p.label) return null;
  const device = isDevice(p.variant ?? 'plain');
  const { sx, sy } = labelAnchor(
    device ? deviceSlab(f) : f,
    device || !!topIcon(p) || p.labelAt === 'front',
    p.variant === 'db',
  );
  const w = plateWidth(p.label);
  const h = LABEL_FONT + PLATE_PAD_Y * 2;
  return { minX: sx - w / 2, maxX: sx + w / 2, minY: sy - h / 2, maxY: sy + h / 2 };
}

/**
 * A soft cube (or a cylinder for `db`, a low slab for `platform`) standing on the floor grid,
 * filled by its role. Blocks at least ICON_MIN_SIDE units wide and deep carry a Lucide icon on
 * the top face, and then the label moves to the front. Device variants (`client`, `phone`,
 * `browser`, `person`) are instead one of our drawings standing on a platform slab, at any size,
 * labelled on the slab's front; their footprint (what links and tags attach to) is unchanged.
 */
export function Block({ id, label, variant = 'plain', status = 'normal', w = 2, d = 2, labelAt }: BlockProps) {
  const v = usePieceValues('Block', id);
  if (!v) return null;
  const device = isDevice(variant) ? variant : undefined;
  const icon = topIcon({ variant, w, d });
  return (
    <g
      data-id={id}
      data-variant={variant}
      data-status={status}
      className={s.block}
      style={{ '--block-fill': ROLE_FILL[variant] } as CSSProperties}
    >
      <motion.g
        initial={{ y: -4 * C, opacity: 0 }}
        animate={{ y: 0, opacity: 1, transition: ENTER }}
        exit={{ y: -C, opacity: 0, transition: EXIT }}
      >
        {device ? (
          <>
            <g data-platform>
              <Faces v={v} hatched={false} shape={deviceSlab} />
            </g>
            <Device v={v} name={device} />
          </>
        ) : variant === 'db' ? (
          <Cylinder v={v} />
        ) : (
          <Faces v={v} hatched={variant === 'hatched'} />
        )}
        {icon && <TopIcon v={v} name={icon} />}
        {label && (
          <BlockLabel
            v={v}
            text={label}
            front={!!icon || !!device || labelAt === 'front'}
            round={variant === 'db'}
            shape={device ? deviceSlab : same}
          />
        )}
      </motion.g>
    </g>
  );
}
Block.iso = (p: BlockProps): Footprint => ({
  x: p.x,
  y: p.y,
  z: p.z ?? 0,
  w: p.w ?? 2,
  d: p.d ?? 2,
  h: p.h ?? (p.variant === 'platform' ? PLATFORM_H : 1),
});
