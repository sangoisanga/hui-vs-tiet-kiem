import { simulate, simulateSavings, type Outcome, type Params } from './hui';
import { compareScenarios } from './scenarios';

type Pair = [number, number];

export const linearScale = ([domainStart, domainEnd]: Pair, [rangeStart, rangeEnd]: Pair) => {
  const span = domainEnd - domainStart;
  return (value: number) => (span === 0 ? rangeStart : rangeStart + ((value - domainStart) / span) * (rangeEnd - rangeStart));
};

const extent = (values: number[]): Pair => [Math.min(0, ...values), Math.max(0, ...values)];

const byMonthThenBid = (a: Outcome, b: Outcome) => compareScenarios(a.scenario, b.scenario);

export type SegmentKind = 'hui' | 'interest';

export interface BarSegment {
  kind: SegmentKind;
  x: number;
  width: number;
}

export interface Bar {
  outcome: Outcome;
  segments: BarSegment[];
  profitX: number;
}

export interface BarsLayout {
  bars: Bar[];
  zeroX: number;
  baselineX: number;
}

function profitParts(outcome: Outcome): { kind: SegmentKind; start: number; end: number }[] {
  const gain = outcome.huiGain;
  const parts = [
    { kind: 'hui' as const, start: Math.min(0, gain), end: Math.max(0, gain) },
    { kind: 'interest' as const, start: gain, end: gain + outcome.interest },
  ];
  return parts.filter((part) => part.end !== part.start);
}

export function profitBars(outcomes: Outcome[], baselineProfit: number, width: number): BarsLayout {
  const values = outcomes.flatMap((outcome) => [outcome.profit, ...profitParts(outcome).flatMap((part) => [part.start, part.end])]);
  const scale = linearScale(extent([...values, baselineProfit]), [0, width]);
  const bars = [...outcomes].sort(byMonthThenBid).map((outcome) => ({
    outcome,
    segments: profitParts(outcome).map((part) => ({ kind: part.kind, x: scale(part.start), width: scale(part.end) - scale(part.start) })),
    profitX: scale(outcome.profit),
  }));
  return { bars, zeroX: scale(0), baselineX: scale(baselineProfit) };
}

export interface CurvePoint {
  month: number;
  profit: number;
  x: number;
  y: number;
}

export interface PlotArea {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface ProfitCurve {
  points: CurvePoint[];
  plot: PlotArea;
  zeroY: number;
  baselineY: number;
  baselineProfit: number;
  breakEvenMonth: number | null;
  xOf: (month: number) => number;
  yOf: (profit: number) => number;
}

export function profitCurve(params: Params, keptToSavings: boolean, width: number, height: number, extraProfits: number[] = []): ProfitCurve {
  const plot = { left: 44, right: width - 12, top: 14, bottom: height - 28 };
  const baselineProfit = simulateSavings(params).profit;
  const months = Array.from({ length: params.members }, (_, i) => i + 1);
  const profits = months.map((month) => simulate(params, { month, bid: 'normal' }, keptToSavings).profit);
  const xOf = linearScale([1, params.members], [plot.left, plot.right]);
  const yOf = linearScale(extent([...profits, baselineProfit, ...extraProfits]), [plot.bottom, plot.top]);
  const points = months.map((month, i) => ({ month, profit: profits[i]!, x: xOf(month), y: yOf(profits[i]!) }));
  const breakEven = points.find((point) => point.profit >= baselineProfit);
  return { points, plot, zeroY: yOf(0), baselineY: yOf(baselineProfit), baselineProfit, breakEvenMonth: breakEven?.month ?? null, xOf, yOf };
}
