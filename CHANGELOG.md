# Changelog

All notable changes to `mandor` are recorded in this file.

## 1.0.0 - 2026-12-20

Initial public release of the model-agnostic, tool-agnostic `mandor` orchestration skill.

- Added `skills/mandor/SKILL.md` covering Zero-Direct-IO coordination, five abstract capability tiers, budgeted gather calls, compact returns under 50 lines, a worker-side pre-audit gate, and session cleanup.
- Added reference guides for capability tier mapping (`capability-tier-matrix.md`), fresh-worker brief contracts (`worker-brief-contract.md`), and pre-audit checks (`pre-audit-checklist.md`).
- Added five tool adapters: Claude Code, Codex, Cursor, Antigravity, and OpenCode / generic CLI harnesses.
- Added plugin and marketplace manifests for `skills.sh`, Claude Code, Codex, Cursor, and `.agents` discovery.
- Added `docs/BENCHMARK_METHODOLOGY.md` with a blank measurement template and `scripts/check-repo.mjs` for zero-dependency validation.
