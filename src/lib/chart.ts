import { simulate, simulateSavings, type Outcome, type Params } from './hui';
import { compareScenarios } from './scenarios';

type Pair = [number, number];

export const linearScale = ([domainStart, domainEnd]: Pair, [rangeStart, rangeEnd]: Pair) => {
  const span = domainEnd - domainStart;
  return (value: number) => (span === 0 ? rangeStart : rangeStart + ((value - domainStart) / span) * (rangeEnd - rangeStart));
};

const extent = (values: number[]): Pair => [Math.min(0, ...values), Math.max(0, ...values)];

const byMonthThenBid = (a: Outcome, b: Outcome) => compareScenarios(a.scenario, b.scenario);

export type SegmentKind = 'hui' | 'offset' | 'interest';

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
  const total = gain + outcome.interest;
  const parts = [
    { kind: 'hui' as const, start: Math.min(0, gain), end: Math.max(0, gain) },
    { kind: 'offset' as const, start: Math.min(0, gain), end: Math.min(0, total) },
    { kind: 'interest' as const, start: Math.max(0, gain), end: Math.max(0, total) },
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
  profitRange: Pair;
  xOf: (month: number) => number;
  yOf: (profit: number) => number;
}

export function profitCurve(params: Params, keptToSavings: boolean, width: number, height: number, extraProfits: number[] = [], fitLeftMargin: (profits: number[]) => number = () => 44): ProfitCurve {
  const baselineProfit = simulateSavings(params).profit;
  const months = Array.from({ length: params.members }, (_, i) => i + 1);
  const profits = months.map((month) => simulate(params, { month, bid: 'normal' }, keptToSavings).profit);
  const profitRange = extent([...profits, baselineProfit, ...extraProfits]);
  const plot = { left: fitLeftMargin([baselineProfit, ...profitRange]), right: width - 12, top: 14, bottom: height - 28 };
  const xOf = linearScale([1, params.members], [plot.left, plot.right]);
  const yOf = linearScale(profitRange, [plot.bottom, plot.top]);
  const points = months.map((month, i) => ({ month, profit: profits[i]!, x: xOf(month), y: yOf(profits[i]!) }));
  const breakEven = points.find((point) => point.profit >= baselineProfit);
  return { points, plot, zeroY: yOf(0), baselineY: yOf(baselineProfit), baselineProfit, breakEvenMonth: breakEven?.month ?? null, profitRange, xOf, yOf };
}
