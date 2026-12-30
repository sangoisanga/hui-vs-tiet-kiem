import { describe, expect, it } from 'vitest';
import { formulas, interestNotes, plainSteps, renderFormulas, renderLedger } from './explain';
import { simulate, simulateSavings, type Params } from './hui';
import { formatMillions } from './render';
import type { Offer } from './rates';

const params: Params = { members: 25, contribution: 5_000_000, normalBid: 1_000_000, lowBid: 100_000, fee: 0, interestRule: { kind: 'flat', ratePercent: 6 } };

describe('plainSteps', () => {
  it('uses the pot and the kept money for month 13', () => {
    const text = plainSteps(params, simulate(params, { month: 13, bid: 'normal' }, false)).join(' ');
    expect(text).toContain('108,0 triệu');
    expect(text).toContain('12,0 triệu');
  });

  it.each([1, 2, 13, 24, 25])('never writes an empty or backwards month range or "0 người" for month %i', (month) => {
    const text = plainSteps(params, simulate(params, { month, bid: 'normal' }, false)).join(' ');
    expect(text).not.toContain('0 người');
    for (const [, from, to] of text.matchAll(/[Tt]ừ tháng (\d+) đến tháng (\d+)/g)) {
      expect(Number(from)).toBeLessThan(Number(to));
    }
  });

  it('mentions the fee when there is one', () => {
    expect(plainSteps({ ...params, fee: 500_000 }, simulate({ ...params, fee: 500_000 }, { month: 13, bid: 'normal' }, false)).join(' ')).toContain('tiền cò 0,5 triệu');
  });

  it.each([
    { name: 'month 1, low bid', scenario: { month: 1, bid: 'low' } as const },
    { name: 'month 13', scenario: { month: 13, bid: 'normal' } as const },
    { name: 'month 25', scenario: { month: 25, bid: 'normal' } as const },
  ])('writes $name in words, without "tr", "th", + or →', ({ scenario }) => {
    const huMucTieu: Params = { ...params, interestRule: { kind: 'huMucTieu' } };
    const text = plainSteps(huMucTieu, simulate(huMucTieu, scenario, false)).join(' ');
    expect(text).not.toMatch(/(?<!\p{L})(tr|th)(?!\p{L})|\+|→/u);
  });

  it('writes a hụi loss as "lỗ"', () => {
    const text = plainSteps(params, simulate(params, { month: 1, bid: 'normal' }, false)).join(' ');
    expect(text).toMatch(/phần hụi lỗ \d+,\d triệu/);
  });

  it('explains savings as the baseline', () => {
    const text = plainSteps(params, simulateSavings(params)).join(' ');
    expect(text).toContain(`${formatMillions(simulateSavings(params).interest)} triệu`);
  });
});

describe('formulas', () => {
  const month13 = simulate(params, { month: 13, bid: 'normal' }, false);
  const byLabel = (label: string) => formulas(params, month13).find((formula) => formula.label === label)!;

  it.each([
    { label: 'Tiền hốt', numbers: '$(13 - 1) \\times 5{,}0 + (25 - 13) \\times (5{,}0 - 1{,}0) - 0{,}0$', result: '108,0' },
    { label: 'Thăm giữ lại', numbers: '$(13 - 1) \\times 1{,}0$', result: '12,0' },
    { label: 'Thăm trả', numbers: '$(25 - 13) \\times 1{,}0$', result: '12,0' },
    { label: 'Lời từ hụi', numbers: '$12{,}0 - 12{,}0 - 0{,}0$', result: '0,0' },
  ])('fills $label for month 13', ({ label, numbers, result }) => {
    expect(byLabel(label)).toMatchObject({ numbers, result });
  });

  it('ends with the total profit as lời từ hụi plus bank interest', () => {
    const total = formulas(params, month13).at(-1)!;
    expect(total.label).toBe('Lời');
    expect(total.result).toBe(`+${formatMillions(month13.profit)}`);
  });

  it('gives savings its deposit, interest and profit rows', () => {
    expect(formulas(params, simulateSavings(params)).map((formula) => formula.label)).toEqual(['Tiền gửi', 'Lãi ngân hàng', 'Lời']);
  });

  it('renders each formula as a row with the result first', () => {
    const html = renderFormulas(formulas(params, month13));
    expect(html.match(/class="formula"/g)).toHaveLength(6);
    expect(html).toContain('<dd class="formula-result">108,0</dd>');
  });

});

describe('interestNotes', () => {
  it.each([
    { members: 25, expected: '\\approx 760$' },
    { members: 24, expected: '= 730$' },
  ])('shows the maturity day of $members months with the right sign', ({ members, expected }) => {
    expect(interestNotes({ ...params, members }).join(' ')).toContain(expected);
  });

  it('gives each formula its own note', () => {
    for (const note of interestNotes(params)) expect(note.match(/\$[^$]+\$/g)?.length ?? 0).toBeLessThanOrEqual(1);
  });
});

describe('deposit modes', () => {
  const huMucTieu: Params = { ...params, interestRule: { kind: 'huMucTieu' } };
  const testOffers: Offer[] = [{ label: 'Bank A', bank: 'Test bank', months: [6, 7, 12, 13, 18], ratePercent: 8, minAmount: 100_000, sourceId: 'vpbankRates' }];
  const bestOffer: Params = { ...params, interestRule: { kind: 'bestOffer', offers: testOffers } };

  it('names the Hũ Mục Tiêu chain for savings', () => {
    expect(plainSteps(huMucTieu, simulateSavings(huMucTieu)).join(' ')).toMatch(/Hũ mục tiêu \d+ tháng 7,26%/);
  });

  it('lists the Hũ Mục Tiêu bands in the formulas', () => {
    const notes = interestNotes(huMucTieu).join(' ');
    expect(notes).toContain('bình quân theo ngày');
    expect(notes).toContain('7–30 ngày 0,40%');
  });

  it('explains the best-offer chain for savings', () => {
    const text = plainSteps(bestOffer, simulateSavings(bestOffer)).join(' ');
    expect(text).toContain('lãi cao nhất');
    expect(text).toMatch(/Bank A \d+ tháng 8,00%/);
  });

  it('shows where each deposit goes in the ledger', () => {
    const html = renderLedger(simulateSavings(bestOffer));
    expect(html).toContain('Gửi ở đâu');
    expect(html).toMatch(/Bank A \d+ tháng 8,00%/);
  });

  it('describes the pot deposit in the plain steps', () => {
    expect(plainSteps(huMucTieu, simulate(huMucTieu, { month: 13, bid: 'normal' }, false)).join(' ')).toContain('Hũ mục tiêu 13 tháng 6,84%');
  });
});

describe('renderLedger', () => {
  it.each([1, 13, 25])('has one row per month plus a total row that matches the outcome for month %i', (month) => {
    const outcome = simulate({ ...params, fee: 300_000 }, { month, bid: 'normal' }, true);
    const html = renderLedger(outcome);
    const bodyRows = html.split('<tbody>')[1]!.split('</tbody>')[0]!.split('<tr').slice(1);
    expect(bodyRows).toHaveLength(params.members);
    const totalRow = html.split('<tfoot>')[1]!;
    for (const total of [outcome.paid, outcome.kept, outcome.received, outcome.bidPaid, outcome.fee, outcome.interest]) {
      expect(totalRow).toContain(formatMillions(total, 2));
    }
  });

  it('has the savings deposits as rows', () => {
    const outcome = simulateSavings(params);
    const bodyRows = renderLedger(outcome).split('<tbody>')[1]!.split('</tbody>')[0]!.split('<tr').slice(1);
    expect(bodyRows).toHaveLength(params.members - 1);
  });
});
