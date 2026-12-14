# Line Lab

A dark sports-market research app: browse sports and games, build a singles or parlay slip, and compare fresh, exact-match prices across FanDuel, DraftKings, BetMGM and Caesars where the feed has coverage.

## Screenshots

### Browse games and build a slip

Choose a sport, explore each game’s markets, and add selections to a singles or parlay research slip.

![Line Lab home page with sport selection, game markets, and a two-selection research slip](docs/screenshots/home-and-slip.png)

### Compare sportsbook prices

Compare exact-match quotes across books, with indicative parlay returns and missing coverage clearly labeled.

![Sportsbook comparison showing indicative parlay returns and exact-match coverage](docs/screenshots/sportsbook-comparison.png)

*Captured November 3, 2026. Prices are historical screenshots, not current offers. Parlay returns are estimates.*

## Experience

- Popular sport tabs plus an active-league catalog.
- Games organized by matchup, with moneyline, spread, and total selections.
- On-demand market discovery and additional markets/player props per game.
- A locally saved research slip, singles/parlay mode, and example stake input.
- Exact-match sportsbook comparisons, quote ages, indicative total returns, coverage ratings, and contextual review notes.
- Missing or stale quotes are excluded. No simulated quotes or win predictions.

## Comparison rules

Selections match on event, market, outcome, player/team description, and point line. Only quotes no more than 15 minutes old and games that have not started are eligible. Ratings describe comparison coverage and relative price, not win likelihood or positive expected value.

Parlay totals multiply the same book’s decimal odds and are **indicative estimates only**. Actual acceptance, payout, promotions, and settlement rules must be confirmed at the sportsbook. A book must quote every leg; missing legs are never substituted. Same-game parlay estimates are disabled because this feed does not supply correlated parlay quotes. Singles can still include selections from the same game.

## Data and quota

The Odds API supplies all live data. The standard board requests `h2h,spreads,totals` (up to three credits per uncached league request). Market discovery and individual additional market requests can each consume credits. All odds routes cache responses for 15 minutes; the active-sports list caches for one hour. UI timers update ages without polling the provider.

Coverage is limited to the provider’s returned markets and configured books; it is not every bet offered by every sportsbook. No wager placement or sportsbook account access is implemented.

## Development

1. Edit `worker/page.html`, `worker/client.js`, `worker/model.mjs`, or `worker/api.js`.
2. Run `python3 scripts/connect-live.py` to embed the client and model into `worker/index.js`.
3. Run `bash scripts/build.sh`, `node scripts/validate-artifact.mjs`, and `node scripts/test-worker.mjs`.
4. For local preview, supply `ODDS_API_KEY` through the process environment and run `node scripts/preview.mjs`. Without the environment variable, the preview reads it from stdin; disable terminal echo before doing so. Preview binds only to `127.0.0.1:5175`.

The hosted secret `ODDS_API_KEY` is configured through Sites runtime secrets. Never commit its value or put it into browser code. `work/` and local environment files are ignored.

This remains a draft; editing or testing locally does not deploy it.

Provider documentation: https://the-odds-api.com/liveapi/guides/v4/

## Local demo (no API key)

From the project root, run:

```sh
python3 scripts/connect-live.py
node scripts/preview.mjs --demo
```

Open http://127.0.0.1:5175. Demo mode makes no provider requests and ignores any API key in the environment. The banner and comparison dialog identify every price as fictional. Four familiar book labels are used for illustrative comparisons only. Each sport tab uses the same fictional matchups; these are not real schedules.

The clock is fixed at January 15, 2030, 18:00 UTC, so fixtures remain usable. Two games are upcoming; a third appears under All games and is already started. BetMGM quotes are stale, Caesars lacks away moneylines and has a different home spread. Additional markets include a fictional player-points example. The normal comparison rules remain active.

Demo slips use `line-lab-demo-slip-v1`, separate from live slips. Demo responses are never cached and never enter the live provider cache. Restart without `--demo` for live mode; live errors never fall back to fixtures. Demo routes and fixtures are local preview code only, excluded from the deployable Worker.

Run `node scripts/test-demo.mjs` alongside the existing validation commands to check fixture routing, zero provider requests, and comparison restrictions.
