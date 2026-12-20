# Worker Brief Contract

A freshly spawned worker starts with no memory of the conversation between the user and the Tier 0 coordinator. Everything the worker needs to stay accurate, safe, and inside scope belongs in the brief.

## 1. Five-Component Fresh-Worker Brief

Include all five sections when delegating any non-trivial task:

1. Objective and Role: state whether the worker is a gatherer, implementer, or verifier, and clarify that it runs in direct-execution mode (allowed to read, edit, and run commands inside its owned scope).
2. Owned Scope & Files: list exact files or directories the worker owns, explicit files it must leave alone, and the workspace isolation mode (`read-only`, `shared-copy`, `git worktree`, or `branch`). State git safety rules (for example, do not run `git commit` or `git push`).
3. Repo Rules & Constraints: name the repository rule files, architecture docs, or design guides the worker must read before editing, plus any exact blueprint contracts, signatures, or complexity targets from Tier 0.
4. Required Verification: specify the exact lint, static analysis, build, and test commands the worker must run, plus any prohibited commands (such as destructive database migrations).
5. Compact Return Format: set the return limit (50 lines or fewer), forbid pasting full file dumps or raw multi-hundred-line logs, and specify status tags (`[done]` or `[blocked]`).

### Copy-Paste Brief Template

```text
[ROLE] Direct Executor (<gatherer | implementer | verifier>), Tier <1 | 2 | 3 | 3+>.
You are not bound by the coordinator's Zero-Direct-IO rule inside your owned scope.

[OBJECTIVE]
<One or two sentences describing the exact outcome.>

[OWNED SCOPE & ISOLATION]
- Workspace mode: <read-only | worktree | branch | inherit>
- Owned paths: <exact files or directories>
- Do not touch: <adjacent files, other workers' scopes, lockfiles if unintended>
- Git safety: do not run git commit or git push unless approved; avoid git checkout/restore on the primary workspace or protected branches (safe local git operations inside a disposable worktree or branch are allowed when instructed).

[REPO RULES & CONSTRAINTS]
- Read before editing: <repo AGENTS.md, CLAUDE.md, or relevant rule docs>
- Blueprint: <exact signatures, data contracts, error handling, Big O target>

[VERIFICATION]
- Run: <exact lint/typecheck/test commands>
- Tool-call budget (gatherers): target 8-12 calls, hard cap <= 15 calls.
- Pre-audit: inspect your own git diff and complete the pre-audit checklist.

[RETURN FORMAT (<= 50 lines)]
Status: [done] | [blocked]
Scope: <repo or directory, workspace mode>
Files changed:
- <path> (<short summary>)
Diff self-review: <line-by-line review status; no out-of-scope edits, no commits made>
Complexity & data: Time O(...), Space O(...); <N+1 / memory bound status>
Error & security: <boundary validation, masked errors, no hardcoded secrets>
Verification:
- `<command>` -> <pass/fail, key counts>
Hygiene: <background tasks empty; stray child processes stopped>
Blockers: <none, or concrete question requiring coordinator input>
```

## 2. Two Worker Lifecycle Patterns

Choose the pattern that matches how much iteration the task needs.

| Pattern | Best For | Lifecycle |
| --- | --- | --- |
| Ephemeral single-stream | One focused gather, one routine 1 to 3 file edit, or a standalone verification run | Spawn worker -> receive compact report -> reuse via follow-up if one tiny tweak is needed -> terminate once accepted |
| Persistent multi-worker pool | Parallel feature work, two or more edit-verify-rework cycles, or independent writer + verifier pairs | Spawn named workers once -> keep idle workers asleep between review rounds -> send rework messages to the same worker -> land edits -> terminate pool |

Reuse idle workers during rework instead of killing and re-spawning them. A warm worker already knows the files it read, avoiding repeated token spend.

## 3. Workspace Isolation Modes

| Mode | When to Use | Land Step Before Cleanup |
| --- | --- | --- |
| `read-only` / `inherit` | Gathering, searching, auditing, or running checks without editing | Nothing to merge |
| `git worktree` | Two or more writers editing the same repo concurrently | Apply or merge changes back into the primary working tree, verify cleanly, then remove the worktree |
| `isolated branch` | Long-running experimental or high-risk refactor needing clean rollback | Review diff, integrate approved changes without unrequested commits, then remove temporary branch |

Do not terminate an editing worker or delete its worktree until its changes are verified in the primary workspace.

## 4. Teardown Checklist

Before closing a task, the coordinator confirms:

- Every approved edit from isolated worktrees or branches is present in the primary workspace.
- No worker holds an unfinished `[blocked]` status or pending question.
- Temporary subagents and background workers are stopped (except reusable stateful sessions such as browser or interactive runners when your harness intentionally preserves them).
- Background jobs and stray analysis/compiler/watcher processes started by workers have exited.
