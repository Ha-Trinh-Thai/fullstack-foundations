import type { ReactNode } from 'react';
import s from './iso.module.css';

export type NoteCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface NoteProps {
  title?: string;
  /** Ignored: notes sit under the scene. Still accepted so existing MDX keeps working. */
  corner?: NoteCorner;
  children?: ReactNode;
}

/** A small card in the footer strip under the scene. */
export function Note({ title, children }: NoteProps) {
  return (
    <aside data-note className={s.note}>
      {title && <p className={s.noteTitle}>{title}</p>}
      <div className={s.noteBody}>{children}</div>
    </aside>
  );
}
Note.layer = 'html' as const;
