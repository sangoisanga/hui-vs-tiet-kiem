# Hụi hay gửi tiết kiệm

You have spare money each month. Does a bidding hụi (a rotating savings group) earn more than a bank deposit?

A Vietnamese web page that compares the two for each payout month.

![Home page: the answer, the risk warning and the profit of each payout month](docs/screenshot.png)

## Pages

| Page | What it answers |
|---|---|
| `/` | Which way earns more, and how each figure is calculated |
| `/nguon/` | Where the bank rates, laws and court judgments come from |

## How far to trust it

- The results do not include the risk that the hụi organizer fails to pay.
- Bank rates are a snapshot. `/nguon/` gives the date of each source.
- One rate comes from a news article, not from the bank's rate sheet. `/nguon/` marks it "chưa kiểm chứng".
- `npm test` checks the hụi payout formula against court judgments.
- This is not financial advice.

## Run it

```sh
npm install
npm run dev
```

`npm test` runs the unit tests. `npm run e2e` runs the browser tests (run `npx playwright install chromium` once first). `npm run deploy` publishes the site to Cloudflare.

## Update the rates

1. Add each new source to `src/lib/sources.ts`.
2. Change the offers in `src/lib/rates.ts`.
3. For Hũ Mục Tiêu, add the sheet to `HU_MUC_TIEU_SHEETS` and move `HU_MUC_TIEU_AVERAGE_END`.
4. Run `npm test` and replace the screenshot.

## License

Code is [MIT](LICENSE). The EB Garamond font has its [own license](public/fonts/OFL.txt). The source documents keep their own terms.

The delulu name, logo and icons are not covered by this project's license. Copyright (c) 2026 sangoisanga. All rights reserved. See https://github.com/sangoisanga/delulu-brand-assets/blob/main/LICENSE
