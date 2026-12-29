import { expect, it } from 'vitest';
import { DEFAULT_OFFERS, PROMO_OFFERS } from './rates';

it('gives one label prefix per bank and different prefixes to different banks, so the page can hide the names', () => {
  const prefixByBank = new Map<string, Set<string>>();
  for (const offer of [...DEFAULT_OFFERS, ...PROMO_OFFERS]) {
    const prefix = offer.label.split(' +')[0]!;
    prefixByBank.set(offer.bank, (prefixByBank.get(offer.bank) ?? new Set()).add(prefix));
  }
  const prefixes = [...prefixByBank.values()].map((set) => [...set]);
  for (const set of prefixes) expect(set).toHaveLength(1);
  expect(new Set(prefixes.flat()).size).toBe(prefixByBank.size);
});
