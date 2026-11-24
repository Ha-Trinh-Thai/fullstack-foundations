import type { CSSProperties } from 'react';
export const accent = (color: string) => ({ '--accent': `var(--track-${color}, var(--text))` }) as CSSProperties;
export const moduleNum = (i: number) => String(i + 1).padStart(2, '0');
