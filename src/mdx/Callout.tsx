import type { ReactNode } from 'react';
import s from './Callout.module.css';

export type CalloutKind = 'cost' | 'watch-out' | 'rule' | 'insight' | 'remember' | 'in-real-life';

export const CALLOUT_TITLES: Record<CalloutKind, string> = {
  cost: 'Cost',
  'watch-out': 'Watch out',
  rule: 'Rule of thumb',
  insight: 'Insight',
  remember: 'Remember',
  'in-real-life': 'In real life',
};

export function Callout({ kind, title, children }: { kind: CalloutKind; title?: string; children?: ReactNode }) {
  let k = kind;
  if (!(k in CALLOUT_TITLES)) {
    console.warn(`<Callout kind="${kind}">: unknown kind, using "insight"`);
    k = 'insight';
  }
  return (
    <aside role="note" className={s.callout} data-kind={k} style={{ '--c': `var(--callout-${k})` } as React.CSSProperties}>
      <div className={s.title}>{title ?? CALLOUT_TITLES[k]}</div>
      <div className={s.body}>{children}</div>
    </aside>
  );
}
