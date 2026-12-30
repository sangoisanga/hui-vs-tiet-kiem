import { formulas, interestNotes, plainSteps, renderFormulas, renderLedger } from '../lib/explain';
import { describeFieldError, type FieldLimits } from '../lib/field-limits';
import { simulate, simulateSavings, type BidKind, type InterestRule, type Outcome, type Params } from '../lib/hui';
import { renderMathInText } from '../lib/math';
import { emphasizeFigures } from '../lib/number-view';
import { DEFAULT_OFFERS } from '../lib/rates';
import { describeAssumptions, outcomeLabel, renderBars, renderChips, renderCurve, renderResults, toDong } from '../lib/render';
import { buildDefaultScenarios, scenarioKey, scenarioReducer, type PresetPosition, type ScenarioAction, type ScenarioState } from '../lib/scenarios';

const NUMBER_FIELDS = ['members', 'contribution', 'normalBid', 'lowBid', 'fee'] as const;
const offerInputs = Array.from(document.querySelectorAll<HTMLInputElement>('.offer-rate'));
const modeInputs = Array.from(document.querySelectorAll<HTMLInputElement>('input[name="depositMode"]'));

const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const numberInput = (id: string) => byId<HTMLInputElement>(id);

const chipList = byId<HTMLUListElement>('chips');
const monthInput = numberInput('month-input');
const monthError = byId<HTMLParagraphElement>('month-error');
const keptToSavingsInput = numberInput('keptToSavings');

const profitBars = byId('profit-bars');
const curveBox = byId('profit-curve');
const presetButtons = document.querySelectorAll<HTMLButtonElement>('[data-preset]');
const readPresetAction = (button: HTMLButtonElement): ScenarioAction => ({ type: 'preset', position: button.dataset.preset as PresetPosition });

const numberInputs = [...NUMBER_FIELDS.map(numberInput), ...offerInputs];
const lastValidValues = new Map<HTMLInputElement, number>();

const readLimits = (input: HTMLInputElement): FieldLimits => ({ min: Number(input.min), max: input.max === '' ? undefined : Number(input.max), isWholeNumber: input.step === '1' });

function readInput(input: HTMLInputElement): number {
  const limits = readLimits(input);
  if (describeFieldError(input.value, limits) === null) lastValidValues.set(input, Number.parseFloat(input.value));
  return Math.min(limits.max ?? Infinity, lastValidValues.get(input) ?? Number(input.dataset.default));
}

function showFieldErrors(inputs: HTMLInputElement[]): void {
  inputs.forEach((input) => {
    const error = describeFieldError(input.value, readLimits(input));
    input.setAttribute('aria-invalid', String(error !== null));
    byId(`${input.id}-error`).textContent = error === null ? '' : `${error}. Kết quả đang dùng ${readInput(input).toLocaleString('vi-VN')}.`;
  });
}

const readNumber = (id: string) => readInput(numberInput(id));

function readInterestRule(): InterestRule {
  const mode = modeInputs.find((input) => input.checked)?.value;
  if (mode !== 'bestOffer') return { kind: 'huMucTieu' };
  return { kind: 'bestOffer', offers: DEFAULT_OFFERS.map((offer, index) => ({ ...offer, ratePercent: readInput(offerInputs[index]!) })) };
}

function readParams(): Params {
  const contribution = readNumber('contribution');
  numberInput('normalBid').max = String(contribution);
  numberInput('lowBid').max = String(contribution);
  return {
    members: readNumber('members'),
    contribution: toDong(contribution),
    normalBid: toDong(readNumber('normalBid')),
    lowBid: toDong(readNumber('lowBid')),
    fee: toDong(readNumber('fee')),
    interestRule: readInterestRule(),
  };
}

function buildDefaultScenarioState(): ScenarioState {
  const { members } = readParams();
  return { members, scenarios: buildDefaultScenarios(members), error: null };
}

let scenarioState = buildDefaultScenarioState();
let selectedKey: string | null = null;

function render(): void {
  const params = readParams();
  if (params.members !== scenarioState.members) scenarioState = scenarioReducer(scenarioState, { type: 'setMembers', members: params.members });
  monthInput.max = String(params.members);
  monthError.textContent = scenarioState.error ?? '';
  monthInput.setAttribute('aria-invalid', String(scenarioState.error !== null));
  presetButtons.forEach((button) => button.setAttribute('aria-disabled', String(scenarioReducer(scenarioState, readPresetAction(button)).error !== null)));
  chipList.innerHTML = renderChips(scenarioState.scenarios, params.members);

  const keptToSavings = keptToSavingsInput.checked;
  const savings = simulateSavings(params);
  const outcomes = scenarioState.scenarios.map((scenario) => simulate(params, scenario, keptToSavings));
  const selected = selectedOutcome(savings, outcomes);
  const view = { params, savings, outcomes, selectedKey: scenarioKey(selected.scenario) };

  const html = renderResults(view);
  byId('verdict').innerHTML = html.verdict;
  byId('results-table').innerHTML = html.table;
  profitBars.innerHTML = renderBars(view);
  byId('assumptions').textContent = describeAssumptions(params);

  const curve = renderCurve(view, keptToSavings, curveBox.clientWidth, 240);
  curveBox.innerHTML = curve.svg;
  byId('curve-note').textContent = curve.note;

  const selectedLabel = outcomeLabel(selected, params);
  byId('explain-link').textContent = `Xem cách tính: ${selectedLabel}`;
  byId('explain-title').textContent = `Cách tính: ${selectedLabel}`;
  byId('plain-steps').innerHTML = plainSteps(params, selected).map((step) => `<li>${renderMathInText(emphasizeFigures(step))}</li>`).join('');
  byId('formula-lines').innerHTML = renderFormulas(formulas(params, selected));
  byId('formula-notes').innerHTML = interestNotes(params).map((note) => `<li>${renderMathInText(emphasizeFigures(note))}</li>`).join('');
  byId('ledger').innerHTML = renderLedger(selected);
}

function selectedOutcome(savings: Outcome, outcomes: Outcome[]): Outcome {
  const all = [savings, ...outcomes];
  const match = all.find((outcome) => scenarioKey(outcome.scenario) === selectedKey);
  if (match) return match;
  return outcomes.reduce((best, outcome) => (outcome.profit > best.profit ? outcome : best), outcomes[0] ?? savings);
}

function selectClickedScenario(container: HTMLElement, event: Event): void {
  const scenario = (event.target as Element).closest<HTMLElement | SVGElement>('[data-month]');
  if (!scenario) return;
  selectedKey = `${scenario.dataset.month}-${scenario.dataset.bid}`;
  render();
  container.querySelector<HTMLElement | SVGElement>('[aria-pressed="true"]')?.focus();
}

[profitBars, curveBox, byId('results-table')].forEach((container) => {
  container.addEventListener('click', (event) => selectClickedScenario(container, event));
});

// An SVG circle does not turn Enter or Space into a click, as a button does.
curveBox.addEventListener('keydown', (event) => {
  if (event.key !== 'Enter' && event.key !== ' ') return;
  event.preventDefault();
  selectClickedScenario(curveBox, event);
});

const panelToggle = byId<HTMLButtonElement>('panel-toggle');
panelToggle.addEventListener('click', () => {
  const isExpanded = panelToggle.getAttribute('aria-expanded') === 'true';
  panelToggle.setAttribute('aria-expanded', String(!isExpanded));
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

presetButtons.forEach((button) => {
  button.addEventListener('click', () => dispatch(readPresetAction(button)));
});

const membersInput = numberInput('members');
let scenariosBeforeMembersEdit = scenarioState.scenarios;
membersInput.addEventListener('focus', () => {
  scenariosBeforeMembersEdit = scenarioState.scenarios;
});
// A half-typed group size, such as the 3 of 30, must not delete the chosen months above it.
membersInput.addEventListener('input', () => {
  scenarioState = scenarioReducer({ ...scenarioState, scenarios: scenariosBeforeMembersEdit }, { type: 'setMembers', members: readParams().members });
});

numberInputs.forEach((input) => {
  input.addEventListener('input', () => {
    render();
    showFieldErrors(numberInputs.filter((other) => other.getAttribute('aria-invalid') === 'true'));
  });
  input.addEventListener('change', () => showFieldErrors(numberInputs));
});
modeInputs.forEach((input) => input.addEventListener('change', render));
keptToSavingsInput.addEventListener('change', render);

byId('reset').addEventListener('click', () => {
  numberInputs.forEach((input) => {
    input.value = input.dataset.default ?? '';
  });
  modeInputs.forEach((input) => {
    input.checked = input.dataset.default === 'true';
  });
  keptToSavingsInput.checked = false;
  scenarioState = buildDefaultScenarioState();
  selectedKey = null;
  render();
  showFieldErrors(numberInputs);
});

render();
showFieldErrors(numberInputs);
