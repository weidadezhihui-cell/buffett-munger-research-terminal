# Project status

Development preview: original source and legacy analytical pages retained; bilingual navigation, four themes, local company search, five research profiles, 18 mental models, and valuation-method guidance. Separate daily-data panel and Python ingestion pipeline added for five companies. No full S&P 500 coverage, no audited valuation engine, no live API verification or successful Pages deployment confirmed yet.

Public GitHub source-code repository approved by owner. GitHub Pages is public. The owner has selected GitHub Actions as Pages source. Upload `buffett-site.zip` to the repository root to trigger the existing import/deployment workflow. SEC contact email must be configured as a secret. Optional quote provider requires credentials and public display rights. Legacy snapshot valuation is separate from retrieved facts. Preserve original local Git bundle as backup.

Next: verify Actions run and live site, configure SEC secret, verify each fetched fact against official filings, fix legacy valuation formulas, then scale company coverage and implement sector-specific models. Never present missing or illustrative data as live data.
