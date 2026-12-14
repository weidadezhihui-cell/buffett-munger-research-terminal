# Buffett & Munger Investment Research Terminal

Development preview / 开发预览. Open `index.html` locally or use the public GitHub Pages deployment after a successful workflow run.

- Original financial pages, company search, business-model and moat guidance, Munger mental models, adaptive valuation guidance, four themes and Chinese/English controls.
- Five built-in historical company snapshots; legacy valuation inputs and formulas are not independently audited and prices are illustrative.
- Separate Daily Official Data page: daily SEC reported annual facts and recent filing links; optional licensed FMP closing prices. These do not overwrite legacy valuation inputs. No full S&P 500 coverage yet.
- The owner approved a public repository and public website. Do not publish credentials, personal holdings, private research or unlicensed market data.

## Deploy / update

The existing `.github/workflows/publish.yml` imports `buffett-site.zip` once, executes tests and the daily pipeline, commits files and publishes static assets. Pages source must be GitHub Actions. Configure repository secret `SEC_CONTACT_EMAIL` for SEC access. Optional `FMP_API_KEY` and repository variable `PUBLISH_LICENSED_QUOTES=true` require public-display rights. Without credentials, the page remains a preview and explicitly reports missing data. Scheduled daily run: 23:37 UTC, with manual workflow dispatch available.

See [project status](PROJECT_STATUS.md), [requirements](docs/MASTER_SPECIFICATION.md), [agent instructions](AGENTS.md) and [test report](docs/TEST_REPORT.md).
