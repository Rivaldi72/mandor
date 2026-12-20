# Claude Code Adapter

Maps `mandor`'s five capability tiers to Claude Code's `Agent` tool, subagent definitions, model aliases, worktree isolation, and optional Agent Teams.

## Tier Mapping

| Tier | Model Alias | Dispatch Pattern | Notes |
| --- | --- | --- | --- |
| Tier 0: Coordinator | `opus` or `sonnet` (main session) | Direct planning and audit | Keep main session off direct `Read`, `Grep`, `Edit`, `Write`, and `Bash` calls while `/mandor` is active |
| Tier 1: Mechanical / 1-Hop | `haiku` | `Agent(model: "haiku", ...)` | Fast inventory grep, lint checks, formatting checks, exact 1-to-1 renames |
| Tier 2: Focused Gather & Routine | `sonnet` | `Agent(model: "sonnet", ...)` | Scoped exploration (<= 15 tool calls), routine 1 to 3 file edits, standard unit tests, checklist checks |
| Tier 3: Deep Implementation & Review | `opus` (or `sonnet` high effort) | `Agent(model: "opus", isolation: "worktree", ...)` | Complex refactors, DB/Big O, security audits, multi-cycle builds; use `sonnet` for smaller scoped Tier 3 tasks |
| Tier 3+: Escalation | `opus` (extended/high reasoning) | `Agent(model: "opus", ...)` | Hard concurrency bugs, deadlocks, or retry after one failed Tier 3 run |

## Key Primitives

- Ephemeral workers: spawn via the `Agent` tool with a full five-component brief from [../references/worker-brief-contract.md](../references/worker-brief-contract.md).
- Parallel writers: set `isolation: "worktree"` so each editing agent runs in its own git worktree without colliding on shared files.
- Rework loops: pass the previous subagent's returned agent ID via the `resume` parameter (or follow-up message in your Claude Code version) to continue inside the warm context instead of spawning a cold replacement.
- Persistent multi-worker coordination: if your Claude Code version enables Agent Teams, use shared task coordination for writer + verifier pairs and shut down teammates once edits land.

## Cleanup & Hygiene

- Inspect worktree diffs and apply approved edits to the primary working tree before removing temporary worktrees.
- When a milestone finishes or conversation history grows past 10 to 15 user turns, suggest `/compact` or a new session.
