import { createContext, useContext, useLayoutEffect } from 'react';
import type { ReactNode } from 'react';

export interface ReaderCtx {
  /** 0 = intro, 1..N = steps */
  current: number;
  setDiagram(el: ReactNode | null): void;
}

export const ReaderContext = createContext<ReaderCtx>({ current: 0, setDiagram: () => {} });

export function Intro({ children }: { children?: ReactNode }) {
  const { current, setDiagram } = useContext(ReaderContext);
  const active = current === 0;
  useLayoutEffect(() => {
    if (active) setDiagram(null);
  }, [active, setDiagram]);
  return active ? <div className="lesson-intro">{children}</div> : null;
}

export function Step({
  index,
  hasDiagram,
  children,
}: {
  index: string;
  title: string;
  hasDiagram: string;
  children?: ReactNode;
}) {
  const { current, setDiagram } = useContext(ReaderContext);
  const active = current === Number(index);
  useLayoutEffect(() => {
    if (active && hasDiagram !== 'true') setDiagram(null);
  }, [active, hasDiagram, setDiagram]);
  return active ? <>{children}</> : null;
}

/**
 * Hands its diagram to the reader's persistent stage. Only mounted while its Step is current.
 * Runs on mount only: re-sending on every render would loop (new element identities each render).
 */
export function StepDiagram({ children }: { children?: ReactNode }) {
  const { setDiagram } = useContext(ReaderContext);
  useLayoutEffect(() => {
    setDiagram(children ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return null;
}

export function StepBody({ children }: { children?: ReactNode }) {
  return <div className="step-body">{children}</div>;
}

/** Metadata for the reader (read at build time by the content index); renders nothing. */
export function StepMeta(_props: { short?: string; kind?: string }) {
  return null;
}

export const stepComponents = { Intro, Step, StepDiagram, StepBody, StepMeta };
