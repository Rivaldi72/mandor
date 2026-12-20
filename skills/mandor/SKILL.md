---
name: mandor
description: >-
  Model-agnostic, tool-agnostic multi-agent orchestration protocol. Splits planning from execution by keeping the Tier 0 coordinator read-only on files and commands while delegating gather, implementation, verification, and escalation to Tier 1 through Tier 3+ workers with budgeted tool calls, compact returns under 50 lines, and a worker-side pre-audit gate. Use when triggered by /mandor, "mandor", "orchestrate workers", or when coordinating multi-agent tasks across Claude Code, Codex, Cursor, Antigravity, or generic CLI harnesses.
---

# mandor

Multi-agent orchestration protocol for coding agents. It keeps the coordinator's context window focused on architecture, routing, and review by delegating file reads, edits, searches, and command execution to scoped specialist workers.

## 1. Zero-Direct-IO Coordinator & Direct-Execution Bypass

When this protocol is active, the main conversation acts as the Tier 0 coordinator:

- Do not call file read, search, write, edit, or shell execution tools directly from the coordinator thread, even for a quick one-file check. Route all IO to a worker.
- Do not paste full file contents, full diffs, or long raw logs back into the coordinator thread. Require compact structured summaries of 50 lines or fewer.

Direct-execution bypass applies in two cases:

- Standalone single-agent sessions where the user did not trigger `/mandor` and the harness has no subagent tool.
- Delegated workers spawned by the coordinator. A worker executes reads, edits, and verification directly inside its owned scope without adding another orchestration layer.

## 2. Five Abstract Capability Tiers

Pick the lowest tier that can complete the task accurately without underthinking. Never send multi-hop reasoning, database transactions, security reviews, or complex refactors to Tier 1.

| Tier | Role | Typical Work | Thinking Profile |
| --- | --- | --- | --- |
| Tier 0 | Coordinator | Planning, architecture blueprint, worker routing, diff audit, rework decisions, final response. Zero direct file or shell IO. | High reasoning, coordinator role |
| Tier 1 | Mechanical / 1-Hop | Batch lint or syntax checks, file inventory grep, format validation, exact 1-to-1 renames, single-hop lookups. | Minimal or zero reasoning |
| Tier 2 | Focused Gather & Routine | Codebase scanning, multi-hop targeted reads, routine edits (1 to 3 files) from an exact blueprint, standard unit tests, documentation updates, parallel checklist verification. | Balanced reasoning |
| Tier 3 | Deep Implementation & Review | Complex feature builds, cross-module refactors, query and Big O optimization, auth/RBAC/security audits, integration test suites, work requiring two or more edit-verify-rework cycles. | High reasoning |
| Tier 3+ | Escalation | Hard concurrency bugs, deadlocks, algorithmic bottlenecks, high-risk boundary migrations, or any task that failed once at Tier 3. | Extended/high reasoning |

Model mappings across providers (Anthropic Claude, OpenAI GPT/o-series, Google Gemini, DeepSeek, Qwen, and local models) and four anti-underthinking guardrails live in [references/capability-tier-matrix.md](references/capability-tier-matrix.md).

## 3. Budgeted Gather & Compact Return

Every discovery or scan worker operates under two explicit limits:

- Scope and step budget: assign one focused scope per worker, aiming for 8 to 12 tool calls with a hard cap of 15 tool calls. When exploration spans multiple modules or repositories, spawn 2 or 3 parallel gather workers instead of one long marathon agent.
- Compact return: instruct the worker to return a structured summary of 50 lines or fewer containing exact file paths, line ranges, key symbols, findings, and blockers. Omit raw file dumps and verbose tool logs.

## 4. Four-Step Orchestration Lifecycle

### Step 1: Clarify & Plan (Tier 0)

Restate the goal, identify unknowns, and decide which questions need targeted codebase discovery. If the task is a single-file typo or trivial rename in a standalone session, stop here and execute directly without spawning workers.

### Step 2: Scoped Gather (Tier 2, or Tier 1 for 1-hop)

Delegate reading, context lookup, or `git diff` collection to one or more bounded gather workers. Wait for their compact returns before drafting the implementation blueprint.

### Step 3: Brief & Delegate (Tier 1 / 2 / 3 / 3+)

Draft an exact blueprint naming target files, contracts, constraints, and verification commands. Route work using the five-component brief template in [references/worker-brief-contract.md](references/worker-brief-contract.md):

- One-round routine edits (1 to 3 files) or standard verification go to Tier 2.
- Pure 1-hop mechanical checks go to Tier 1.
- Complex logic, security, database work, deep code review, or parallel multi-worker builds go to Tier 3 (escalate to Tier 3+ after one failed attempt at Tier 3).
- When parallel workers edit overlapping repositories, isolate each writer in a separate worktree or branch.

### Step 4: Audit, Rework & Cleanup (Tier 0)

Review the worker's summary, verification results, and pre-audit checklist:

- If a requirement or check failed, send the feedback back to the same idle worker for another rework cycle instead of spawning a cold replacement.
- Once changes pass review and edits are landed in the primary workspace, stop temporary workers and verify no background tasks or stray child processes remain running.
- Never run unrequested `git commit` or `git push` unless the user explicitly asked for it.

## 5. Worker-Side Pre-Audit Gate

Workers verify their own output before reporting done so the coordinator avoids repeating basic checks. Every implementation or review worker follows [references/pre-audit-checklist.md](references/pre-audit-checklist.md):

- Inspect its own `git diff` line by line for scope creep, stray debug code, and missing edge cases.
- Run the relevant static checks, linters, and targeted tests for touched files.
- Report a compact compliance summary (50 lines or fewer) listing complexity/query safety, error handling, security checks, and exact command outcomes.

## 6. Session, Process & Context Hygiene

- Reuse idle workers during rework loops to avoid cold-start context reload cost.
- Land all edits from isolated worktrees or branches before removing or terminating workers.
- Instruct workers that invoke compilers, test watchers, or analysis daemons to shut down only the child processes they started (without touching the user's IDE or system services).
- After completing a major milestone, or once the coordinator thread reaches roughly 10 to 15 user turns with accumulated worker reports, suggest compacting the session or opening a fresh conversation for the next task.

## 7. References & Tool Adapters

- Capability tiers, anti-underthinking guardrails, and provider mappings: [references/capability-tier-matrix.md](references/capability-tier-matrix.md)
- Five-component worker brief, pooling, and isolation contract: [references/worker-brief-contract.md](references/worker-brief-contract.md)
- Engineering pre-audit checklist and compact return template: [references/pre-audit-checklist.md](references/pre-audit-checklist.md)
- Tool adapters: [Claude Code](adapters/claude-code.md), [Codex](adapters/codex.md), [Cursor](adapters/cursor.md), [Antigravity](adapters/antigravity.md), [OpenCode & Generic CLI](adapters/opencode-generic.md)
