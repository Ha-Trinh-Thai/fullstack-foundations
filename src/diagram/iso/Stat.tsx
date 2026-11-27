import { useLayoutEffect, useState } from 'react';
import { animate, MotionGlobalConfig } from 'motion/react';
import { Icon, type IconName } from '../../ui/Icon';
import { useScene } from './registry';
import s from './iso.module.css';

export interface StatProps {
  id: string;
  label: string;
  value: string | number;
  /** Optional small icon beside the label. */
  icon?: IconName;
}

/** Seconds the number takes to count to a new value. */
export const COUNT_DURATION = 0.35;

export interface LeadingNumber {
  prefix: string;
  n: number;
  suffix: string;
  decimals: number;
  commas: boolean;
}

const LEADING = /^([^\d.,-]*)(-?\d[\d,]*(?:\.\d+)?)(.*)$/s;

/** Splits "103 ms" / "2,400" / "30%" into prefix, number, suffix and its format; null when not numeric. */
export function parseLeadingNumber(text: string): LeadingNumber | null {
  const m = LEADING.exec(text);
  if (!m) return null;
  const n = Number(m[2].replace(/,/g, ''));
  if (!Number.isFinite(n)) return null;
  const dot = m[2].indexOf('.');
  return { prefix: m[1], n, suffix: m[3], decimals: dot < 0 ? 0 : m[2].length - dot - 1, commas: m[2].includes(',') };
}

/** Formats `n` with the prefix, suffix, decimals and thousands separators of `like`. */
export function formatLike(like: LeadingNumber, n: number): string {
  const body = like.commas
    ? n.toLocaleString('en-US', { minimumFractionDigits: like.decimals, maximumFractionDigits: like.decimals })
    : n.toFixed(like.decimals);
  return like.prefix + body + like.suffix;
}

/** Both ends numeric with the same unit, so a count between them reads naturally. */
function tweenable(from: string, to: string) {
  const a = parseLeadingNumber(from);
  const b = parseLeadingNumber(to);
  return a && b && a.prefix === b.prefix && a.suffix === b.suffix && a.n !== b.n ? { a, b } : null;
}

/** Shows `value`, counting up from the previous value when it changes (unless `still`). */
function Value({ value, from, still }: { value: string; from: string; still: boolean }) {
  const [text, setText] = useState<string | null>(null);

  useLayoutEffect(() => {
    const pair = still || MotionGlobalConfig.skipAnimations ? null : tweenable(from, value);
    if (!pair) {
      setText(null);
      return;
    }
    const { a, b } = pair;
    setText(formatLike(b, a.n));
    const controls = animate(a.n, b.n, {
      duration: COUNT_DURATION,
      ease: 'easeOut',
      onUpdate: (v) => setText(formatLike(b, v)),
      onComplete: () => setText(null),
    });
    return () => controls.stop();
  }, [value, from, still]);

  if (text === null || text === value) return <>{value}</>;
  // The tween is hidden from assistive tech; the final value is announced instead.
  return (
    <>
      <span aria-hidden="true">{text}</span>
      <span className={s.srOnly}>{value}</span>
    </>
  );
}

/** A number card in the row above the scene; flashes when its value changed since the previous scene. */
export function Stat({ id, label, value, icon }: StatProps) {
  const scene = useScene();
  const changed = !!scene?.changed.has(id);
  const text = String(value);
  // Held here, not in Value: the flash key below remounts the card, but not this component.
  const [prev, setPrev] = useState({ value: text, from: text });
  if (prev.value !== text) setPrev({ value: text, from: prev.value });
  // A new key restarts the CSS flash: on each new value, and again on Replay (epoch).
  return (
    <div
      key={changed ? `${scene!.epoch}:${value}` : 'same'}
      data-stat={id}
      data-changed={changed ? 'true' : undefined}
      className={s.stat}
    >
      <dt>
        {icon && <Icon name={icon} size={12} />}
        {label}
      </dt>
      <dd>
        <Value value={text} from={prev.value === text ? prev.from : text} still={!!scene?.reduced || !!scene?.snapping} />
      </dd>
    </div>
  );
}
Stat.layer = 'html' as const;
