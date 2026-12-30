import { describe, expect, it } from 'vitest';
import { describeFieldError } from './field-limits';

const members = { min: 3, max: 60, isWholeNumber: true };
const bid = { min: 0, max: 0.5, isWholeNumber: false };
const fee = { min: 0, isWholeNumber: false };

describe('describeFieldError', () => {
  it.each([
    { text: '3', limits: members, expected: null },
    { text: '60', limits: members, expected: null },
    { text: '2', limits: members, expected: 'Nhập số nguyên từ 3 đến 60' },
    { text: '61', limits: members, expected: 'Nhập số nguyên từ 3 đến 60' },
    { text: '25.5', limits: members, expected: 'Nhập số nguyên từ 3 đến 60' },
    { text: '', limits: members, expected: 'Nhập số nguyên từ 3 đến 60' },
    { text: '0.5', limits: bid, expected: null },
    { text: '0.6', limits: bid, expected: 'Nhập số từ 0 đến 0,5' },
    { text: '1000', limits: fee, expected: null },
    { text: '-1', limits: fee, expected: 'Nhập số từ 0 trở lên' },
  ])('"$text" gives $expected', ({ text, limits, expected }) => {
    expect(describeFieldError(text, limits)).toBe(expected);
  });
});
