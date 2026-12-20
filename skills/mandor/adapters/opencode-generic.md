# OpenCode & Generic CLI Adapter

Use this adapter for OpenCode, Gemini CLI, Windsurf, Cline, Aider, or any coding agent harness that either exposes basic subagent calls or relies on manual terminal orchestration.

## Option A: Harnesses with Native Subagents

If your tool can spawn child agents, map `mandor`'s tiers directly onto the models your provider exposes:

| Tier | Target Profile | Notes |
| --- | --- | --- |
| Tier 0: Coordinator | Strongest reasoning model available | Plans, blueprints, reviews <= 50-line summaries, avoids direct file/shell IO |
| Tier 1: Mechanical / 1-Hop | Smallest fast model | Lint, syntax, inventory grep, exact 1-to-1 renames |
| Tier 2: Focused Gather & Routine | Mid-size balanced model | Scoped scans (<= 15 calls), routine 1 to 3 file edits, standard tests, docs |
| Tier 3: Deep Implementation & Review | Strong coding / reasoning model | Complex features, DB/Big O, security review, 2+ rework cycles |
| Tier 3+: Escalation | Top model with extended/high reasoning | Concurrency bugs, deadlocks, or retry after one failed Tier 3 pass |

Copy the brief template from [../references/worker-brief-contract.md](../references/worker-brief-contract.md) into each child task prompt.

## Option B: Single-Model CLI + Manual `git worktree`

When a harness has no built-in subagent tool or only supports one model, you can still isolate contexts manually:

```bash
# Create an isolated worktree for a worker
git worktree add ../repo-worker-a -b worker-a

# Run the worker agent inside that directory with a scoped brief
# Review the worker's <= 50-line summary and git diff before integrating

# Clean up after landing approved changes
git worktree remove ../repo-worker-a
```

Even with a single model, separating planner and worker sessions preserves context headroom:

1. Keep one planning session holding requirements, architecture decisions, and short worker summaries.
2. Start a fresh worker session per scoped task using the five-component brief.
3. Require every worker to run its own `git diff` review and tests, returning 50 lines or fewer.
4. Close or discard worker sessions after approved changes land in your primary working tree.

## Fallback Rule

If you are editing a single small file directly and have no reason to split context, use the Direct-Execution Bypass from [../SKILL.md](../SKILL.md) instead of paying worktree overhead.
