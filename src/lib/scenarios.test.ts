import { describe, expect, it } from 'vitest';
import { buildDefaultScenarios, scenarioReducer, type ScenarioAction, type ScenarioState } from './scenarios';
import type { Scenario } from './hui';

const state = (scenarios: Scenario[], members = 25): ScenarioState => ({ members, scenarios, error: null });
const normal = (month: number): Scenario => ({ month, bid: 'normal' });
const low = (month: number): Scenario => ({ month, bid: 'low' });

describe('scenarioReducer', () => {
  it.each<{ name: string; before: ScenarioState; action: ScenarioAction; scenarios: Scenario[]; error: string | null }>([
    { name: 'add puts a normal chip in month order', before: state([normal(1), normal(25)]), action: { type: 'add', month: 13 }, scenarios: [normal(1), normal(13), normal(25)], error: null },
    { name: 'add a month that has normal adds low', before: state([normal(13)]), action: { type: 'add', month: 13 }, scenarios: [normal(13), low(13)], error: null },
    { name: 'add a month that has both is an error', before: state([normal(13), low(13)]), action: { type: 'add', month: 13 }, scenarios: [normal(13), low(13)], error: 'Đã có tháng 13' },
    { name: 'add the last month twice is an error', before: state([normal(25)]), action: { type: 'add', month: 25 }, scenarios: [normal(25)], error: 'Đã có tháng 25' },
    { name: 'add rejects a month above the last month', before: state([]), action: { type: 'add', month: 26 }, scenarios: [], error: 'Nhập tháng từ 1 đến 25' },
    { name: 'add rejects a month below the first month', before: state([]), action: { type: 'add', month: 0 }, scenarios: [], error: 'Nhập tháng từ 1 đến 25' },
    { name: 'add rejects a fraction', before: state([]), action: { type: 'add', month: 16.4 }, scenarios: [], error: 'Nhập tháng từ 1 đến 25' },
    { name: 'add rejects a non-number', before: state([]), action: { type: 'add', month: Number.NaN }, scenarios: [], error: 'Nhập tháng từ 1 đến 25' },
    { name: 'remove drops one chip', before: state([normal(13), low(13)]), action: { type: 'remove', month: 13, bid: 'normal' }, scenarios: [low(13)], error: null },
    { name: 'toggle flips normal to low', before: state([normal(16)]), action: { type: 'toggleBid', month: 16, bid: 'normal' }, scenarios: [low(16)], error: null },
    { name: 'toggle flips low to normal', before: state([low(16)]), action: { type: 'toggleBid', month: 16, bid: 'low' }, scenarios: [normal(16)], error: null },
    { name: 'toggle onto an existing chip is an error', before: state([normal(13), low(13)]), action: { type: 'toggleBid', month: 13, bid: 'normal' }, scenarios: [normal(13), low(13)], error: 'Đã có tháng 13' },
    { name: 'toggle at the last month does nothing', before: state([normal(25)]), action: { type: 'toggleBid', month: 25, bid: 'normal' }, scenarios: [normal(25)], error: null },
    { name: 'preset start adds month 1', before: state([]), action: { type: 'preset', position: 'start' }, scenarios: [normal(1)], error: null },
    { name: 'preset middle adds ceil of half', before: state([], 25), action: { type: 'preset', position: 'middle' }, scenarios: [normal(13)], error: null },
    { name: 'preset end adds the last month', before: state([]), action: { type: 'preset', position: 'end' }, scenarios: [normal(25)], error: null },
    { name: 'setMembers keeps every month when the group grows', before: state([normal(1), low(13), normal(25)]), action: { type: 'setMembers', members: 30 }, scenarios: [normal(1), low(13), normal(25)], error: null },
    { name: 'setMembers drops months past the end', before: state([normal(1), normal(20), normal(25)]), action: { type: 'setMembers', members: 20 }, scenarios: [normal(1), normal(20)], error: null },
    { name: 'setMembers drops a low chip at the new last month', before: state([normal(20), low(20)]), action: { type: 'setMembers', members: 20 }, scenarios: [normal(20)], error: null },
    { name: 'setMembers turns a lone low chip at the new last month into normal', before: state([low(20)]), action: { type: 'setMembers', members: 20 }, scenarios: [normal(20)], error: null },
  ])('$name', ({ before, action, scenarios, error }) => {
    const after = scenarioReducer(before, action);
    expect(after.scenarios).toEqual(scenarios);
    expect(after.error).toBe(error);
  });

  it('clears an old error on the next valid action', () => {
    const failed = scenarioReducer(state([normal(25)]), { type: 'add', month: 25 });
    expect(scenarioReducer(failed, { type: 'add', month: 5 }).error).toBeNull();
  });
});

describe('buildDefaultScenarios', () => {
  it.each([
    { members: 25, expected: [normal(1), normal(7), normal(13), normal(19), normal(25)] },
    { members: 3, expected: [normal(1), normal(2), normal(3)] },
  ])('spreads normal bids from the first to the last month for $members members', ({ members, expected }) => {
    expect(buildDefaultScenarios(members)).toEqual(expected);
  });
});
