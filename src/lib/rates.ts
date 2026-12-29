import { dayOfMonth } from './calendar';
import type { SourceId } from './sources';

export interface Offer {
  label: string;
  bank: string;
  months: number[];
  ratePercent: number;
  minAmount: number;
  sourceId: SourceId;
}

export interface DepositStep {
  label: string;
  months: number;
  ratePercent: number;
  fromDay: number;
  toDay: number;
  amount: number;
  interest: number;
}

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export function formatMonths(months: number[]): string {
  const parts: string[] = [];
  let start = months[0]!;
  months.forEach((month, i) => {
    const next = months[i + 1];
    if (next === month + 1) return;
    parts.push(start === month ? `${month}` : `${start}–${month}`);
    if (next !== undefined) start = next;
  });
  return `${parts.join(', ')} tháng`;
}

const SHORT = range(1, 5);
const CAKE_LONG = [...range(6, 13), 15, 18];
const MIN = 100_000;

const BANK_A = { label: 'Ngân hàng A', bank: 'Cake by VPBank' };
const BANK_B = { label: 'Ngân hàng B', bank: 'VPBank (kênh Online)' };
const BANK_C = { label: 'Ngân hàng C', bank: 'OCB' };
const BANK_D = { label: 'Ngân hàng D', bank: 'CBBank' };

export const PROMO_OFFERS: Offer[] = [{ ...BANK_A, label: 'Ngân hàng A + voucher', months: CAKE_LONG, ratePercent: 8.7, minAmount: 5_000_000, sourceId: 'cakePromo' }];

export const DEFAULT_OFFERS: Offer[] = [
  { ...BANK_A, months: SHORT, ratePercent: 4.75, minAmount: MIN, sourceId: 'cakeRates' },
  { ...BANK_A, months: [...CAKE_LONG, 24], ratePercent: 6.9, minAmount: MIN, sourceId: 'cakeRates' },
  { ...BANK_A, months: [36], ratePercent: 6.3, minAmount: MIN, sourceId: 'cakeRates' },
  { ...BANK_B, months: SHORT, ratePercent: 4.65, minAmount: MIN, sourceId: 'vpbankRates' },
  { ...BANK_B, months: range(6, 11), ratePercent: 6.6, minAmount: MIN, sourceId: 'vpbankRates' },
  { ...BANK_B, months: [12, 13], ratePercent: 6.7, minAmount: MIN, sourceId: 'vpbankRates' },
  { ...BANK_B, months: [15, 18], ratePercent: 7.4, minAmount: MIN, sourceId: 'vpbankRates' },
  { ...BANK_B, months: [24], ratePercent: 7.1, minAmount: MIN, sourceId: 'vpbankRates' },
  { ...BANK_C, months: [12], ratePercent: 6.3, minAmount: MIN, sourceId: 'ocbRates' },
  { ...BANK_D, months: [...range(6, 13), 15, 18, 24, 36], ratePercent: 7, minAmount: MIN, sourceId: 'cbbankNews' },
];

export const HU_MUC_TIEU_BANK = 'VPBank Hũ Mục Tiêu';
export const HU_MUC_TIEU_LABEL = 'Hũ mục tiêu';

const HU_MUC_TIEU_TERMS = [
  { minDays: 7, maxDays: 30 },
  { minDays: 31, maxDays: 183 },
  { minDays: 184, maxDays: 449 },
  { minDays: 450, maxDays: 719 },
  { minDays: 720, maxDays: 1095 },
];

export interface RateSheet {
  from: string;
  ratePercents: number[];
  sourceId: SourceId;
}

// Mục 10 of each VPBank sheet. ratePercents follow the order of HU_MUC_TIEU_TERMS.
export const HU_MUC_TIEU_SHEETS: RateSheet[] = [
  { from: '2026-09-23', ratePercents: [0.4, 4.75, 7.2, 7.2, 6], sourceId: 'vpbankRates20260923' },
  { from: '2026-10-12', ratePercents: [0.4, 4.75, 7.2, 7.9, 6], sourceId: 'vpbankRates20261012' },
  { from: '2026-10-20', ratePercents: [0.4, 4.75, 7.2, 7.4, 6], sourceId: 'vpbankRates20261020' },
  { from: '2026-10-24', ratePercents: [0.4, 4.75, 6.8, 7.4, 6], sourceId: 'vpbankRates20261024' },
  { from: '2026-11-02', ratePercents: [0.4, 4.65, 6.8, 7.4, 6], sourceId: 'vpbankRates' },
  { from: '2026-11-14', ratePercents: [0.4, 4.65, 6.6, 7.1, 6], sourceId: 'vpbankRates20261114' },
  { from: '2026-11-26', ratePercents: [0.4, 4.65, 6.6, 7.1, 5.5], sourceId: 'vpbankRates20261126' },
];

export const HU_MUC_TIEU_AVERAGE_MONTHS = 6;
export const HU_MUC_TIEU_AVERAGE_END = '2026-12-29';

const MS_PER_DAY = 86_400_000;

function subtractMonths(isoDate: string, months: number): string {
  const date = new Date(isoDate);
  date.setUTCMonth(date.getUTCMonth() - months);
  return date.toISOString().slice(0, 10);
}

const daysBetween = (fromIso: string, toIso: string) => (Date.parse(toIso) - Date.parse(fromIso)) / MS_PER_DAY;

// Weights each sheet by the days it was in force inside [endIso − months, endIso). endIso is not counted.
export function averageSheetRates(sheets: RateSheet[], endIso: string, months: number): number[] {
  const windowStart = subtractMonths(endIso, months);
  const weightedSums = sheets[0]!.ratePercents.map(() => 0);
  let totalDays = 0;
  sheets.forEach((sheet, i) => {
    const start = sheet.from > windowStart ? sheet.from : windowStart;
    const nextFrom = sheets[i + 1]?.from ?? endIso;
    const stop = nextFrom < endIso ? nextFrom : endIso;
    const days = daysBetween(start, stop);
    if (days <= 0) return;
    sheet.ratePercents.forEach((ratePercent, band) => (weightedSums[band]! += ratePercent * days));
    totalDays += days;
  });
  return weightedSums.map((sum) => Math.round((sum / totalDays) * 100) / 100);
}

const averageRates = averageSheetRates(HU_MUC_TIEU_SHEETS, HU_MUC_TIEU_AVERAGE_END, HU_MUC_TIEU_AVERAGE_MONTHS);

export const HU_MUC_TIEU_BANDS = HU_MUC_TIEU_TERMS.map((term, band) => ({ ...term, ratePercent: averageRates[band]! }));

export const huMucTieuRate = (days: number) => HU_MUC_TIEU_BANDS.find((band) => days >= band.minDays && days <= band.maxDays)?.ratePercent ?? 0;

export const simpleInterest = (amount: number, ratePercent: number, days: number) => Math.round((amount * ratePercent * days) / 100 / 365);

export interface Quote {
  label: string;
  ratePercent: number;
}

export type QuoteFn = (months: number, days: number, amount: number) => Quote | null;

export const huMucTieuQuote: QuoteFn = (_months, days) => {
  const ratePercent = huMucTieuRate(days);
  return ratePercent > 0 ? { label: HU_MUC_TIEU_LABEL, ratePercent } : null;
};

export const offersQuote =
  (offers: Offer[]): QuoteFn =>
  (months, _days, amount) => {
    const eligible = offers.filter((offer) => offer.ratePercent > 0 && amount >= offer.minAmount && offer.months.includes(months));
    const best = eligible.reduce<Offer | null>((top, offer) => (top === null || offer.ratePercent > top.ratePercent ? offer : top), null);
    return best && { label: best.label, ratePercent: best.ratePercent };
  };

interface Pick {
  quote: Quote;
  months: number;
}

export function bestChain(quoteFor: QuoteFn, startMonth: number, members: number, amount: number): DepositStep[] {
  const endMonth = members + 1;
  const growth = new Map<number, number>([[endMonth, 1]]);
  const picks = new Map<number, Pick | null>();
  for (let month = endMonth - 1; month >= startMonth; month--) {
    let best = growth.get(month + 1)!;
    let pick: Pick | null = null;
    for (let months = 1; month + months <= endMonth; months++) {
      const days = dayOfMonth(month + months) - dayOfMonth(month);
      const quote = quoteFor(months, days, amount);
      if (!quote) continue;
      const value = (1 + (quote.ratePercent * days) / 100 / 365) * growth.get(month + months)!;
      if (value > best) {
        best = value;
        pick = { quote, months };
      }
    }
    growth.set(month, best);
    picks.set(month, pick);
  }

  const steps: DepositStep[] = [];
  let balance = amount;
  let month = startMonth;
  while (month < endMonth) {
    const pick = picks.get(month);
    if (!pick) {
      month++;
      continue;
    }
    const fromDay = dayOfMonth(month);
    const toDay = dayOfMonth(month + pick.months);
    const interest = simpleInterest(balance, pick.quote.ratePercent, toDay - fromDay);
    steps.push({ label: pick.quote.label, months: pick.months, ratePercent: pick.quote.ratePercent, fromDay, toDay, amount: balance, interest });
    balance += interest;
    month += pick.months;
  }
  return steps;
}
