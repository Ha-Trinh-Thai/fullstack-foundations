import s from './InlineCode.module.css';

const CODE = /`([^`]+)`/;

/** Plain text in which `words in backticks` are shown as inline code. */
export function InlineCode({ text }: { text: string }) {
  // Splitting on a pattern with one group puts the code words at the odd places.
  return (
    <>
      {text.split(CODE).map((part, i) =>
        i % 2 ? (
          <code key={i} className={s.code}>
            {part}
          </code>
        ) : (
          part
        ),
      )}
    </>
  );
}

/** The same text without its backticks, for an accessible name. */
export const plainText = (text: string) => text.replace(new RegExp(CODE, 'g'), '$1');
