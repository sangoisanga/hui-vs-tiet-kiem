import { formulas, interestNotes, plainSteps, renderFormulas, renderLedger } from '../lib/explain';
import { simulate, simulateSavings, type BidKind, type InterestRule, type Outcome, type Params } from '../lib/hui';
import { emphasizeFigures } from '../lib/number-view';
import { DEFAULT_OFFERS } from '../lib/rates';
import { outcomeLabel, renderBars, renderChips, renderCurve, renderResults, toDong } from '../lib/render';
import { DEFAULT_SCENARIOS, scenarioKey, scenarioReducer, type PresetPosition, type ScenarioAction, type ScenarioState } from '../lib/scenarios';

const NUMBER_FIELDS = ['members', 'contribution', 'normalBid', 'lowBid', 'fee'] as const;
const offerInputs = Array.from(document.querySelectorAll<HTMLInputElement>('.offer-rate'));
const modeInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="depositMode"]'));

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const numberInput = (id: string) => byId<HTMLInputElement>(id);

const chipList = byId<HTMLUListElement>('chips');
const monthInput = numberInput('month-input');
const monthError = byId<HTMLParagraphElement>('month-error');
const keptToSavingsInput = numberInput('keptToSavings');

const curveBox = byId('profit-curve');

let scenarioState: ScenarioState = { members: 25, scenarios: DEFAULT_SCENARIOS, error: null };
let selectedKey: string | null = null;

function readInput(input: HTMLInputElement): number {
  const value = Number.parseFloat(input.value);
  return Number.isFinite(value) && value >= 0 ? value : Number(input.dataset.default);
}

const readNumber = (id: string) => readInput(numberInput(id));

function readInterestRule(): InterestRule {
  const mode = modeInputs.find((input) => input.checked)?.value;
  if (mode !== 'bestOffer') return { kind: 'huMucTieu' };
  return { kind: 'bestOffer', offers: DEFAULT_OFFERS.map((offer, index) => ({ ...offer, ratePercent: readInput(offerInputs[index]!) })) };
}

function readParams(): Params {
  const members = Math.min(60, Math.max(3, Math.round(readNumber('members'))));
  const contribution = toDong(readNumber('contribution'));
  return {
    members,
    contribution,
    normalBid: Math.min(contribution, toDong(readNumber('normalBid'))),
    lowBid: Math.min(contribution, toDong(readNumber('lowBid'))),
    fee: toDong(readNumber('fee')),
    interestRule: readInterestRule(),
  };
}

function render(): void {
  const params = readParams();
  if (params.members !== scenarioState.members) scenarioState = scenarioReducer(scenarioState, { type: 'setMembers', members: params.members });
  monthInput.max = String(params.members);
  monthError.textContent = scenarioState.error ?? '';
  chipList.innerHTML = renderChips(scenarioState.scenarios, params.members);

  const keptToSavings = keptToSavingsInput.checked;
  const savings = simulateSavings(params);
  const outcomes = scenarioState.scenarios.map((scenario) => simulate(params, scenario, keptToSavings));
  const selected = selectedOutcome(savings, outcomes);
  const view = { params, savings, outcomes, selectedKey: scenarioKey(selected.scenario) };

  const html = renderResults(view);
  byId('verdict').innerHTML = html.verdict;
  byId('results-table').innerHTML = html.table;
  byId('results-cards').innerHTML = html.cards;
  byId('profit-bars').innerHTML = renderBars(view);

  const curve = renderCurve(view, keptToSavings, curveBox.clientWidth, 240);
  curveBox.innerHTML = curve.svg;
  byId('curve-note').textContent = curve.note;

  byId('explain-title').textContent = `Cách tính: ${outcomeLabel(selected, params)}`;
  byId('plain-steps').innerHTML = plainSteps(params, selected).map((step) => `<li>${emphasizeFigures(step)}</li>`).join('');
  byId('formula-lines').innerHTML = renderFormulas(formulas(params, selected));
  byId('formula-notes').innerHTML = interestNotes(params).map((note) => `<li>${emphasizeFigures(note)}</li>`).join('');
  byId('ledger').innerHTML = renderLedger(selected);
}

function selectedOutcome(savings: Outcome, outcomes: Outcome[]): Outcome {
  const all = [savings, ...outcomes];
  const match = all.find((outcome) => scenarioKey(outcome.scenario) === selectedKey);
  if (match) return match;
  return outcomes.reduce((best, outcome) => (outcome.profit > best.profit ? outcome : best), outcomes[0] ?? savings);
}

function selectFrom(target: EventTarget | null): void {
  const element = (target as HTMLElement | null)?.closest<HTMLElement>('.barrow, #results-table tbody tr, #results-cards .card');
  if (!element) return;
  selectedKey = `${element.dataset.month}-${element.dataset.bid}`;
  render();
}

const selectionAreas = ['profit-bars', 'results-table', 'results-cards'].map((id) => byId(id));
selectionAreas.forEach((area) => {
  area.addEventListener('click', (event) => {
    if ((event.target as HTMLElement).closest('summary')) return;
    selectFrom(event.target);
  });
  area.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    const focusedKey = (event.target as HTMLElement).dataset;
    selectFrom(event.target);
    area.querySelector<HTMLElement>(`[data-month="${focusedKey.month}"][data-bid="${focusedKey.bid}"]`)?.focus();
  });
});

new ResizeObserver(() => render()).observe(curveBox);

const panel = document.querySelector<HTMLElement>('.panel')!;
const PANEL_GAP = 16;

// A panel taller than the screen sticks by its bottom edge, so it never needs its own scrollbar.
function updatePanelTop(): void {
  const top = Math.min(PANEL_GAP, window.innerHeight - panel.offsetHeight - PANEL_GAP);
  document.documentElement.style.setProperty('--panel-top', `${top}px`);
}

new ResizeObserver(updatePanelTop).observe(panel);
window.addEventListener('resize', updatePanelTop);

function dispatch(action: ScenarioAction): void {
  scenarioState = scenarioReducer(scenarioState, action);
  render();
}

function focusChipAt(index: number): void {
  const chips = chipList.querySelectorAll<HTMLLIElement>('.chip');
  const target = chips[Math.min(index, chips.length - 1)]?.querySelector<HTMLButtonElement>('button');
  (target ?? monthInput).focus();
}

chipList.addEventListener('click', (event) => {
  const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button[data-action]');
  const chip = button?.closest<HTMLLIElement>('.chip');
  if (!button || !chip) return;
  const month = Number(chip.dataset.month);
  const bid = chip.dataset.bid as BidKind;
  if (button.dataset.action === 'remove') {
    const index = Array.from(chipList.children).indexOf(chip);
    dispatch({ type: 'remove', month, bid });
    focusChipAt(index);
    return;
  }
  dispatch({ type: 'toggleBid', month, bid });
  chipList.querySelector<HTMLButtonElement>(`.chip[data-month="${month}"] [data-action="toggle"]`)?.focus();
});

byId<HTMLFormElement>('add-month').addEventListener('submit', (event) => {
  event.preventDefault();
  dispatch({ type: 'add', month: Number.parseFloat(monthInput.value) });
  if (!scenarioState.error) monthInput.value = '';
});

document.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((button) => {
  button.addEventListener('click', () => dispatch({ type: 'preset', position: button.dataset.preset as PresetPosition }));
});

NUMBER_FIELDS.forEach((id) => numberInput(id).addEventListener('input', render));
offerInputs.forEach((input) => input.addEventListener('input', render));
modeInputs.forEach((input) => input.addEventListener('change', render));
keptToSavingsInput.addEventListener('change', render);

byId('reset').addEventListener('click', () => {
  NUMBER_FIELDS.forEach((id) => {
    const input = numberInput(id);
    input.value = input.dataset.default ?? '';
  });
  offerInputs.forEach((input) => {
    input.value = input.dataset.default ?? '';
  });
  modeInputs.forEach((input) => {
    input.checked = input.dataset.default === 'true';
  });
  keptToSavingsInput.checked = false;
  scenarioState = { members: 25, scenarios: DEFAULT_SCENARIOS, error: null };
  selectedKey = null;
  render();
});

render();
