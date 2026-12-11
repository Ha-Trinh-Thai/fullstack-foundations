import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import index from 'virtual:content-index';
import { searchLessons } from './lessonSearch';
import s from './Layout.module.css';

const isTyping = (el: Element | null) =>
  !!el && (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || (el as HTMLElement).isContentEditable);

/** Top-bar search over lesson and module titles; results read "Module - Lesson". */
export function Search() {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const listId = useId();
  const hits = useMemo(() => searchLessons(index, query), [query]);
  const showList = open && query.trim() !== '';

  // Keep the highlighted result visible when arrows move it past the scrolled part of the list.
  useEffect(() => {
    if (active < 0) return;
    document.getElementById(`${listId}-${active}`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, listId]);

  // "/" jumps to the search box from anywhere except a text field.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.altKey || e.ctrlKey || e.metaKey || isTyping(document.activeElement)) return;
      e.preventDefault();
      input.current?.focus();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const go = (to: string) => {
    navigate(to);
    setQuery('');
    setOpen(false);
    setActive(-1);
    input.current?.blur();
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' && hits.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % hits.length);
    } else if (e.key === 'ArrowUp' && hits.length) {
      e.preventDefault();
      setActive((a) => (a <= 0 ? hits.length - 1 : a - 1));
    } else if (e.key === 'Enter' && hits.length) {
      e.preventDefault();
      go(hits[Math.max(active, 0)].to);
    } else if (e.key === 'Escape') {
      // Handled here, so an open drawer behind the search stays open.
      if (showList) e.preventDefault();
      setOpen(false);
      setActive(-1);
    }
  };

  return (
    <div className={s.search}>
      <input
        ref={input}
        type="search"
        className={s.searchInput}
        placeholder="Search lessons  /"
        role="combobox"
        aria-label="Search lessons"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(-1);
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={onKeyDown}
      />
      {showList && (
        <ul id={listId} role="listbox" aria-label="Search results" className={s.searchList}>
          {hits.length === 0 ? (
            <li className={s.searchEmpty}>No matches</li>
          ) : (
            hits.map((h, i) => (
              <li
                key={h.to}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === active}
                data-status={h.status}
                className={s.searchItem}
                // mousedown, not click: the input's blur would close the list first.
                onMouseDown={(e) => {
                  e.preventDefault();
                  go(h.to);
                }}
                onMouseEnter={() => setActive(i)}
              >
                {h.label}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
