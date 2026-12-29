import { expect, it } from 'vitest';
import { buildNumberHtml, emphasizeFigures } from './number-view';

it.each([
  { name: 'a percent', text: '4,75%', expected: '4,75<span class="unit">%</span>' },
  { name: 'a yearly percent', text: '4,75%/năm', expected: '4,75<span class="unit">%/năm</span>' },
  { name: 'a negative amount with a unit', text: '−9,4 triệu', expected: '−9,4<span class="unit"> triệu</span>' },
  { name: 'a number without a unit', text: '100.000', expected: '100.000' },
  { name: 'a missing value', text: 'n/a', expected: 'n/a' },
])('splits the unit off $name', ({ text, expected }) => {
  expect(buildNumberHtml(text)).toBe(expected);
});

it.each([
  { name: 'an amount in triệu', text: 'Bạn nhận 108,0 triệu.', expected: 'Bạn nhận <b class="figure">108,0 triệu</b>.' },
  { name: 'an amount per month', text: 'gửi 5,0 triệu/tháng', expected: 'gửi <b class="figure">5,0 triệu</b>/tháng' },
  { name: 'a yearly rate', text: 'giới hạn 4,75%/năm theo', expected: 'giới hạn <b class="figure">4,75%/năm</b> theo' },
  { name: 'an amount in triệu đồng', text: 'đến 350 triệu đồng mỗi', expected: 'đến <b class="figure">350 triệu đồng</b> mỗi' },
  { name: 'no months, days or document numbers', text: 'tháng 13, ngày 760, 2 tháng, Nghị định 19/2019/NĐ-CP', expected: 'tháng 13, ngày 760, 2 tháng, Nghị định 19/2019/NĐ-CP' },
])('emphasizes $name', ({ text, expected }) => {
  expect(emphasizeFigures(text)).toBe(expected);
});
