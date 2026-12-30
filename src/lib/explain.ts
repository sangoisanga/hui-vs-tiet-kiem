import { maturityDay, ownBid, potReceived, simulateSavings, type LedgerRow, type Outcome, type Params } from './hui';
import { renderMathInText, toTexNumber } from './math';
import { HU_MUC_TIEU_AVERAGE_MONTHS,HU_MUC_TIEU_BANDS, huMucTieuRate, type DepositStep } from './rates';
import { diffShownProfits, formatGainOrLoss,formatMillions, formatMoney, formatSignedMillions } from './render';

const m = (dong: number) => toTexNumber(formatMillions(dong));

export const formatRate = (ratePercent: number) => `${ratePercent.toLocaleString('vi-VN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;

export const describeSteps = (steps: DepositStep[], separator = ' → ') => (steps.length === 0 ? 'không gửi' : steps.map((step) => `${step.label} ${step.months} tháng ${formatRate(step.ratePercent)}`).join(separator));

const describeStepsInSentence = (steps: DepositStep[]) => describeSteps(steps, ', rồi ');

function compareSentence(outcome: Outcome, savings: Outcome): string {
  const delta = diffShownProfits(outcome, savings);
  if (Math.round(delta / 100_000) === 0) return 'bằng gửi tiết kiệm';
  return `${delta > 0 ? 'hơn' : 'kém'} gửi tiết kiệm ${formatMoney(Math.abs(delta))}`;
}

function savingsRuleSentence(params: Params, savings: Outcome): string {
  const end = maturityDay(params.members);
  const rule = params.interestRule;
  switch (rule.kind) {
    case 'flat':
      return `Mỗi lần gửi được tính lãi ${formatRate(rule.ratePercent)}/năm, từ ngày gửi đến ngày đáo hạn (ngày ${end}).`;
    case 'huMucTieu':
      return `Mỗi tháng, bạn mở một hũ mục tiêu và chọn kỳ hạn cho lãi cao nhất. Một hũ ${end} ngày chỉ có lãi ${formatRate(huMucTieuRate(end))}, nên bạn không chọn kỳ hạn này. Đến hạn, bạn gửi cả gốc và lãi vào hũ mới. Khoản gửi tháng 1: ${describeStepsInSentence(savings.ledger[0]?.steps ?? [])}.`;
    case 'bestOffer':
      return `Mỗi tháng, bạn gửi vào nơi trả lãi cao nhất cho số tháng còn lại. Đến hạn, bạn gửi tiếp cả gốc và lãi. Khoản gửi tháng 1: ${describeStepsInSentence(savings.ledger[0]?.steps ?? [])}.`;
  }
}

function savingsSteps(params: Params, savings: Outcome): string[] {
  return [
    `Trong ${params.members - 1} tháng, mỗi tháng bạn gửi ${formatMoney(params.contribution)}. Tổng tiền gửi là ${formatMoney(savings.out)}.`,
    savingsRuleSentence(params, savings),
    'Lãi tính theo số ngày thực gửi: $\\dfrac{\\sum (\\text{số tiền} \\times \\text{lãi suất} \\times \\text{số ngày})}{365}$. Khoản gửi sớm được tính lãi nhiều ngày hơn.',
    `Tổng lãi là ${formatMoney(savings.interest)}, dùng làm mốc để so với hụi.`,
  ];
}

const describeMonthRange = (from: number, to: number) => (from === to ? `Tháng ${from}` : `Từ tháng ${from} đến tháng ${to}`);

function huiSteps(params: Params, outcome: Outcome, savings: Outcome): string[] {
  const { month } = outcome.scenario;
  const bid = ownBid(params, outcome.scenario.bid);
  const live = `${describeMonthRange(1, month - 1)}, bạn là hụi sống (chưa hốt). Mỗi tháng, bạn đóng ${formatMoney(params.contribution - params.normalBid)} và giữ lại ${formatMoney(params.normalBid)} tiền thăm, tổng cộng giữ lại ${formatMoney(outcome.kept)}.`;
  const feeText = params.fee > 0 ? `, trừ tiền cò ${formatMoney(params.fee)}` : '';
  const payers = [
    month > 1 ? `${month - 1} người đã hốt đóng đủ ${formatMoney(params.contribution)}` : '',
    month < params.members ? `${params.members - month} người chưa hốt đóng ${formatMoney(params.contribution - bid)}` : '',
  ].filter(Boolean);
  const hot = `Tháng ${month}, bạn bỏ thăm ${formatMoney(bid)} và hốt. ${payers.join(', ')}${feeText}. Bạn nhận ${formatMoney(outcome.received)}.`;
  const dead = `${describeMonthRange(month + 1, params.members)}, bạn là hụi chết (đã hốt) và mỗi tháng đóng đủ ${formatMoney(params.contribution)}.`;
  const potSteps = outcome.ledger.find((row) => row.month === month)?.steps ?? [];
  return [
    month === 1 ? 'Bạn hốt ngay tháng 1, nên không có tháng nào đóng hụi sống.' : live,
    hot,
    month === params.members ? 'Bạn hốt kỳ cuối, nên không phải đóng hụi chết.' : dead,
    `Tiền thăm giữ lại ${formatMoney(outcome.kept)} trừ thăm trả ${formatMoney(outcome.bidPaid)}${feeText}, nên phần hụi ${formatGainOrLoss(outcome.huiGain)}.`,
    `Cách gửi tiền hốt: ${describeStepsInSentence(potSteps)}. Tổng lãi ngân hàng là ${formatMoney(outcome.interest)}. Tổng cộng bạn ${formatGainOrLoss(outcome.profit)}, ${compareSentence(outcome, savings)}.`,
  ];
}

export function plainSteps(params: Params, outcome: Outcome): string[] {
  const savings = simulateSavings(params);
  return outcome.scenario.month === 0 ? savingsSteps(params, savings) : huiSteps(params, outcome, savings);
}

export function interestNotes(params: Params): string[] {
  const n = params.members;
  const end = maturityDay(n);
  const maturitySign = Number.isInteger((n * 365) / 12) ? '=' : '\\approx';
  const base = [
    '$\\text{Lãi một khoản gửi} = \\dfrac{\\text{số tiền} \\times \\text{lãi suất} \\times \\text{số ngày}}{365}$ (Thông tư 14/2017/TT-NHNN).',
    `$\\text{Ngày đáo hạn} = \\dfrac{${n} \\times 365}{12} ${maturitySign} ${end}$.`,
    '$\\text{Ngày gửi tháng } t = \\dfrac{(t - 1) \\times 365}{12}$.',
  ];
  const rule = params.interestRule;
  switch (rule.kind) {
    case 'flat':
      return [...base, `Lãi suất ${formatRate(rule.ratePercent)} cho mọi khoản.`];
    case 'huMucTieu': {
      const bands = HU_MUC_TIEU_BANDS.map((band) => `${band.minDays}–${band.maxDays} ngày ${formatRate(band.ratePercent)}`).join(', ');
      return [...base, `Lãi hũ mục tiêu là bình quân theo ngày của các biểu lãi trong ${HU_MUC_TIEU_AVERAGE_MONTHS} tháng gần nhất: ${bands}.`, `Mỗi khoản gửi chọn chuỗi kỳ hạn hũ mục tiêu cho số tiền lớn nhất vào ngày ${end}. Đến hạn, cả gốc và lãi được gửi tiếp.`];
    }
    case 'bestOffer':
      return [...base, `Mỗi khoản gửi chọn chuỗi kỳ hạn cho số tiền lớn nhất vào ngày ${end}. Đến hạn, cả gốc và lãi được gửi tiếp.`];
  }
}

export interface Formula {
  label: string;
  expression: string;
  numbers: string;
  result: string;
}

function bankInterestFormula(outcome: Outcome): Formula {
  const deposits = outcome.ledger.filter((row) => row.steps.length > 0).length;
  return { label: 'Lãi ngân hàng', expression: 'tổng lãi các khoản gửi, xem bảng theo tháng', numbers: `${deposits} khoản gửi`, result: formatMillions(outcome.interest) };
}

export function formulas(params: Params, outcome: Outcome): Formula[] {
  const { members: n, contribution, fee } = params;
  const { scenario } = outcome;
  if (scenario.month === 0) {
    return [
      { label: 'Tiền gửi', expression: '$(N - 1) \\times M$', numbers: `$(${n} - 1) \\times ${m(contribution)}$`, result: formatMillions(outcome.out) },
      bankInterestFormula(outcome),
      { label: 'Lời', expression: 'lãi ngân hàng', numbers: `$${m(outcome.interest)}$`, result: formatSignedMillions(outcome.profit) },
    ];
  }
  const k = scenario.month;
  const bid = ownBid(params, scenario.bid);
  return [
    { label: 'Tiền hốt', expression: '$(k - 1) \\times M + (N - k) \\times (M - \\text{thăm}) - \\text{tiền cò}$', numbers: `$(${k} - 1) \\times ${m(contribution)} + (${n} - ${k}) \\times (${m(contribution)} - ${m(bid)}) - ${m(fee)}$`, result: formatMillions(potReceived(params, scenario)) },
    { label: 'Thăm giữ lại', expression: '$(k - 1) \\times \\text{thăm thường}$', numbers: `$(${k} - 1) \\times ${m(params.normalBid)}$`, result: formatMillions(outcome.kept) },
    { label: 'Thăm trả', expression: '$(N - k) \\times \\text{thăm của bạn}$', numbers: `$(${n} - ${k}) \\times ${m(bid)}$`, result: formatMillions(outcome.bidPaid) },
    { label: 'Lời từ hụi', expression: '$\\text{thăm giữ lại} - \\text{thăm trả} - \\text{tiền cò}$', numbers: `$${m(outcome.kept)} - ${m(outcome.bidPaid)} - ${m(fee)}$`, result: formatSignedMillions(outcome.huiGain) },
    bankInterestFormula(outcome),
    { label: 'Lời', expression: '$\\text{lời từ hụi} + \\text{lãi ngân hàng}$', numbers: `$${m(outcome.huiGain)} + ${m(outcome.interest)}$`, result: formatSignedMillions(outcome.profit) },
  ];
}

export function renderFormulas(list: Formula[]): string {
  const rows = list.map((formula) => `<div class="formula"><dt>${formula.label}</dt><dd class="formula-result">${formula.result}</dd><dd class="formula-expr">${renderMathInText(formula.expression)}</dd><dd class="formula-numbers">${renderMathInText(formula.numbers)}</dd></div>`);
  return `<dl class="formula-list">${rows.join('')}</dl>`;
}

const LEDGER_COLUMNS: { title: string; value: (row: LedgerRow) => number }[] = [
  { title: 'Đóng', value: (row) => row.paid },
  { title: 'Giữ lại', value: (row) => row.kept },
  { title: 'Nhận', value: (row) => row.received },
  { title: 'Thăm trả', value: (row) => row.bidPaid },
  { title: 'Tiền cò', value: (row) => row.fee },
  { title: 'Gửi', value: (row) => row.deposited },
  { title: 'Lãi', value: (row) => row.interest },
];

const cell = (dong: number) => `<td${dong === 0 ? ' class="dim"' : ''}>${formatMillions(dong, 2)}</td>`;

export function renderLedger(outcome: Outcome): string {
  const head = `<thead><tr><th scope="col">Tháng</th><th scope="col">Ngày</th>${LEDGER_COLUMNS.map((c) => `<th scope="col">${c.title}</th>`).join('')}<th scope="col">Tiền đang có</th><th scope="col" class="where">Gửi ở đâu</th></tr></thead>`;
  let onHand = 0;
  const body = outcome.ledger
    .map((row) => {
      onHand += row.kept + row.received;
      const isHot = row.received > 0;
      const where = row.steps.length === 0 ? '<td class="where dim">—</td>' : `<td class="where">${describeSteps(row.steps)}</td>`;
      return `<tr${isHot ? ' class="hot"' : ''}><th scope="row">${row.month}</th><td>${row.day}</td>${LEDGER_COLUMNS.map((c) => cell(c.value(row))).join('')}${cell(onHand)}${where}</tr>`;
    })
    .join('');
  const totals = LEDGER_COLUMNS.map((c) => outcome.ledger.reduce((sum, row) => sum + c.value(row), 0));
  const foot = `<tfoot><tr><th scope="row">Cộng</th><td></td>${totals.map(cell).join('')}<td></td><td></td></tr></tfoot>`;
  return `<table>${head}<tbody>${body}</tbody>${foot}</table>`;
}
