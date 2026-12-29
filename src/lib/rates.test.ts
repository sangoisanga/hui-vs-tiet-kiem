import { describe, expect, it } from 'vitest';
import { averageSheetRates, bestChain, DEFAULT_OFFERS, formatMonths, HU_MUC_TIEU_SHEETS, huMucTieuQuote, huMucTieuRate, offersQuote, simpleInterest, type Offer, type RateSheet } from './rates';
import { dayOfMonth } from './calendar';

const MILLION = 1_000_000;
const FIVE_MILLION = 5 * MILLION;
const promoOffers: Offer[] = [{ label: 'Promo', bank: 'Test bank', months: [6, 7, 8, 9, 10, 11, 12, 13, 15, 18], ratePercent: 8.7, minAmount: FIVE_MILLION, sourceId: 'cakePromo' }];
const promoOnly = offersQuote(promoOffers);
const defaults = offersQuote(DEFAULT_OFFERS);
const totalInterest = (steps: { interest: number }[]) => steps.reduce((total, step) => total + step.interest, 0);

// Hand-computed over 23/9–28/12/2026, 97 days. Example for 31–183 days: (4,75 × 40 + 4,65 × 57) / 97 = 4,69.
describe('huMucTieuRate follows the day-weighted VPBank sheets of the last 6 months', () => {
  it.each([
    { days: 6, rate: 0 },
    { days: 7, rate: 0.4 },
    { days: 30, rate: 0.4 },
    { days: 31, rate: 4.69 },
    { days: 183, rate: 4.69 },
    { days: 184, rate: 6.84 },
    { days: 449, rate: 6.84 },
    { days: 450, rate: 7.26 },
    { days: 719, rate: 7.26 },
    { days: 720, rate: 5.83 },
    { days: 1095, rate: 5.83 },
    { days: 1096, rate: 0 },
  ])('$days days gives $rate%', ({ days, rate }) => {
    expect(huMucTieuRate(days)).toBe(rate);
  });

  it('lists the sheets in date order with one rate per band', () => {
    for (let i = 0; i < HU_MUC_TIEU_SHEETS.length; i++) {
      expect(HU_MUC_TIEU_SHEETS[i]!.ratePercents).toHaveLength(5);
      if (i > 0) expect(HU_MUC_TIEU_SHEETS[i]!.from > HU_MUC_TIEU_SHEETS[i - 1]!.from).toBe(true);
    }
  });
});

describe('averageSheetRates', () => {
  const sheets: RateSheet[] = [
    { from: '2026-01-01', ratePercents: [4], sourceId: 'vpbankRates' },
    { from: '2026-06-01', ratePercents: [6], sourceId: 'vpbankRates' },
    { from: '2026-06-21', ratePercents: [9], sourceId: 'vpbankRates' },
  ];

  it.each([
    { name: 'weights each sheet by its days in force', endIso: '2026-07-01', months: 1, expected: 7 },
    { name: 'starts an older sheet at the window start', endIso: '2026-06-11', months: 1, expected: 4.65 },
    { name: 'uses one sheet when it covers the whole window', endIso: '2026-05-01', months: 2, expected: 4 },
  ])('$name', ({ endIso, months, expected }) => {
    expect(averageSheetRates(sheets, endIso, months)).toEqual([expected]);
  });
});

describe('simpleInterest follows Thông tư 14/2017: amount × rate × days / 365', () => {
  it.each([
    { name: 'a full 365-day year pays the yearly rate', amount: FIVE_MILLION, rate: 6.9, days: 365, expected: 345_000 },
    { name: 'no days pay nothing', amount: FIVE_MILLION, rate: 6.9, days: 0, expected: 0 },
    { name: 'half a year pays half', amount: FIVE_MILLION, rate: 6, days: 182.5, expected: 150_000 },
    { name: 'a fraction rounds to the nearest dong', amount: MILLION, rate: 6, days: 91, expected: 14_959 },
  ])('$name', ({ amount, rate, days, expected }) => {
    expect(simpleInterest(amount, rate, days)).toBe(expected);
  });
});

describe('formatMonths', () => {
  it.each([
    { months: [1, 2, 3, 4, 5], text: '1–5 tháng' },
    { months: [6, 7, 8, 9, 10, 11, 12, 13, 15, 18], text: '6–13, 15, 18 tháng' },
    { months: [36], text: '36 tháng' },
  ])('$text', ({ months, text }) => {
    expect(formatMonths(months)).toBe(text);
  });
});

describe('DEFAULT_OFFERS', () => {
  it('keeps every term under 6 months within the 4,75% cap of QĐ 2411', () => {
    for (const offer of DEFAULT_OFFERS) {
      if (offer.months.some((months) => months < 6)) expect(offer.ratePercent).toBeLessThanOrEqual(4.75);
    }
  });

});

describe('bestChain', () => {
  it('matches a hand-computed single deposit', () => {
    const steps = bestChain(promoOnly, 1, 7, FIVE_MILLION);
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ months: 7, fromDay: 0, toDay: 213, ratePercent: 8.7, amount: FIVE_MILLION, interest: 253_849 });
  });

  it('rolls principal and interest into the next deposit', () => {
    const steps = bestChain(promoOnly, 1, 25, FIVE_MILLION);
    for (let i = 1; i < steps.length; i++) {
      expect(steps[i]!.amount).toBe(steps[i - 1]!.amount + steps[i - 1]!.interest);
      expect(steps[i]!.fromDay).toBe(steps[i - 1]!.toDay);
    }
    expect(steps.at(-1)!.toDay).toBe(dayOfMonth(26));
  });

  it.each([1, 5, 13, 20, 25])('from month %i earns interest and ends on or before the end date', (startMonth) => {
    const steps = bestChain(defaults, startMonth, 25, FIVE_MILLION);
    expect(totalInterest(steps)).toBeGreaterThan(0);
    for (const step of steps) expect(step.toDay).toBeLessThanOrEqual(dayOfMonth(26));
  });

  it('splits 12 months into two 6-month terms when 6 months pay double the 12-month rate', () => {
    const offers: Offer[] = [
      { label: 'Short', bank: 'Test bank', months: [6], ratePercent: 10, minAmount: 0, sourceId: 'vpbankRates' },
      { label: 'Long', bank: 'Test bank', months: [12], ratePercent: 5, minAmount: 0, sourceId: 'vpbankRates' },
    ];
    const steps = bestChain(offersQuote(offers), 1, 12, FIVE_MILLION);
    expect(steps.map((step) => [step.label, step.months])).toEqual([['Short', 6], ['Short', 6]]);
  });

  it('keeps one long term when it pays more than two short terms', () => {
    const offers: Offer[] = [
      { label: 'Short', bank: 'Test bank', months: [6], ratePercent: 5, minAmount: 0, sourceId: 'vpbankRates' },
      { label: 'Long', bank: 'Test bank', months: [12], ratePercent: 10, minAmount: 0, sourceId: 'vpbankRates' },
    ];
    const steps = bestChain(offersQuote(offers), 1, 12, FIVE_MILLION);
    expect(steps.map((step) => [step.label, step.months])).toEqual([['Long', 12]]);
  });

  it('beats any single offer held to the end when a longer chain pays more', () => {
    const vpbank24 = Math.round((FIVE_MILLION * 7.1 * dayOfMonth(25)) / 100 / 365);
    expect(totalInterest(bestChain(defaults, 1, 25, FIVE_MILLION))).toBeGreaterThan(vpbank24);
  });

  it('beats one 760-day Hũ Mục Tiêu at 5,83% by using the 7,26% band', () => {
    const steps = bestChain(huMucTieuQuote, 1, 25, FIVE_MILLION);
    const singleHu = Math.round((FIVE_MILLION * 5.83 * 760) / 100 / 365);
    expect(totalInterest(steps)).toBeGreaterThan(singleHu);
    expect(steps.some((step) => step.ratePercent === 7.26)).toBe(true);
    for (const step of steps) expect(step.ratePercent).toBe(huMucTieuRate(step.toDay - step.fromDay));
  });

  it('offersQuote picks the highest eligible rate for the term', () => {
    const quote = offersQuote([{ label: 'Plain', bank: 'Test bank', months: [18], ratePercent: 7.4, minAmount: 100_000, sourceId: 'vpbankRates' }, ...promoOffers]);
    expect(quote(18, 547, FIVE_MILLION)).toEqual({ label: 'Promo', ratePercent: 8.7 });
    expect(quote(18, 547, 1_000_000)).toEqual({ label: 'Plain', ratePercent: 7.4 });
    expect(quote(14, 426, FIVE_MILLION)).toBeNull();
  });

  it('skips an offer whose minimum amount is above the deposit', () => {
    expect(bestChain(promoOnly, 1, 7, 1_000_000)).toEqual([]);
  });

  it('holds cash when no offer fits the months left', () => {
    expect(bestChain(promoOnly, 21, 25, FIVE_MILLION)).toEqual([]);
  });
});
