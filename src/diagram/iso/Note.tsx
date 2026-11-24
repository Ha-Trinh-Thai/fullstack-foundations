import type { ReactNode } from 'react';
import s from './iso.module.css';

export type NoteCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface NoteProps {
  title?: string;
  corner?: NoteCorner;
  children?: ReactNode;
}

/** A small card pinned over a corner of the scene (below it on narrow screens). */
export function Note({ title, corner = 'bottom-right', children }: NoteProps) {
  return (
    <aside data-note data-corner={corner} className={s.note}>
      {title && <p className={s.noteTitle}>{title}</p>}
      <div className={s.noteBody}>{children}</div>
    </aside>
  );
}
Note.layer = 'html' as const;
