import type { Params, Scenario } from '../hui';

export interface CourtCase {
  name: string;
  source: string;
  quote: string;
  params: Params;
  scenario: Scenario;
  expectedPot: number;
}

const TAY_NINH_446_2024 = 'https://hethongphapluat.com/ban-an-so-446-ngay-09-09-2024-cua-tand-tinh-tay-ninh-ve-tranh-chap-ve-hui-ho-bieu-phuong.html';

const noInterest = { lowBid: 0, interestRule: { kind: 'flat', ratePercent: 0 } } as const;

export const COURT_CASES: CourtCase[] = [
  {
    name: 'Bản án 446/2024 Tây Ninh, dây 1',
    source: TAY_NINH_446_2024,
    quote: '(19 kỳ x 700.000 đồng) – 500.000 đồng tiền cò',
    params: { members: 20, contribution: 1_000_000, normalBid: 300_000, fee: 500_000, ...noInterest },
    scenario: { month: 1, bid: 'normal' },
    expectedPot: 12_800_000,
  },
  {
    name: 'Bản án 446/2024 Tây Ninh, dây 2, một phần',
    source: TAY_NINH_446_2024,
    quote: '(19 kỳ x 1.400.000 đồng x 02 phần) – 2.000.000 đồng tiền cò',
    params: { members: 20, contribution: 2_000_000, normalBid: 600_000, fee: 1_000_000, ...noInterest },
    scenario: { month: 1, bid: 'normal' },
    expectedPot: 25_600_000,
  },
  {
    name: 'Bản án 446/2024 Tây Ninh, dây 4',
    source: TAY_NINH_446_2024,
    quote: '(18 kỳ sống x 680.000 đồng) + (01 kỳ chết x 1.000.000 đồng) – 500.000 đồng tiền cò',
    params: { members: 20, contribution: 1_000_000, normalBid: 320_000, fee: 500_000, ...noInterest },
    scenario: { month: 2, bid: 'normal' },
    expectedPot: 12_740_000,
  },
];
