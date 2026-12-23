# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- Git collector reports `unavailable` with `repos_detected: 0` when cwd is not a git work tree
- Git `--author` matching uses `--fixed-strings` so `+` and `.` in email addresses are literal
- Git commit counting uses record separator `%x1e` and joined Co-authored-by trailers so multi-trailer commits are not split and double-counted
- Enterprise aggregation trims whitespace-only `team_slug` values so they join the `all` cohort instead of creating ghost cohorts
- Enterprise aggregation keeps the newest `generated_at` export per `participant_hash` and records how many duplicates were skipped
- Markdown source coverage uses git `commits_in_window` instead of showing `0` sessions
- Markdown recommendation fallback ignores unobservable (`null`) rates instead of treating `null < 0.25` as true
- Malformed `--share-url` values raise "--share-url must use http or https" instead of `TypeError: Invalid URL`
- Public share no longer ranks a single observable signal as both strongest and weakest
- Comparison markdown escapes `|` in period labels so Score/KPI tables keep their columns
- CLI flags that take a value (`--out`, `--org`, `--since`...) now fail with "Missing value for <flag>" instead of swallowing the next flag (`--out --local` used to write to `./--local`)
- `--compare` requires both paths; `--min-cohort-size` must be an integer
- `--since` after `--until` is rejected instead of producing an empty report
- Impossible calendar dates (`--since 2026-02-31`, `--training-date 2026-04-31`) are rejected instead of silently rolling over into the next month
- An explicit `--until` timestamp (`2026-11-30T12:00`) is honored as given; only a date-only `--until` covers the whole day
- `task_category_mix` and top use case ignore sessions without content classification, so metadata-only rows no longer inflate shares above 100%
- `iteration_count_avg` is averaged over content-observable sessions; a fully unobservable window is `null` instead of `0`
- Missing validation/prompt rates stay unobservable in Wrapped, compare follow-up and the SVG card (`n/a`), instead of being treated as `0`

## [0.3.2] - 2026

### Added

- Local AI usage audit for Claude Code, Codex, Cursor and Git
- AI Practice Score with directional calibration (`local_individual_v3_directional`)
- Pre-training baseline and post-training checkpoint comparison workflow
- User-friendly HTML recap page with AI Wrapped card
- Standalone SVG card for sharing (`wonka-ai-wrapped-card.svg`)
- Premium PDF report with coaching insights and next moves
- LinkedIn post draft generation with privacy-safe one-click sharing
- JSON/Markdown export formats (`wonka-ai-audit-report.json`, `wonka-ai-audit-report.md`)
- Privacy-first local processing (no uploads by default)
- `--preview` flag to show detected sources without processing
- `--out` flag for custom output directories
- `--since` and `--until` date window filtering
- `--compare` mode for baseline vs checkpoint analysis
- `--share` mode for generating public microsite alongside private report
- `--share-url` for canonical metadata on hosted share sites
- `--metadata-only` mode to disable prompt/message classification
- `--explain-privacy` command to print privacy model
- `--aggregate` for multi-participant exports with cohort suppression
- `--sign-private-key` and `--verify-signature` for manifest signing with Ed25519
- `--period` and `--run-label` for managed recurring runs
- Enterprise participant pseudonym support via `WONKA_AUDIT_PARTICIPANT_ID` and `WONKA_AUDIT_TENANT_SECRET`
- Automatic weekly run folder organization
- Score calibration breakdown in JSON exports (`score.calibration`)
- Multi-dimensional scoring: usage consistency (20%), real work usage (25%), interaction quality (20%), proof and impact (25%), fair usage (10%)
- `npm test`, `npm run preview`, `npm run audit:local` development commands
- `npm run pack:check` for package validation
- Zero runtime dependencies by design

### Security

- Local-first threat model with no default data upload
- GitHub Security Advisories for vulnerability disclosure
- See [SECURITY.md](./SECURITY.md) and [SECURITY-CISO.md](./SECURITY-CISO.md)

[0.3.2]: https://github.com/Caezarr/wonka-audit/releases/tag/v0.3.2
