import { dayOfMonth, maturityDay } from './calendar';
import { bestChain, huMucTieuQuote, offersQuote, simpleInterest, type DepositStep, type Offer } from './rates';

export { dayOfMonth, maturityDay };

export type BidKind = 'normal' | 'low';

export type InterestRule = { kind: 'flat'; ratePercent: number } | { kind: 'huMucTieu' } | { kind: 'bestOffer'; offers: Offer[] };

export interface Params {
  members: number;
  contribution: number;
  normalBid: number;
  lowBid: number;
  fee: number;
  interestRule: InterestRule;
}

export interface Scenario {
  month: number;
  bid: BidKind;
}

export interface LedgerRow {
  month: number;
  day: number;
  paid: number;
  kept: number;
  received: number;
  bidPaid: number;
  fee: number;
  deposited: number;
  interest: number;
  steps: DepositStep[];
}

export interface Outcome {
  scenario: Scenario;
  ledger: LedgerRow[];
  out: number;
  paid: number;
  kept: number;
  received: number;
  bidPaid: number;
  fee: number;
  huiGain: number;
  interest: number;
  wealth: number;
  profit: number;
}

export const SAVINGS_SCENARIO: Scenario = { month: 0, bid: 'normal' };

function flatStep(ratePercent: number, amount: number, month: number, params: Params): DepositStep[] {
  const fromDay = dayOfMonth(month);
  const toDay = maturityDay(params.members);
  return [{ label: 'Lãi cố định', months: params.members - month + 1, ratePercent, fromDay, toDay, amount, interest: simpleInterest(amount, ratePercent, toDay - fromDay) }];
}

export function depositSteps(amount: number, month: number, params: Params): DepositStep[] {
  if (amount <= 0) return [];
  const rule = params.interestRule;
  switch (rule.kind) {
    case 'flat':
      return flatStep(rule.ratePercent, amount, month, params);
    case 'huMucTieu':
      return bestChain(huMucTieuQuote, month, params.members, amount);
    case 'bestOffer':
      return bestChain(offersQuote(rule.offers), month, params.members, amount);
  }
}

export const ownBid = (params: Params, bid: BidKind) => (bid === 'low' ? params.lowBid : params.normalBid);

export const potReceived = (params: Params, scenario: Scenario) => (scenario.month - 1) * params.contribution + (params.members - scenario.month) * (params.contribution - ownBid(params, scenario.bid)) - params.fee;

function ledgerRow(params: Params, month: number, entry: Partial<LedgerRow>, deposited: number): LedgerRow {
  const steps = depositSteps(deposited, month, params);
  const interest = steps.reduce((total, step) => total + step.interest, 0);
  return { month, day: dayOfMonth(month), paid: 0, kept: 0, received: 0, bidPaid: 0, fee: 0, ...entry, deposited, interest, steps };
}

type NumericColumn = 'paid' | 'kept' | 'received' | 'bidPaid' | 'fee' | 'interest';

function summarize(scenario: Scenario, ledger: LedgerRow[], out: number): Outcome {
  const sum = (column: NumericColumn) => ledger.reduce((total, row) => total + row[column], 0);
  const kept = sum('kept');
  const received = sum('received');
  const bidPaid = sum('bidPaid');
  const fee = sum('fee');
  const interest = sum('interest');
  const wealth = kept + received + interest;
  return { scenario, ledger, out, paid: sum('paid'), kept, received, bidPaid, fee, huiGain: kept - bidPaid - fee, interest, wealth, profit: wealth - out };
}

function huiEntry(params: Params, scenario: Scenario, month: number): Partial<LedgerRow> {
  if (month < scenario.month) return { paid: params.contribution - params.normalBid, kept: params.normalBid };
  if (month > scenario.month) return { paid: params.contribution };
  return { received: potReceived(params, scenario), bidPaid: (params.members - month) * ownBid(params, scenario.bid), fee: params.fee };
}

export function simulate(params: Params, scenario: Scenario, keptToSavings: boolean): Outcome {
  const ledger: LedgerRow[] = [];
  for (let month = 1; month <= params.members; month++) {
    const entry = huiEntry(params, scenario, month);
    const deposited = (entry.received ?? 0) + (keptToSavings ? (entry.kept ?? 0) : 0);
    ledger.push(ledgerRow(params, month, entry, deposited));
  }
  return summarize(scenario, ledger, (params.members - 1) * params.contribution);
}

export function simulateSavings(params: Params): Outcome {
  const ledger: LedgerRow[] = [];
  for (let month = 1; month < params.members; month++) {
    ledger.push(ledgerRow(params, month, { paid: params.contribution }, params.contribution));
  }
  const outcome = summarize(SAVINGS_SCENARIO, ledger, (params.members - 1) * params.contribution);
  return { ...outcome, wealth: outcome.out + outcome.interest, profit: outcome.interest };
}
