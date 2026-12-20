# Benchmark Methodology

`mandor` publishes no pre-filled speedup numbers or token-saving percentages. Real results depend heavily on repository size, model family, tool-call latency, prompt caching, and task difficulty. Use this protocol to measure whether the workflow helps on your own codebase.

## 1. Control vs. Treatment Design

Run identical coding tasks under two configurations on the same clean git commit:

- Baseline (Control): a single agent session running all reads, edits, searches, and verification directly in one thread.
- Orchestrated (Treatment): a Tier 0 coordinator following `skills/mandor/SKILL.md`, delegating bounded gather, implementation, and pre-audit verification to tiered workers.

Reset the working tree between runs so each arm starts from identical files and cache conditions.

## 2. Task Suite Composition

Select at least 4 to 6 repeatable tasks covering different shapes of engineering work:

1. Targeted discovery: trace a bug or call path across 3 to 6 files without editing code.
2. Routine localized edit: update 1 to 3 files following an existing pattern and run targeted tests.
3. Multi-module feature or refactor: change behavior across service, handler, and test files requiring 2+ verification rounds.
4. Code review or audit: inspect a non-trivial `git diff` for correctness, complexity, error handling, and security boundaries.

Avoid grading only trivial typo fixes; orchestration overhead outweighs context savings on tiny single-file tasks.

## 3. Metrics to Capture

Record these values per run from your harness logs or telemetry:

- Coordinator context peak (tokens): highest context size reached inside the main thread.
- Total output tokens: sum of output tokens across coordinator and all workers.
- Total input/cached tokens: sum of prompt tokens across coordinator and all workers (report uncached and cached separately if your tool logs both).
- Total tool calls: count across coordinator and workers, plus repeat reads of the same unchanged file range.
- Wall-clock duration (seconds): start of prompt to final verified answer.
- Rework cycles: number of times the coordinator rejected a worker's first `[done]` report.
- Pass/fail correctness: objective check against expected tests, lint output, or a human review rubric.

## 4. Reporting Rules

- Run each task at least twice per configuration (or record the exact run count N) and report raw values alongside medians.
- Keep model IDs, reasoning effort levels, harness version, and date attached to every table.
- Report regressions honestly (for example, higher wall-clock latency or overhead on small edits).

## 5. Blank Measurement Template

Copy this table into your own evaluation note and fill in observed numbers only.

| Task ID | Shape | Config | Model(s) & Effort | Coordinator Peak Tokens | Total Output Tokens | Total Tool Calls | Repeat Reads | Wall-Clock (s) | Rework Cycles | Outcome |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| T1 | Discovery | Baseline | | | | | | | | |
| T1 | Discovery | mandor | | | | | | | | |
| T2 | Routine edit | Baseline | | | | | | | | |
| T2 | Routine edit | mandor | | | | | | | | |
| T3 | Multi-module | Baseline | | | | | | | | |
| T3 | Multi-module | mandor | | | | | | | | |
| T4 | Diff review | Baseline | | | | | | | | |
| T4 | Diff review | mandor | | | | | | | | |

## 6. Related Token Measurement

For auditing context overhead inside skill files, rule files, and session transcripts alongside multi-agent runs, see [agentdiet](https://github.com/Rivaldi72/agentdiet).
