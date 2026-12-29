import { describe, expect, it } from 'vitest';
import { COURT_CASES } from './fixtures/court-cases';
import { dayOfMonth, maturityDay, potReceived, simulate, simulateSavings, type BidKind, type Params } from './hui';

const MILLION = 1_000_000;
const flat = (ratePercent: number) => ({ kind: 'flat', ratePercent }) as const;
const DEFAULT_PARAMS: Params = { members: 25, contribution: 5 * MILLION, normalBid: 1 * MILLION, lowBid: 100_000, fee: 0, interestRule: flat(6) };

describe('calendar', () => {
  it('counts a year as 365 days, 12 months apart', () => {
    expect(dayOfMonth(1)).toBe(0);
    expect(dayOfMonth(13)).toBe(365);
  });

  it('matures a 25 member group on day 760, as the page explains', () => {
    expect(maturityDay(25)).toBe(760);
  });
});

describe('potReceived matches court judgments', () => {
  it.each(COURT_CASES)('$name', ({ params, scenario, expectedPot }) => {
    expect(potReceived(params, scenario)).toBe(expectedPot);
  });
});

describe('potReceived for the middle and last month, and for a low bid', () => {
  it.each([
    { month: 13, bid: 'normal' as BidKind, expected: 108 * MILLION },
    { month: 25, bid: 'normal' as BidKind, expected: 120 * MILLION },
    { month: 1, bid: 'low' as BidKind, expected: 117_600_000 },
  ])('month $month, $bid bid', ({ month, bid, expected }) => {
    expect(potReceived(DEFAULT_PARAMS, { month, bid })).toBe(expected);
  });
});

describe('hụi gain of one member', () => {
  it.each([
    { month: 1, expected: -24 * MILLION },
    { month: 13, expected: 0 },
    { month: 25, expected: 24 * MILLION },
  ])('month $month with a normal bid and no fee gains $expected', ({ month, expected }) => {
    expect(simulate(DEFAULT_PARAMS, { month, bid: 'normal' }, false).huiGain).toBe(expected);
  });

  it('is lower by the fee', () => {
    const withoutFee = simulate(DEFAULT_PARAMS, { month: 13, bid: 'normal' }, false).huiGain;
    const withFee = simulate({ ...DEFAULT_PARAMS, fee: 500_000 }, { month: 13, bid: 'normal' }, false).huiGain;
    expect(withFee).toBe(withoutFee - 500_000);
  });
});

describe('group conservation', () => {
  const huiGainOfAll = (params: Params) => Array.from({ length: params.members }, (_, i) => simulate(params, { month: i + 1, bid: 'normal' }, false).huiGain).reduce((a, b) => a + b, 0);

  it.each([3, 20, 25])('hụi gains of all %i members sum to 0 without a fee', (members) => {
    expect(huiGainOfAll({ ...DEFAULT_PARAMS, members, interestRule: flat(0) })).toBe(0);
  });

  it('hụi gains of all members sum to minus the fee paid by each winner', () => {
    expect(huiGainOfAll({ ...DEFAULT_PARAMS, members: 5, fee: 300_000 })).toBe(-5 * 300_000);
  });
});

describe('both ways spend the same money', () => {
  const variants = [1, 13, 25].flatMap((month) => (['normal', 'low'] as BidKind[]).flatMap((bid) => [true, false].map((keptToSavings) => ({ month, bid, keptToSavings }))));

  it.each(variants)('month $month, $bid bid, kept to savings $keptToSavings', ({ month, bid, keptToSavings }) => {
    const outcome = simulate({ ...DEFAULT_PARAMS, fee: 300_000 }, { month, bid }, keptToSavings);
    expect(outcome.out).toBe((DEFAULT_PARAMS.members - 1) * DEFAULT_PARAMS.contribution);
    expect(outcome.paid + outcome.kept).toBe(outcome.out);
    expect(outcome.profit).toBe(outcome.huiGain + outcome.interest);
  });

  it('savings profit is only interest', () => {
    const outcome = simulateSavings(DEFAULT_PARAMS);
    expect(outcome.out).toBe((DEFAULT_PARAMS.members - 1) * DEFAULT_PARAMS.contribution);
    expect(outcome.profit).toBe(outcome.interest);
  });
});

describe('zero case', () => {
  it.each([1, 13, 25])('month %i gives profit 0 with no bid, fee or interest', (month) => {
    const params = { ...DEFAULT_PARAMS, normalBid: 0, lowBid: 0, interestRule: flat(0) };
    expect(simulate(params, { month, bid: 'normal' }, true).profit).toBe(0);
  });
});

describe('bank interest per deposit', () => {
  const threeMonths: Params = { ...DEFAULT_PARAMS, members: 3, contribution: MILLION };

  it('matches a hand-computed 3-month savings plan', () => {
    const outcome = simulateSavings(threeMonths);
    expect(outcome.ledger.map((row) => row.day)).toEqual([0, 30]);
    expect(outcome.interest).toBe(14_959 + 10_027);
  });

  it('puts the pot of the last month in the bank from its own day', () => {
    const lastMonth = simulate({ ...threeMonths, normalBid: 100_000 }, { month: 3, bid: 'normal' }, false);
    expect(lastMonth.received).toBe(2 * MILLION);
    expect(lastMonth.interest).toBe(9_863);
  });

  it('adds the kept bid money of each live month to the bank only when asked', () => {
    const params = { ...threeMonths, normalBid: 100_000 };
    const scenario = { month: 3, bid: 'normal' } as const;
    expect(simulate(params, scenario, false).interest).toBe(9_863);
    expect(simulate(params, scenario, true).interest).toBe(9_863 + 1_496 + 1_003);
  });
});

describe('Hũ Mục Tiêu rule', () => {
  const params: Params = { ...DEFAULT_PARAMS, interestRule: { kind: 'huMucTieu' } };
  const interestAt = (amount: number, ratePercent: number, days: number) => Math.round((amount * ratePercent * days) / 100 / 365);

  it('puts the month 13 pot into a 395-day hũ at 6,84%', () => {
    expect(simulate(params, { month: 13, bid: 'normal' }, false).interest).toBe(interestAt(108 * MILLION, 6.84, 760 - 365));
  });

  it('puts the month 25 pot into a 30-day hũ at 0,40%', () => {
    expect(simulate(params, { month: 25, bid: 'normal' }, false).interest).toBe(interestAt(120 * MILLION, 0.4, 760 - 730));
  });
});
