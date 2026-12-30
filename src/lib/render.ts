import { profitBars, profitCurve, type SegmentKind } from './chart';
import type { InterestRule, Outcome, Params, Scenario } from './hui';
import { emphasizeFigures } from './number-view';
import { scenarioKey } from './scenarios';

export interface ResultsView {
  params: Params;
  savings: Outcome;
  outcomes: Outcome[];
  selectedKey?: string;
}

export interface ResultsHtml {
  verdict: string;
  table: string;
}

const MILLION = 1_000_000;
const NOT_APPLICABLE = '<span class="na">không có</span>';
const SAVINGS_LABELS: Record<InterestRule['kind'], string> = { flat: 'Gửi tiết kiệm (lãi cố định)', huMucTieu: 'Gửi tiết kiệm (hũ mục tiêu)', bestOffer: 'Gửi tiết kiệm (săn lãi cao nhất)' };

export const savingsLabel = (params: Params) => SAVINGS_LABELS[params.interestRule.kind];

export function formatMillions(dong: number, digits = 1): string {
  const factor = 10 ** digits;
  const rounded = Math.round((dong / MILLION) * factor) / factor;
  const text = Math.abs(rounded).toLocaleString('vi-VN', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return rounded < 0 ? `−${text}` : text;
}

export const formatSignedMillions = (dong: number) => (Math.round(dong / 100_000) > 0 ? `+${formatMillions(dong)}` : formatMillions(dong));

export const formatMoney = (dong: number) => `${formatMillions(dong)} triệu`;

export const formatGainOrLoss = (dong: number) => (dong < 0 ? `lỗ ${formatMoney(-dong)}` : `lời ${formatMoney(dong)}`);

export const toneClass = (dong: number) => {
  const tenths = Math.round(dong / 100_000);
  if (tenths > 0) return 'pos';
  if (tenths < 0) return 'neg';
  return 'dim';
};

export function scenarioLabel(scenario: Scenario, members: number): string {
  let base = `Hốt tháng ${scenario.month}`;
  if (scenario.month === 1) base = 'Hốt đầu kỳ';
  else if (scenario.month === members) base = 'Hốt chót';
  return scenario.bid === 'low' ? `${base}, thăm thấp` : base;
}

const roundToShownTenth = (dong: number) => Math.round(dong / 100_000) * 100_000;

export const diffShownProfits = (outcome: Outcome, savings: Outcome) => roundToShownTenth(outcome.profit) - roundToShownTenth(savings.profit);

function deltaText(outcome: Outcome, savings: Outcome): string {
  const delta = diffShownProfits(outcome, savings);
  const tone = toneClass(delta);
  if (tone === 'dim') return '<span class="dim">bằng gửi tiết kiệm</span>';
  const word = tone === 'pos' ? 'hơn' : 'kém';
  return `<span class="${tone}">${word} gửi tiết kiệm ${formatMoney(Math.abs(delta))}</span>`;
}

export function buildChangeHtml(dong: number): string {
  const tone = toneClass(dong);
  const number = formatSignedMillions(dong);
  if (tone === 'dim') return `<span class="change">${number}</span>`;
  const isGain = tone === 'pos';
  return `<span class="change ${isGain ? 'good' : 'bad'}"><span class="arrow" aria-hidden="true">${isGain ? '▲' : '▼'}</span>${number}</span>`;
}

interface Row {
  label: string;
  isSavings: boolean;
  isBest: boolean;
  outcome: Outcome;
  bidText: string;
}

function buildRows(view: ResultsView): Row[] {
  const all = [view.savings, ...view.outcomes];
  const bestProfit = Math.max(...all.map((outcome) => outcome.profit));
  const bestIndex = all.findIndex((outcome) => outcome.profit === bestProfit);
  return all.map((outcome, index) => {
    const isSavings = index === 0;
    const ownBid = outcome.scenario.bid === 'low' ? view.params.lowBid : view.params.normalBid;
    return {
      label: outcomeLabel(outcome, view.params),
      isSavings,
      isBest: index === bestIndex,
      outcome,
      bidText: isSavings ? `gửi ${formatMoney(view.params.contribution)}/tháng` : `tháng ${outcome.scenario.month}, thăm ${formatMoney(ownBid)}`,
    };
  });
}

const badge = (row: Row) => (row.isBest ? ' <span class="badge">Lời nhất</span>' : '');

const money = (row: Row, dong: number) => (row.isSavings ? NOT_APPLICABLE : formatMillions(dong));

const signed = (dong: number) => `<span class="${toneClass(dong)}">${formatSignedMillions(dong)}</span>`;

function tableRow(row: Row, savings: Outcome, selectedKey: string | undefined): string {
  const o = row.outcome;
  const cells = [
    `<strong>${signed(o.profit)}</strong>`,
    row.isSavings ? NOT_APPLICABLE : buildChangeHtml(diffShownProfits(o, savings)),
    row.isSavings ? NOT_APPLICABLE : signed(o.huiGain),
    formatMillions(o.interest),
    money(row, o.received),
    money(row, o.bidPaid),
    money(row, o.fee),
  ];
  const rowClass = [row.isSavings ? 'savings' : 'hui', row.isBest ? 'best' : ''].filter(Boolean).join(' ');
  const isSelected = scenarioKey(o.scenario) === selectedKey;
  const select = `<button type="button" class="row-select" aria-pressed="${isSelected}">${row.label}</button>`;
  return `<tr class="${rowClass}" data-month="${o.scenario.month}" data-bid="${o.scenario.bid}" data-selected="${isSelected}"><th scope="row">${select}${badge(row)}<small>${row.bidText}</small></th>${cells.map((cell) => `<td>${cell}</td>`).join('')}</tr>`;
}

const TABLE_HEAD = ['Phương án', 'Lời', 'So với tiết kiệm', 'Lời từ hụi', 'Lãi ngân hàng', 'Tiền hốt', 'Thăm trả', 'Tiền cò'];

function verdict(rows: Row[], view: ResultsView): string {
  const best = rows.find((row) => row.isBest)!;
  const savingsText = `${savingsLabel(view.params)} lời ${formatMoney(view.savings.profit)}.`;
  if (view.outcomes.length === 0) return emphasizeFigures(`${savingsText} Bạn chưa chọn tháng hốt nào. Thêm một tháng để so sánh.`);
  const spent = `Cả hai cách cùng bỏ ra ${formatMoney(view.savings.out)} trong ${view.params.members - 1} tháng. Dây hụi có ${view.params.members} kỳ, nhưng tháng hốt bạn nhận tiền nên không đóng.`;
  if (best.isSavings) return emphasizeFigures(`${spent} ${savingsText} Không phương án hụi nào lời hơn gửi tiết kiệm.`);
  return emphasizeFigures(`${spent} ${savingsText} Lời nhất là <b>${best.label}</b> với ${formatMoney(best.outcome.profit)}, ${deltaText(best.outcome, view.savings)}.`);
}

export function renderResults(view: ResultsView): ResultsHtml {
  const rows = buildRows(view);
  const head = `<thead><tr>${TABLE_HEAD.map((title, index) => `<th scope="col"${index === 0 ? ' class="corner"' : ''}>${title}</th>`).join('')}</tr></thead>`;
  const body = `<tbody>${rows.map((row) => tableRow(row, view.savings, view.selectedKey)).join('')}</tbody>`;
  return {
    verdict: verdict(rows, view),
    table: `<table>${head}${body}</table>`,
  };
}

export function outcomeLabel(outcome: Outcome, params: Params): string {
  return outcome.scenario.month === 0 ? savingsLabel(params) : scenarioLabel(outcome.scenario, params.members);
}

export const describeAssumptions = (params: Params) => `${params.members} phần, mức hụi ${formatMoney(params.contribution)}, thăm ${formatMoney(params.normalBid)}, tiền cò ${formatMoney(params.fee)}, ${savingsLabel(params)}`;

const px = (value: number) => value.toFixed(2);

export function renderBars(view: ResultsView): string {
  const layout = profitBars([view.savings, ...view.outcomes], view.savings.profit, 100);
  const hasOffset = layout.bars.some((bar) => bar.segments.some((segment) => segment.kind === 'offset'));
  const legend = `<p class="bar-legend"><span class="legend-item"><span class="swatch seg-hui"></span>Lời từ hụi, tính từ 0</span><span class="legend-item"><span class="swatch seg-interest"></span>Lãi ngân hàng, cộng tiếp đến tổng lời</span>${hasOffset ? '<span class="legend-item"><span class="swatch seg-offset"></span>Lãi ngân hàng bù phần lỗ hụi</span>' : ''}<span class="legend-item"><svg width="24" height="10" aria-hidden="true"><line class="baseline-line" x1="0" x2="24" y1="5" y2="5" /></svg>${savingsLabel(view.params)} lời ${formatMoney(view.savings.profit)}</span></p>`;
  const laneY: Record<SegmentKind, number> = { hui: 3, offset: 15, interest: 15 };
  const rows = layout.bars.map(({ outcome, segments }) => {
    const isSelected = scenarioKey(outcome.scenario) === view.selectedKey;
    const rects = segments.map((segment) => `<rect class="seg-${segment.kind}" x="${px(segment.x)}" y="${laneY[segment.kind]}" width="${px(Math.max(segment.width, 0.4))}" height="10" />`).join('');
    const track = `<svg class="bartrack" viewBox="0 0 100 28" preserveAspectRatio="none" aria-hidden="true">${rects}<line class="zero-line" x1="${px(layout.zeroX)}" x2="${px(layout.zeroX)}" y1="0" y2="28" vector-effect="non-scaling-stroke" /><line class="baseline-line" x1="${px(layout.baselineX)}" x2="${px(layout.baselineX)}" y1="0" y2="28" vector-effect="non-scaling-stroke" /></svg>`;
    return `<button type="button" class="barrow" aria-pressed="${isSelected}" data-month="${outcome.scenario.month}" data-bid="${outcome.scenario.bid}"><span class="barlabel">${outcomeLabel(outcome, view.params)}</span>${track}<span class="barval ${toneClass(outcome.profit)}">${formatSignedMillions(outcome.profit)}</span></button>`;
  });
  return legend + rows.join('');
}

const curveTicks = (members: number) => [1, ...Array.from({ length: Math.floor(members / 6) }, (_, i) => (i + 1) * 6).filter((month) => month <= members - 3), members];

export function renderCurve(view: ResultsView, keptToSavings: boolean, width: number, height: number): { svg: string; note: string } {
  const fitLeftMargin = (profits: number[]) => Math.max(44, ...profits.map((profit) => formatMillions(profit).length * 8 + 12));
  const curve = profitCurve(view.params, keptToSavings, width, height, view.outcomes.map((o) => o.profit), fitLeftMargin);
  const { plot } = curve;
  const axisLabelYs = [curve.zeroY, curve.baselineY];
  const rangeLabels = curve.profitRange
    .filter((profit) => axisLabelYs.every((y) => Math.abs(curve.yOf(profit) - y) >= 14))
    .map((profit) => `<text class="axis" x="${plot.left - 6}" y="${px(curve.yOf(profit) + 4)}" text-anchor="end">${formatMillions(profit)}</text>`)
    .join('');
  const path = curve.points.map((point, i) => `${i === 0 ? 'M' : 'L'}${px(point.x)},${px(point.y)}`).join(' ');
  const ticks = curveTicks(view.params.members)
    .map((month) => `<text class="axis" x="${px(curve.xOf(month))}" y="${px(plot.bottom + 18)}" text-anchor="middle">${month}</text>`)
    .join('');
  const dots = [...view.outcomes]
    .map((o) => {
      const isSelected = scenarioKey(o.scenario) === view.selectedKey;
      return `<circle class="dot ${o.scenario.bid}${isSelected ? ' selected' : ''}" cx="${px(curve.xOf(o.scenario.month))}" cy="${px(curve.yOf(o.profit))}" r="${isSelected ? 7 : 5}" role="button" tabindex="0" aria-pressed="${isSelected}" data-month="${o.scenario.month}" data-bid="${o.scenario.bid}"><title>${scenarioLabel(o.scenario, view.params.members)}: ${formatGainOrLoss(o.profit)}</title></circle>`;
    })
    .join('');
  let breakEven = '';
  if (curve.breakEvenMonth !== null) {
    const x = curve.xOf(curve.breakEvenMonth);
    const isNearRightEdge = x > plot.right - 60;
    breakEven = `<line class="break-even" x1="${px(x)}" x2="${px(x)}" y1="${px(plot.top)}" y2="${px(plot.bottom)}" /><text class="axis strong" text-anchor="${isNearRightEdge ? 'end' : 'start'}" x="${px(isNearRightEdge ? x - 6 : x + 6)}" y="${px(plot.bottom - 6)}">tháng ${curve.breakEvenMonth}</text>`;
  }
  const svg = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="group" aria-label="Lời theo tháng hốt, thăm thường">
    <line class="zero-line" x1="${plot.left}" x2="${plot.right}" y1="${px(curve.zeroY)}" y2="${px(curve.zeroY)}" />
    <text class="axis" x="${plot.left - 6}" y="${px(curve.zeroY + 4)}" text-anchor="end">0</text>
    <line class="baseline-line" x1="${plot.left}" x2="${plot.right}" y1="${px(curve.baselineY)}" y2="${px(curve.baselineY)}" />
    <text class="axis sav" x="${plot.left - 6}" y="${px(curve.baselineY + 4)}" text-anchor="end">${formatMillions(curve.baselineProfit)}</text>
    ${rangeLabels}
    ${breakEven}
    <path class="curve-line" d="${path}" />
    ${dots}
    ${ticks}
  </svg>`;
  const lowBidNote = view.outcomes.some((o) => o.scenario.bid === 'low') ? ' Chấm rỗng là thăm thấp.' : '';
  const note =
    curve.breakEvenMonth === null
      ? 'Với thăm thường, không tháng hốt nào lời hơn gửi tiết kiệm.'
      : `Với thăm thường, tháng hốt sớm nhất lời hơn gửi tiết kiệm là tháng ${curve.breakEvenMonth}. Trục ngang là tháng hốt. Đường nét đứt là lời khi gửi tiết kiệm. Mỗi chấm là một tháng bạn chọn.`;
  return { svg, note: note + lowBidNote };
}

export function renderChips(scenarios: Scenario[], members: number): string {
  return scenarios
    .map((s) => {
      const isLast = s.month === members;
      const [currentBid, nextBid] = s.bid === 'low' ? ['thăm thấp', 'thăm thường'] : ['thăm thường', 'thăm thấp'];
      const toggle = isLast
        ? '<span class="chip-bid dim">không cần bỏ thăm</span>'
        : `<button type="button" class="chip-bid" data-action="toggle" aria-label="${currentBid}, đổi tháng ${s.month} sang ${nextBid}">${currentBid} <span aria-hidden="true">⇄</span></button>`;
      return `<li class="chip ${s.bid}" data-month="${s.month}" data-bid="${s.bid}"><span class="chip-month">Tháng ${s.month}</span>${toggle}<button type="button" class="chip-remove" data-action="remove" aria-label="Xóa tháng ${s.month}${s.bid === 'low' ? ' thăm thấp' : ''}">×</button></li>`;
    })
    .join('');
}

export const toDong = (millions: number) => Math.round(millions * MILLION);
