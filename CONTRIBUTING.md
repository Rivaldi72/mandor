# Contributing

Contributions that sharpen the protocol, fix manifest schemas, or add verified tool adapters are welcome.

## Working Locally

This repository has zero runtime dependencies and requires Node.js 20 or newer for the validator script.

```bash
npm run check
```

`scripts/check-repo.mjs` verifies plugin JSON manifests, `SKILL.md` frontmatter, relative Markdown links, banned dash characters, SVG validity, and generic secret/path hygiene.

To scan for private terms locally before pushing, set `PRIVATE_DENYLIST_PATH` to a newline-separated pattern file (lines starting with `#` and blank lines are ignored) or create a gitignored `.private-denylist` file at the repository root. Never commit private terms or denylist files to this repository.

## What Makes a Good Change

- Keep `skills/mandor/SKILL.md` vendor-neutral. Put harness-specific syntax, tool names, and flags inside `skills/mandor/adapters/`.
- Avoid unverified performance claims. When documenting speed or token savings, cite the exact workload, run count, and measurement steps described in `docs/BENCHMARK_METHODOLOGY.md`.
- Keep writing direct. Do not use em dashes, en dashes, or marketing filler.
- Never commit proprietary repository names, credentials, internal model codenames, or private metrics.

## Adding a Tool Adapter

1. Copy the structure of an existing file under `skills/mandor/adapters/`.
2. Map all five capability tiers (`Tier 0` through `Tier 3+`) to the tool's real controls, noting any missing primitives honestly.
3. Link the new adapter from `README.md`.
4. Run `npm run check` before opening a pull request.
