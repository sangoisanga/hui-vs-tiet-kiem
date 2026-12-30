import { describe, expect, it } from 'vitest';
import { simulate, simulateSavings, type Params, type Scenario } from './hui';
import { formatMillions, formatSignedMillions, renderCurve, renderResults, savingsLabel, scenarioLabel, toneClass } from './render';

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
    { rule: { kind: 'flat', ratePercent: 6 }, expected: 'Gửi tiết kiệm (lãi cố định)' },
    { rule: { kind: 'huMucTieu' }, expected: 'Gửi tiết kiệm (hũ mục tiêu)' },
    { rule: { kind: 'bestOffer', offers: [] }, expected: 'Gửi tiết kiệm (săn lãi cao nhất)' },
  ] as const)('names the $rule.kind rule $expected', ({ rule, expected }) => {
    expect(savingsLabel({ ...params, interestRule: rule as Params['interestRule'] })).toBe(expected);
  });
});

describe('renderResults', () => {
  const html = renderResults(view);

  it('pins the savings row first', () => {
    expect(rows(html.table)[0]).toContain('Gửi tiết kiệm (lãi cố định)');
  });

  it('shows a difference that matches the two rounded profits', () => {
    const savings = { ...view.savings, profit: 9_460_000 };
    const best = { ...view.outcomes[3]!, profit: 23_540_000 };
    const result = renderResults({ params, savings, outcomes: [best] });
    expect(rows(result.table)[1]).toContain('+14,0');
    expect(result.verdict).toContain('hơn gửi tiết kiệm <b class="figure">14,0 triệu</b>');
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

  it('names the best scenario in the verdict and says what it beats', () => {
    expect(html.verdict).toContain('Hốt chót');
    expect(html.verdict).toContain('hơn gửi tiết kiệm <b class="figure">');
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

describe('renderCurve', () => {
  const curveOf = (changes: Partial<Params>, outcomes = view.outcomes) => {
    const changed = { ...params, ...changes };
    return renderCurve({ params: changed, savings: simulateSavings(changed), outcomes }, false, 600, 240);
  };

  it('explains the hollow dot only when a low bid is chosen', () => {
    expect(curveOf({}).note).toContain('Chấm rỗng là thăm thấp');
    expect(curveOf({}, view.outcomes.filter((o) => o.scenario.bid === 'normal')).note).not.toContain('Chấm rỗng');
  });

  it('widens the left margin so a long axis value stays inside the chart', () => {
    const readLeftMargin = (changes: Partial<Params>) => Number(curveOf(changes).svg.match(/class="zero-line" x1="(\d+)"/)![1]);
    expect(readLeftMargin({})).toBe(52);
    expect(readLeftMargin({ contribution: 50_000_000_000 })).toBeGreaterThan(80);
  });

  it('labels the highest and lowest profit on the y axis', () => {
    const { svg } = curveOf({});
    const profits = view.outcomes.map((o) => o.profit);
    expect(svg).toContain(`>${formatMillions(Math.max(...profits))}</text>`);
    expect(svg).toContain(`>${formatMillions(simulate(params, { month: 1, bid: 'normal' }, false).profit)}</text>`);
  });

  it('puts the break-even label at the bottom, clear of the line', () => {
    expect(curveOf({ normalBid: 0 }).svg).toContain('y="206.00">tháng 1</text>');
  });
});
