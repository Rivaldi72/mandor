# Security Policy

## Scope

`mandor` ships Markdown instructions, JSON plugin manifests, SVG banners, and a local zero-dependency validation script (`scripts/check-repo.mjs`). It runs no server, stores no credentials, and makes no network requests.

## Risks Worth Reporting

- Prompt-injection patterns inside `SKILL.md`, reference files, or adapter examples.
- Unsafe shell or git mutation recommendations in default templates.
- Accidental leakage of secrets, private hosts, or personal paths.
- Bugs in `scripts/check-repo.mjs` that allow malformed manifests or broken checks to pass.

## Reporting a Vulnerability

Please use GitHub Security Advisories on `https://github.com/Rivaldi72/mandor/security/advisories/new` instead of opening a public issue for sensitive reports. Include the affected file path, reproduction steps, and suggested fix if you have one.

This is a personal open-source project maintained on a best-effort basis. Initial acknowledgment is typically within 7 days, with no formal SLA.
