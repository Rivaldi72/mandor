# Capability Tier Matrix

This guide maps the five abstract tiers in `SKILL.md` to concrete workloads, anti-underthinking guardrails, and example models across major providers. Model names evolve quickly; treat the mapping table as representative pairings based on reasoning tier, not fixed vendor endorsements.

## 1. Five-Tier Matrix

| Tier | Primary Responsibility | Tool Call Profile | Avoid Using For |
| --- | --- | --- | --- |
| Tier 0: Coordinator | Requirements, architecture blueprint, worker briefs, diff audit, rework routing, user communication | Zero direct file or shell IO | Reading raw source files, running linters, applying edits directly |
| Tier 1: Mechanical / 1-Hop | Batch syntax/lint checks, inventory grep, formatting checks, exact 1-to-1 renames, single-file constant lookups | Short deterministic calls, minimal or zero thinking | Multi-hop tracing, business logic, SQL/query tuning, RBAC/security audits, code review |
| Tier 2: Focused Gather & Routine | Scoped multi-hop scans (8 to 12 target, cap <= 15 calls), compact summary <= 50 lines, routine 1 to 3 file edits from an exact blueprint, standard unit tests, doc updates, parallel checklist verification | Balanced reasoning, single round or parallel helper | Concurrency bugs, deadlocks, security boundary redesign, high-risk cross-module refactors |
| Tier 3: Deep Implementation & Review | Complex feature builds, service/module refactors, query and Big O optimization, auth/RBAC/security review, integration tests, parallel multi-worker editing | High reasoning, 2+ edit-verify-rework cycles | Trivial typo fixes or reading a single known config line |
| Tier 3+: Escalation | Hard race conditions, cluster deadlocks, algorithmic bottlenecks, risky core migrations, or retries after 1 failed Tier 3 attempt | Extended/high reasoning | Routine CRUD, documentation edits, or normal feature work handled well by Tier 3 |

## 2. Four Anti-Underthinking Guardrails

Saving tokens by picking a weaker tier backfires when a worker misses a bug or loops on wrong edits. Apply these four rules before spawning any worker:

1. Respect the 1-hop limit of Tier 1. If answering requires following imports across files, interpreting behavior, or drawing a conclusion, use Tier 2 or higher.
2. When torn between Tier 1 and Tier 2, pick Tier 2. Re-running a failed Tier 1 lookup costs more wall-clock time than running Tier 2 once.
3. For database queries, transactions, authentication, authorization, security checks, tricky state machines, or substantive code reviews, start at Tier 3 minimum. Do not downgrade these tasks to Tier 1 or Tier 2.
4. When a Tier 3 worker fails an audit once on concurrency, subtle state bugs, or algorithmic correctness, escalate to Tier 3+ or pull the design decision back to the Tier 0 coordinator.

## 3. Routing Decision Flow

```text
Task arrives at Tier 0 Coordinator
  |
  +-- Deterministic 1-hop / zero reasoning (lint, grep, format, 1-to-1 rename)?
  |     -> YES: Tier 1
  |
  +-- Multi-hop read, <= 15 tool calls, docs, standard unit test, or exact 1-3 file edit?
  |     -> YES: Tier 2 (fan out 2-3 parallel workers if spanning multiple domains)
  |
  +-- Business logic, DB/Big O, security/RBAC, complex state, code review, or 2+ rework cycles?
  |     -> YES: Tier 3
  |
  +-- Failed once at Tier 3, or involves race conditions / deadlocks / hard algorithms?
        -> YES: Tier 3+ (or redesign at Tier 0)
```

## 4. Provider-Neutral Model Mapping Examples

Pair each abstract tier with whatever model and reasoning effort your runtime exposes. Always check your provider's current model catalog.

| Tier | Anthropic Claude | OpenAI GPT / o-series | Google Gemini | Open-Weight / Local |
| --- | --- | --- | --- | --- |
| Tier 0: Coordinator | Opus (high effort) or Sonnet (high effort) | Frontier reasoning model (high effort) | Gemini Pro / frontier reasoning | Strongest local or hosted reasoning model (e.g., DeepSeek R1/V3 class, Qwen Max/Coder 70B+) |
| Tier 1: Mechanical / 1-Hop | Haiku | Small / mini model (low effort) | Gemini Flash-Lite / lowest reasoning tier | Small fast coder model (7B to 14B) |
| Tier 2: Focused Gather & Routine | Sonnet (medium effort) | Balanced general or coding model (medium effort) | Gemini Flash (medium effort) | Mid-size coding model (32B class or hosted Qwen Coder / DeepSeek V3) |
| Tier 3: Deep Implementation & Review | Sonnet (high effort) or Opus | Coding or reasoning model (high effort) | Gemini Pro or Flash (high effort) | Full-size reasoning coder (DeepSeek R1/V3, Qwen Coder large) |
| Tier 3+: Escalation | Opus (extended/high reasoning) | Top reasoning model (xhigh effort) | Gemini Pro (extended/high reasoning) | Top reasoning model available with extended/high reasoning |

## 5. Adapter Notes

- Some harnesses let you pass an explicit effort parameter (`low`, `medium`, `high`, `xhigh`) alongside a single model family. Map Tiers 1 through 3+ to those effort levels.
- Other harnesses select separate model IDs per subagent role. Assign distinct model IDs per tier as shown above.
- If a runtime exposes only one model, keep the protocol benefits anyway: use fresh scoped worker contexts, enforce the 15-call gather budget, and require 50-line compact returns so the coordinator stays clean.
