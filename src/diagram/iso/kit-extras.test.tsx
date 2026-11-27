import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Block, Link, Scene } from '.';
import { ROLE_ICON, type BlockVariant } from './Block';

const items = (c: HTMLElement) => [...c.querySelectorAll('[data-legend] li')].map((li) => li.textContent);

describe('link kinds and legend', () => {
  it('lists exactly the kinds used by packet links, in fixed order', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link from="b" to="a" kind="response" packets />
        <Link from="a" to="b" kind="request" packets id="req" />
        <Link from="a" to="b" kind="data" id="quiet" />
      </Scene>,
    );
    expect(items(container)).toEqual(['request', 'response']);
  });

  it('has no legend without packets', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link from="a" to="b" />
      </Scene>,
    );
    expect(container.querySelector('[data-legend]')).toBeNull();
  });

  it('defaults link kind to request and exposes it', () => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} />
        <Block id="b" x={6} y={0} />
        <Link from="a" to="b" id="l" packets />
        <Link from="b" to="a" id="h" kind="handshake" />
      </Scene>,
    );
    expect(container.querySelector('[data-id="l"]')?.getAttribute('data-kind')).toBe('request');
    expect(container.querySelector('[data-id="h"]')?.getAttribute('data-kind')).toBe('handshake');
  });
});

describe('block icons (Lucide, on the top face)', () => {
  // client / phone / browser / person are drawings on a slab now (drawings.test.tsx).
  const variants: BlockVariant[] = ['cdn', 'gateway', 'worker', 'bucket', 'lock', 'dns'];
  it.each(variants)('%s renders its top-face icon', (variant) => {
    const { container } = render(
      <Scene label="s">
        <Block id="a" x={0} y={0} variant={variant} />
      </Scene>,
    );
    const block = container.querySelector('[data-id="a"]');
    expect(block?.getAttribute('data-variant')).toBe(variant);
    const icon = block?.querySelector(`[data-icon="${ROLE_ICON[variant]}"]`);
    expect(icon?.getAttribute('transform')).toMatch(/^matrix\(/);
  });
});
