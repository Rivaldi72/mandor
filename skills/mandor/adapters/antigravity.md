# Antigravity Adapter

Maps `mandor`'s five capability tiers to Antigravity's `invoke_subagent` and `swarm` primitives, workspace isolation modes, and model/effort tiers.

## Tier Mapping

| Tier | Runtime Primitive | Model / Effort Selection | Typical Scope |
| --- | --- | --- | --- |
| Tier 0: Coordinator | Main session (orchestrator or high-reasoning model) | Highest planning model | Zero direct file or shell IO; plans, routes, audits, runs cleanup |
| Tier 1: Mechanical / 1-Hop | `invoke_subagent` or `swarm` | Lowest / fast reasoning tier | Syntax/lint checks, grep inventories, format validation, exact 1-to-1 renames |
| Tier 2: Focused Gather & Routine | `invoke_subagent` (single-stream) or `swarm` (parallel helper/verifier) | Balanced / medium reasoning tier | Multi-hop scans (8 to 12 target, cap <= 15 calls), compact returns <= 50 lines, routine 1 to 3 file edits, docs, parallel checklist verification |
| Tier 3: Deep Implementation & Review | `swarm` (multi-worker or 2+ rework cycles) or `invoke_subagent` (single-stream) | High reasoning tier | Complex features, refactors, query/Big O tuning, auth/security audits, integration tests |
| Tier 3+: Escalation | `swarm` | Extended/high reasoning tier | Race conditions, deadlocks, hard algorithms, or retry after one failed Tier 3 pass |

## Key Primitives

- Single-stream delegation (`invoke_subagent`): default for one focused gather, one routine edit round, or a standalone deep task. Label the `Role` parameter clearly with the assigned job and tier. Reuse the same idle subagent via `send_message` for minor follow-ups before terminating it.
- Persistent multi-worker coordination (`swarm`): only activate `swarm` when your session permits it (such as an explicit `/swarm` invocation, an active swarm, or a coordinator-directed multi-worker task). `swarm` selects exact model IDs, which differ from `invoke_subagent`'s enum labels. Call `swarm(action: "title", ...)` before adding workers, and pass the full five-component brief from [../references/worker-brief-contract.md](../references/worker-brief-contract.md). Idle workers waiting on the board can be reused for rework loops without re-reading context.
- Workspace isolation modes in `swarm`:
  - `inherit`: read-only gathering, verification, or disjoint cross-repository edits.
  - `share`: parallel writers working on isolated working copies of the same repository.
  - `branch`: isolated clone for high-risk or long-running experiments.

## Cleanup & Hygiene

- Land approved edits from `share` or `branch` workspaces into the primary workspace before calling `swarm(action: "kill", ...)`.
- Terminate finished non-browser subagents via `manage_subagents` (keep reusable browser subagents idle only when the host expects tab reuse).
- Confirm `manage_task(Action: "list")` has no leftover background tasks started by the run.
- Suggest `/compact` or a new conversation after finishing a major milestone or reaching roughly 10 to 15 user turns.
