import { describe, expect, it } from 'vitest';
import { simulate, simulateSavings, type Params, type Scenario } from './hui';
import { formatMillions, formatSignedMillions, renderResults, savingsLabel, scenarioLabel, toneClass } from './render';

const params: Params = { members: 25, contribution: 5_000_000, normalBid: 1_000_000, lowBid: 100_000, fee: 0, interestRule: { kind: 'flat', ratePercent: 6 } };
const scenarios: Scenario[] = [
  { month: 1, bid: 'normal' },
  { month: 1, bid: 'low' },
  { month: 13, bid: 'normal' },
  { month: 25, bid: 'normal' },
];
const view = { params, savings: simulateSavings(params), outcomes: scenarios.map((s) => simulate(params, s, false)) };
const rows = (html: string) => html.split('<tr').slice(2);

describe('formatMillions', () => {
  it.each([
    { value: 117_600_000, expected: '117,6' },
    { value: -24_000_000, expected: '−24,0' },
    { value: 40_000, expected: '0,0' },
    { value: 60_000, expected: '0,1' },
    { value: -40_000, expected: '0,0' },
  ])('$value đồng shows $expected', ({ value, expected }) => {
    expect(formatMillions(value)).toBe(expected);
  });
});

describe('a value that shows as 0,0 has no sign and no colour', () => {
  it.each([-60_000, -40_000, 0, 40_000, 60_000])('%i đồng', (value) => {
    const isZeroOnScreen = formatMillions(value) === '0,0';
    expect(toneClass(value) === 'dim').toBe(isZeroOnScreen);
    expect(formatSignedMillions(value).startsWith('+')).toBe(value > 0 && !isZeroOnScreen);
  });
});

describe('scenarioLabel', () => {
  it.each([
    { scenario: { month: 1, bid: 'normal' } as Scenario, expected: 'Hốt đầu kỳ' },
    { scenario: { month: 1, bid: 'low' } as Scenario, expected: 'Hốt đầu kỳ, thăm thấp' },
    { scenario: { month: 13, bid: 'normal' } as Scenario, expected: 'Hốt tháng 13' },
    { scenario: { month: 25, bid: 'normal' } as Scenario, expected: 'Hốt chót' },
  ])('$expected', ({ scenario, expected }) => {
    expect(scenarioLabel(scenario, 25)).toBe(expected);
  });
});

describe('savingsLabel', () => {
  it.each([
    { rule: { kind: 'flat', ratePercent: 6 }, expected: 'Lãi cố định' },
    { rule: { kind: 'huMucTieu' }, expected: 'Hũ mục tiêu' },
    { rule: { kind: 'bestOffer', offers: [] }, expected: 'Săn lãi cao nhất' },
  ] as const)('names the $rule.kind rule $expected', ({ rule, expected }) => {
    expect(savingsLabel({ ...params, interestRule: rule as Params['interestRule'] })).toBe(expected);
  });
});

describe('renderResults', () => {
  const html = renderResults(view);

  it('pins the savings row first', () => {
    expect(rows(html.table)[0]).toContain('Lãi cố định');
  });

  it('compares with savings in words that fit every deposit mode', () => {
    expect(html.table).toContain('So với tiết kiệm');
    expect(html.table).not.toContain('hũ');
  });

  it('shows one row per scenario after the savings row', () => {
    expect(rows(html.table)).toHaveLength(scenarios.length + 1);
  });

  it('puts the "Lời nhất" badge only on the max profit row', () => {
    const all = [view.savings, ...view.outcomes];
    const best = all.reduce((top, outcome, index) => (outcome.profit > all[top]!.profit ? index : top), 0);
    rows(html.table).forEach((row, index) => expect(row.includes('Lời nhất')).toBe(index === best));
  });

  it('marks the hụi cells of the savings row as "không có", never as a dash', () => {
    expect(rows(html.table)[0]!.match(/class="na">không có</g)).toHaveLength(5);
    expect(rows(html.table)[0]).not.toContain('—');
  });

  it('shows the pot of month 13 with a normal bid as 108,0, with the unit only in the page lead', () => {
    expect(rows(html.table)[3]).toContain('<td>108,0</td>');
    expect(html.table).not.toMatch(/ (tr|triệu)<\/(td|span)>/);
  });

  it('marks a loss against savings with a red ▼ and a gain with a green ▲', () => {
    expect(rows(html.table)[1]).toMatch(/class="change bad">.*▼/);
    expect(rows(html.table)[4]).toMatch(/class="change good">.*▲/);
  });

  it('makes every figure in the verdict bold', () => {
    expect(html.verdict).toMatch(/bỏ ra <b class="figure">\d+,\d triệu<\/b>/);
  });

  it('writes the verdict without a + sign', () => {
    expect(html.verdict).not.toContain('+');
  });

  it('explains why both ways pay for one month less than the group size', () => {
    expect(html.verdict).toContain('trong 24 tháng. Dây hụi có 25 kỳ');
  });

  it('names the best scenario in the verdict', () => {
    expect(html.verdict).toContain('Hốt chót');
  });

  it('asks for a month instead of naming a winner when no month is chosen', () => {
    const result = renderResults({ ...view, outcomes: [] });
    expect(result.verdict).toContain('Bạn chưa chọn tháng hốt nào');
    expect(result.verdict).not.toContain('Không phương án hụi nào');
  });

  it('says savings win and badges only the savings row when no hụi scenario beats it', () => {
    const losing: Params = { ...params, normalBid: 0, fee: 10_000_000 };
    const result = renderResults({ params: losing, savings: simulateSavings(losing), outcomes: scenarios.map((s) => simulate(losing, s, false)) });
    expect(result.verdict).toContain('Không phương án hụi nào lời hơn gửi tiết kiệm');
    rows(result.table).forEach((row, index) => expect(row.includes('Lời nhất')).toBe(index === 0));
  });
});
