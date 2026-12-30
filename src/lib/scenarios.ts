import type { BidKind, Scenario } from './hui';

export type PresetPosition = 'start' | 'middle' | 'end';

export type ScenarioAction =
  | { type: 'add'; month: number }
  | { type: 'remove'; month: number; bid: BidKind }
  | { type: 'toggleBid'; month: number; bid: BidKind }
  | { type: 'preset'; position: PresetPosition }
  | { type: 'setMembers'; members: number };

export interface ScenarioState {
  members: number;
  scenarios: Scenario[];
  error: string | null;
}

const BID_ORDER: Record<BidKind, number> = { normal: 0, low: 1 };

export const compareScenarios = (a: Scenario, b: Scenario) => a.month - b.month || BID_ORDER[a.bid] - BID_ORDER[b.bid];

export const scenarioKey = (scenario: Scenario) => `${scenario.month}-${scenario.bid}`;

const sorted = (scenarios: Scenario[]) => [...scenarios].sort(compareScenarios);

const has = (scenarios: Scenario[], month: number, bid: BidKind) => scenarios.some((s) => s.month === month && s.bid === bid);

const duplicateError = (month: number) => `Đã có tháng ${month}`;

function add(state: ScenarioState, month: number): ScenarioState {
  if (!Number.isInteger(month) || month < 1 || month > state.members) return { ...state, error: `Nhập tháng từ 1 đến ${state.members}` };
  const isLastMonth = month === state.members;
  let bid: BidKind | null = null;
  if (!has(state.scenarios, month, 'normal')) bid = 'normal';
  else if (!isLastMonth && !has(state.scenarios, month, 'low')) bid = 'low';
  if (bid === null) return { ...state, error: duplicateError(month) };
  return { ...state, scenarios: sorted([...state.scenarios, { month, bid }]), error: null };
}

function toggleBid(state: ScenarioState, month: number, bid: BidKind): ScenarioState {
  if (month === state.members) return { ...state, error: null };
  const flipped: BidKind = bid === 'normal' ? 'low' : 'normal';
  if (has(state.scenarios, month, flipped)) return { ...state, error: duplicateError(month) };
  const scenarios = state.scenarios.map((s) => (s.month === month && s.bid === bid ? { month, bid: flipped } : s));
  return { ...state, scenarios: sorted(scenarios), error: null };
}

function setMembers(state: ScenarioState, members: number): ScenarioState {
  const kept = state.scenarios.filter((s) => s.month <= members).map((s) => (s.month === members ? { month: s.month, bid: 'normal' as BidKind } : s));
  const unique = kept.filter((s, index) => kept.findIndex((other) => other.month === s.month && other.bid === s.bid) === index);
  return { members, scenarios: sorted(unique), error: null };
}

const presetMonth = (members: number, position: PresetPosition) => ({ start: 1, middle: Math.ceil(members / 2), end: members })[position];

export function buildDefaultScenarios(members: number): Scenario[] {
  const middle = presetMonth(members, 'middle');
  return [
    { month: 1, bid: 'normal' },
    { month: 1, bid: 'low' },
    { month: middle, bid: 'normal' },
    { month: middle, bid: 'low' },
    { month: members, bid: 'normal' },
  ];
}

export function scenarioReducer(state: ScenarioState, action: ScenarioAction): ScenarioState {
  switch (action.type) {
    case 'add':
      return add(state, action.month);
    case 'remove':
      return { ...state, scenarios: state.scenarios.filter((s) => !(s.month === action.month && s.bid === action.bid)), error: null };
    case 'toggleBid':
      return toggleBid(state, action.month, action.bid);
    case 'preset':
      return add(state, presetMonth(state.members, action.position));
    case 'setMembers':
      return setMembers(state, action.members);
  }
}
