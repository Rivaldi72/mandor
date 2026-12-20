# Cursor Adapter

Maps `mandor`'s five capability tiers to Cursor subagents, background agents, and per-task model selection.

## Tier Mapping

| Tier | Model Selection | Dispatch Pattern | Notes |
| --- | --- | --- | --- |
| Tier 0: Coordinator | Strongest reasoning model available | Main chat / Composer plan | Blueprint, route, review returned summaries, decide rework |
| Tier 1: Mechanical / 1-Hop | Fast lightweight model | Quick subagent or single-shot command task | Lint, grep, formatting checks, exact 1-to-1 renames |
| Tier 2: Focused Gather & Routine | Balanced coding model | Read-only explorer or scoped worker | Scoped scans (<= 15 calls), 1 to 3 file edits, unit tests, docs |
| Tier 3: Deep Implementation & Review | High-reasoning coding model | Dedicated subagent or background agent | Refactors, DB/Big O checks, security review, integration tests |
| Tier 3+: Escalation | Top reasoning model available | Escalated background agent or Tier 0 redesign | Concurrency bugs, deadlocks, or retry after one Tier 3 failure |

## Key Primitives

- Subagents and background agents: delegate independent tasks to parallel subagents or background agents using the five-component brief in [../references/worker-brief-contract.md](../references/worker-brief-contract.md).
- Isolation: run parallel writers on separate worktrees or branches when supported by your Cursor version; otherwise partition owned file paths strictly so no two agents edit the same file.
- Context budget: ask each subagent for file paths, line ranges, findings, and command pass/fail counts under 50 lines instead of quoting entire files back into the main chat.

## Cleanup & Hygiene

- Review and integrate diffs from background agents into your active workspace before archiving them.
- Start a new chat or summarize context after major milestones to keep the coordinator focused.
