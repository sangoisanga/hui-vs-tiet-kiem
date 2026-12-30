import { describe, expect, it } from 'vitest';
import { linearScale, profitBars, profitCurve } from './chart';
import { simulate, simulateSavings, type Outcome, type Params } from './hui';

const params: Params = { members: 25, contribution: 5_000_000, normalBid: 1_000_000, lowBid: 100_000, fee: 0, interestRule: { kind: 'flat', ratePercent: 6 } };
const withParts = (month: number, huiGain: number, interest: number): Outcome => ({ ...simulateSavings(params), scenario: { month, bid: 'normal' }, huiGain, interest, profit: huiGain + interest });

describe('linearScale', () => {
  it('maps the domain ends to the range ends', () => {
    const scale = linearScale([-10, 30], [0, 100]);
    expect(scale(-10)).toBe(0);
    expect(scale(0)).toBe(25);
    expect(scale(30)).toBe(100);
  });

  it('maps a flat domain to the range start', () => {
    expect(linearScale([0, 0], [0, 100])(0)).toBe(0);
  });
});

describe('profitBars', () => {
  it.each([
    { name: 'all positive', parts: [[10, 0], [15, 5]], baseline: 5, zeroX: 0, baselineX: 25 },
    { name: 'all negative', parts: [[-20, 0], [-10, 0]], baseline: -5, zeroX: 100, baselineX: 75 },
    { name: 'mixed', parts: [[-10, 0], [20, 10]], baseline: 10, zeroX: 25, baselineX: 50 },
  ])('$name puts zero and the baseline in place', ({ parts, baseline, zeroX, baselineX }) => {
    const layout = profitBars(parts.map(([gain, interest], i) => withParts(i + 1, gain!, interest!)), baseline, 100);
    expect(layout.zeroX).toBe(zeroX);
    expect(layout.baselineX).toBe(baselineX);
  });

  it('stacks bank interest after a positive hụi gain', () => {
    const [bar] = profitBars([withParts(25, 24, 6)], 0, 100).bars;
    expect(bar!.segments).toEqual([
      { kind: 'hui', x: 0, width: 80 },
      { kind: 'interest', x: 80, width: 20 },
    ]);
    expect(bar!.profitX).toBe(100);
  });

  it('starts bank interest at a negative hụi gain, so it shows how much of the loss it wins back', () => {
    const [bar] = profitBars([withParts(1, -24, 12)], 0, 36).bars;
    const rounded = bar!.segments.map((segment) => ({ ...segment, x: Math.round(segment.x), width: Math.round(segment.width) }));
    expect(rounded).toEqual([
      { kind: 'hui', x: 0, width: 36 },
      { kind: 'offset', x: 0, width: 18 },
    ]);
    expect(bar!.profitX).toBeCloseTo(18);
  });

  it('splits bank interest at zero when it is larger than the hụi loss', () => {
    const [bar] = profitBars([withParts(1, -24, 36)], 0, 36).bars;
    expect(bar!.segments.map((segment) => segment.kind)).toEqual(['hui', 'offset', 'interest']);
  });

  it('draws only bank interest for savings', () => {
    const savings = simulateSavings(params);
    const [bar] = profitBars([savings], savings.profit, 100).bars;
    expect(bar!.segments.map((segment) => segment.kind)).toEqual(['interest']);
  });

  it('sorts bars by month, normal bid before low bid', () => {
    const outcomes = [simulate(params, { month: 13, bid: 'normal' }, false), simulate(params, { month: 1, bid: 'low' }, false), simulate(params, { month: 1, bid: 'normal' }, false)];
    const order = profitBars(outcomes, 0, 100).bars.map((bar) => `${bar.outcome.scenario.month}${bar.outcome.scenario.bid}`);
    expect(order).toEqual(['1normal', '1low', '13normal']);
  });
});

describe('profitCurve', () => {
  it('finds the first month that beats savings for the default params', () => {
    const savingsProfit = simulateSavings(params).profit;
    const month = profitCurve(params, false, 600, 200).breakEvenMonth!;
    expect(month).toBeGreaterThan(1);
    expect(simulate(params, { month, bid: 'normal' }, false).profit).toBeGreaterThanOrEqual(savingsProfit);
    expect(simulate(params, { month: month - 1, bid: 'normal' }, false).profit).toBeLessThan(savingsProfit);
  });

  it('is month 1 with no bid and no fee, because the first pot earns interest from day 0', () => {
    expect(profitCurve({ ...params, normalBid: 0 }, false, 600, 200).breakEvenMonth).toBe(1);
  });

  it('is month 1 with no bid and no interest, because every month ties savings at 0', () => {
    expect(profitCurve({ ...params, normalBid: 0, interestRule: { kind: 'flat', ratePercent: 0 } }, false, 600, 200).breakEvenMonth).toBe(1);
  });

  it('is null when no month beats savings', () => {
    expect(profitCurve({ ...params, normalBid: 0, fee: 10_000_000 }, false, 600, 200).breakEvenMonth).toBeNull();
  });

  it('puts the first and last months at the chart edges', () => {
    const curve = profitCurve(params, false, 600, 200);
    expect(curve.points[0]!.x).toBe(curve.plot.left);
    expect(curve.points.at(-1)!.x).toBe(curve.plot.right);
  });
});
