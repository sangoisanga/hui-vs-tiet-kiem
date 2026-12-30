import { describe, expect, it } from 'vitest';
import { renderMathInText, toTexNumber } from './math';

describe('toTexNumber', () => {
  it.each([
    { shown: '5,0', tex: '5{,}0' },
    { shown: '−9,9', tex: '-9{,}9' },
    { shown: '1.200,5', tex: '1.200{,}5' },
  ])('writes $shown as $tex', ({ shown, tex }) => {
    expect(toTexNumber(shown)).toBe(tex);
  });
});

describe('renderMathInText', () => {
  it('renders each $...$ part with KaTeX and keeps the other words', () => {
    const html = renderMathInText('Lãi $a \\times b$ và $c$.');
    expect(html.match(/class="katex"/g)).toHaveLength(2);
    expect(html).toMatch(/^Lãi <span class="katex">/);
    expect(html).not.toContain('$');
  });

  it('keeps each Vietnamese letter whole, without a separate accent part', () => {
    const html = renderMathInText('$\\text{số tiền, lãi suất, mức hụi, Ở ĐÂY}$');
    expect(html).not.toContain('accent');
    expect(html).toContain('tiền');
  });

  it('keeps text without math unchanged', () => {
    expect(renderMathInText('1 khoản gửi')).toBe('1 khoản gửi');
  });
});
