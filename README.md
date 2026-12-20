# mandor

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="docs/assets/banner-light.svg">
    <img src="docs/assets/banner-dark.svg" width="100%" alt="mandor architecture banner">
  </picture>
</p>

<p align="center">
  <a href="https://github.com/Rivaldi72/mandor/actions/workflows/ci.yml"><img src="https://img.shields.io/github/actions/workflow/status/Rivaldi72/mandor/ci.yml?style=flat-square&label=CI" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3ddc97?style=flat-square" alt="MIT License"></a>
  <a href="https://skills.sh/Rivaldi72/mandor"><img src="https://skills.sh/b/Rivaldi72/mandor?style=flat-square" alt="skills.sh"></a>
  <img src="https://img.shields.io/badge/dependencies-0-334155?style=flat-square" alt="Zero dependencies">
</p>

**A model-agnostic, tool-agnostic orchestration skill that keeps your coordinator agent out of raw file IO.**

Mandor splits planning from execution by pairing a read-only coordinator with tiered specialist workers, budgeted gather calls, compact returns of 50 lines or fewer, and a worker-side pre-audit gate. "Mandor" is Indonesian for foreman: someone who plans, routes work to specialists, and checks quality without doing manual labor directly.

## Why Mandor Exists

When a single frontier coding agent handles an entire task in one thread, raw file contents, grep output, full diffs, and test logs pile up in the main context window. Every follow-up turn pays to carry that noise forward, slowing down reasoning and burning expensive tokens on mechanical reads.

Mandor isolates noisy IO inside short-lived or pooled workers. The coordinator keeps requirements, architecture decisions, verification results, and short summaries of 50 lines or fewer.

## Architecture

```text
User Request
     |
     v
+-------------------------------------------------------------+
| Tier 0: Coordinator (Zero Direct File / Shell IO)           |
| Plans blueprint, picks worker tier, audits diffs & returns  |
+-------------------------------------------------------------+
     |                 |                 |                 |
     v                 v                 v                 v
+-----------+   +-------------+   +-------------+   +-------------+
|  Tier 1   |   |   Tier 2    |   |   Tier 3    |   |  Tier 3+    |
| Mechanical|   |   Gather &  |   |  Deep Work  |   |  Escalation |
|   1-Hop   |   |   Routine   |   |  & Review   |   |  (Retry /   |
| lint/grep |   | <=15 calls  |   | DB/sec/2+   |   | concurrency)|
+-----------+   +-------------+   +-------------+   +-------------+
     |                 |                 |                 |
     +-----------------+-----------------+-----------------+
                                 |
                                 v
                Pre-Audit Gate (worker self-review)
                Compact Return (<= 50 lines)
```

Every task follows a four-step loop inside [skills/mandor/SKILL.md](skills/mandor/SKILL.md):

1. Clarify and plan at Tier 0.
2. Run scoped gather at Tier 2 (target 8 to 12 tool calls, hard cap 15; fan out 2 or 3 parallel workers across domains).
3. Brief and delegate implementation or review using the five-component contract in [skills/mandor/references/worker-brief-contract.md](skills/mandor/references/worker-brief-contract.md).
4. Audit the compact pre-audit report, send rework back to the same idle worker when needed, land edits, and clean up temporary workers and processes.

## Quick Start & Installation

Install using the skills directory CLI or your agent's native plugin command.

| Tool / Platform | Install Command |
| --- | --- |
| `skills.sh` (cross-agent) | `npx skills add Rivaldi72/mandor` |
| Claude Code | `/plugin marketplace add https://github.com/Rivaldi72/mandor` then `/plugin install mandor@mandor` |
| Codex | `codex plugin marketplace add Rivaldi72/mandor` then `codex plugin add mandor@mandor` |
| Cursor | Run `cursor-agent`, type `/plugin`, select Marketplace, and enable `mandor` (or declare it in `.cursor/settings.json` / copy to `~/.cursor/plugins/local/mandor`) |
| Antigravity | `agy plugin install https://github.com/Rivaldi72/mandor` |
| OpenCode / Gemini CLI / Windsurf / manual | `git clone https://github.com/Rivaldi72/mandor && mkdir -p ~/.agents/skills && cp -r mandor/skills/mandor ~/.agents/skills/mandor` |

Once installed, trigger the protocol explicitly with `/mandor` or `"orchestrate workers"`, or reference `skills/mandor/SKILL.md` from your repository instructions.

## Model-Agnostic Capability Tiers

Mandor defines behavior by capability tier rather than locking you to one vendor.

| Tier | Workload | Reasoning Profile |
| --- | --- | --- |
| Tier 0: Coordinator | Blueprint, routing, audit, user replies (zero direct IO) | High reasoning |
| Tier 1: Mechanical / 1-Hop | Lint, syntax, grep inventory, exact 1-to-1 renames | Minimal or zero reasoning |
| Tier 2: Focused Gather & Routine | Scoped scans (<= 15 calls), 1 to 3 file edits, unit tests, docs | Balanced reasoning |
| Tier 3: Deep Work & Review | Complex features, DB/Big O, auth/security, 2+ rework cycles | High reasoning |
| Tier 3+: Escalation | Hard race conditions, deadlocks, retry after 1 failed Tier 3 pass | Extended/high reasoning |

See [skills/mandor/references/capability-tier-matrix.md](skills/mandor/references/capability-tier-matrix.md) for the full multi-provider mapping table (Anthropic Claude, OpenAI GPT/o-series, Google Gemini, DeepSeek/Qwen/local models), four anti-underthinking guardrails, and routing flowchart.

## Tool Adapters

Core rules live in `skills/mandor/SKILL.md`. Tool-specific dispatch syntax, isolation flags, and teardown commands stay in separate adapters.

| Harness | Adapter Guide | Primary Primitives |
| --- | --- | --- |
| Claude Code | [skills/mandor/adapters/claude-code.md](skills/mandor/adapters/claude-code.md) | `Agent` tool, `haiku`/`sonnet`/`opus`, `isolation: "worktree"`, optional Agent Teams |
| Codex | [skills/mandor/adapters/codex.md](skills/mandor/adapters/codex.md) | Subagent roles, `low`/`medium`/`high`/`xhigh` effort, sandbox & worktree isolation |
| Cursor | [skills/mandor/adapters/cursor.md](skills/mandor/adapters/cursor.md) | Subagents, background agents, per-task model selection |
| Antigravity | [skills/mandor/adapters/antigravity.md](skills/mandor/adapters/antigravity.md) | `invoke_subagent`, `swarm`, `workspace: inherit\|share\|branch` |
| OpenCode & Generic CLI | [skills/mandor/adapters/opencode-generic.md](skills/mandor/adapters/opencode-generic.md) | Provider subagents or manual `git worktree` sessions |

## Brief & Pre-Audit Example

<details>
<summary>Expand a sample Tier 3 worker brief and compact return</summary>

### Coordinator Brief

```text
[ROLE] Direct Executor (implementer), Tier 3.
You are not bound by the coordinator's Zero-Direct-IO rule inside your owned scope.

[OBJECTIVE]
Fix duplicate webhook deliveries by enforcing idempotency-key deduplication in the handler and adding a regression test.

[OWNED SCOPE & ISOLATION]
- Workspace mode: worktree
- Owned paths: src/webhooks/receiver.ts, tests/webhooks/receiver.test.ts
- Do not touch: schema migrations or unrelated routes.
- Git safety: do not run git commit, git push, git checkout, or git restore on the primary workspace or protected branches.

[REPO RULES & CONSTRAINTS]
- Read before editing: AGENTS.md
- Blueprint: look up key via indexed query before dispatch; return HTTP 200 on already-processed keys without re-running side effects.

[VERIFICATION]
- Run: npm run typecheck && npm test -- tests/webhooks/receiver.test.ts
- Pre-audit: inspect git diff and fill in the compact return schema.

[RETURN FORMAT (<= 50 lines)]
Status, Scope, Files changed, Diff self-review, Complexity & data, Error & security, Verification, Hygiene, Blockers.
```

### Worker Return

```text
Status: [done]
Scope: src/webhooks/receiver.ts, tests/webhooks/receiver.test.ts (worktree)
Files changed:
- src/webhooks/receiver.ts (added atomic idempotency lookup before handler dispatch)
- tests/webhooks/receiver.test.ts (added duplicate-delivery and missing-key tests)
Diff self-review: checked line by line; no out-of-scope edits, no commits made.
Complexity & data: Time O(log N) indexed lookup, Space O(1); single query per request.
Error & security: validates header format, preserves 400 on malformed key, masks 5xx internals.
Verification:
- `npm run typecheck` -> exit 0 (0 errors)
- `npm test -- tests/webhooks/receiver.test.ts` -> 4 passed, 0 failed
Hygiene: background tasks empty; no stray watcher processes running.
Blockers: none
```

</details>

## Measuring Impact

This repository intentionally omits fabricated benchmark percentages. To compare a single-thread baseline against `mandor` on your own repositories and models, follow the reproducible protocol and blank measurement table in [docs/BENCHMARK_METHODOLOGY.md](docs/BENCHMARK_METHODOLOGY.md). Pair it with [agentdiet](https://github.com/Rivaldi72/agentdiet) when auditing prompt, skill, and transcript token overhead.

## Honest Limitations & Non-Goals

- Trivial 1-file edits: spawning a gather worker plus an implementer adds round-trip latency and overhead for a typo fix or one-line config tweak. Use the Direct-Execution Bypass instead.
- Single-model CLI harnesses without subagents: without native child-agent spawning, isolation requires manual `git worktree` sessions, which shifts coordination burden to the user.
- Cold-start overhead: fresh workers know nothing about the prior chat. Poorly written briefs trigger repeat reads or rework loops that erase token savings.
- Not a runtime orchestrator: `mandor` ships protocol docs, templates, and validation checks. It does not execute agents, manage API keys, or schedule containers.

## Related Projects

- [agentdiet](https://github.com/Rivaldi72/agentdiet): trim bloated context, instructions, and transcripts across coding agents.
- [lean-qa](https://github.com/Rivaldi72/lean-qa): keep QA verification cycles focused and token-efficient.

## Contributing & Checks

Run the zero-dependency validator (Node.js 20+) after editing manifests, links, or docs:

```bash
npm run check
```

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines on adding adapters and keeping vendor-specific syntax separated from core rules.

## License

MIT License. Copyright (c) 2026 Rivaldi Aliando. See [LICENSE](LICENSE).
