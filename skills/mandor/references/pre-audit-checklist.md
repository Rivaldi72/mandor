# Pre-Audit Checklist (Worker-Side Gate)

Workers run this checklist before sending `[done]` to the Tier 0 coordinator. Submitting raw command logs or unreviewed diffs shifts rework back onto the coordinator and defeats the protocol.

## 1. Core Engineering Checks

### Diff Cleanliness

- Run `git diff` (and `git status`) inside your scope and read every changed line.
- Confirm no edits spilled outside your owned paths.
- Remove temporary debug prints, unused imports, commented-out blocks, and unrelated formatting churn.

### Complexity & Performance

- Record approximate time and space complexity (`O(1)`, `O(log N)`, `O(N)`, `O(N log N)`) for new loops, data transforms, or queries.
- Watch for hidden quadratic loops (`O(N^2)` nested scans or repeated array `.find()` inside loops); replace with indexed maps or sets where input size can grow.
- Bound memory when processing large collections (use streaming, pagination, or chunked iteration rather than loading unbounded sets into memory).

### Database & Query Safety

- Eliminate N+1 queries inside loops; prefer eager loading, batched `IN` queries, or joins.
- Avoid wrapping indexed columns in functions inside `WHERE` clauses when index lookup is expected.
- Qualify column names with table names in multi-table joins to prevent ambiguity.
- Avoid mutating databases, running destructive migrations, or seeding unless explicitly authorized in the brief.

### Error Handling & Boundaries

- Handle failure paths explicitly; avoid silent `catch` blocks that swallow errors or return misleading defaults.
- Preserve clear, actionable client errors (such as `4xx` validation messages) while masking internal stack traces and server details on unexpected `5xx` errors.
- Check nullability, empty collections, timeouts, and cancellation paths.

### Security Hygiene

- Never hardcode secrets, API keys, passwords, or private hostnames in source or test fixtures.
- Enforce authentication and authorization checks at the boundary where data is read or mutated (prevent object-level access bypasses).
- Parameterize SQL queries and sanitize untrusted output rendered into HTML, shells, or logs.

### Verification Evidence

- Run the static analysis, linter, typecheck, and targeted test commands specified in the brief.
- Report exact command names and outcomes (pass count, failure count, warning count). Do not summarize skipped checks as passed.
- Shut down any background daemon or watcher process started by your verification run.

## 2. Optional Stack Notes

Keep only the bullet matching the repository you touched.

- TypeScript / Node: verify strict typecheck (`tsc --noEmit`), lint, and targeted test runner; check async error handling and unawaited promises.
- Python: verify formatter/linter (`ruff` or equivalent), type checks if configured, and targeted `pytest`; avoid mutable default arguments and broad bare `except:`.
- Go: verify `go vet ./...` and targeted `go test -race ./...`; check ignored error returns and context cancellation in goroutines.
- PHP / Laravel: verify `php -l` on touched files, static analysis (`phpstan` if configured), N+1 eager loading, strict imports, and non-destructive test runs.
- Flutter / Dart: verify `flutter analyze` or `dart analyze`, targeted `flutter test`, controller/subscription disposal, and explicit loading/empty/error UI states.

## 3. Compact Pre-Audit Report Template (<= 50 Lines)

```text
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
