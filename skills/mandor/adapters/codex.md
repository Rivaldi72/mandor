# Codex Adapter

Maps `mandor`'s five capability tiers to Codex subagent roles, reasoning effort levels, and sandbox/worktree isolation.

## Tier Mapping

| Tier | Reasoning Effort / Role | Dispatch Pattern | Notes |
| --- | --- | --- | --- |
| Tier 0: Coordinator | `high` (main coordinator session) | Plans, blueprints, reviews | Avoid running direct file reads or shell commands in the coordinator thread when delegating |
| Tier 1: Mechanical / 1-Hop | `low` | Small fast subagent role | Batch syntax/lint checks, grep inventories, exact 1-to-1 renames |
| Tier 2: Focused Gather & Routine | `medium` | Focused explorer / routine worker | Multi-hop reads capped at 15 calls, routine 1 to 3 file edits, standard tests, docs |
| Tier 3: Deep Implementation & Review | `high` | Senior coder / reviewer role | Business logic, DB queries, auth/security audits, multi-cycle builds |
| Tier 3+: Escalation | `xhigh` | Escalation role | Race conditions, deadlocks, algorithmic bottlenecks, or retry after one Tier 3 failure |

## Key Primitives

- Role configuration: bind `model_reasoning_effort` (`low`, `medium`, `high`, or `xhigh` on models that support it) inside `~/.codex/config.toml` or per-agent role profiles:

```toml
model_reasoning_effort = "high"

[agents.mechanical]
model_reasoning_effort = "low"

[agents.gather]
model_reasoning_effort = "medium"

[agents.deep_worker]
model_reasoning_effort = "high"

[agents.escalation]
model_reasoning_effort = "xhigh"
```

Verify exact key names against your installed Codex CLI version (`codex --help` or official docs), as configuration schemas evolve across releases.
- Parallel editing: isolate concurrent writers with separate git worktrees (`git worktree add`) and pass the exact worktree path in each worker's brief.
- Sandbox boundaries: assign read-only sandbox permissions to gather and verifier agents, reserving write permissions for scoped implementers.
- Compact return: instruct every subagent to return the 50-line summary defined in [../references/pre-audit-checklist.md](../references/pre-audit-checklist.md) instead of streaming long logs into the coordinator.

## Cleanup & Hygiene

- Land approved changes from each worktree into the main working tree before calling `git worktree remove`.
- Stop temporary background processes and suggest starting a fresh thread after completing a major milestone.
