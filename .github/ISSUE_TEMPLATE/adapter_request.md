---
name: Adapter request
description: Propose a new tool adapter under skills/mandor/adapters/.
labels: ["enhancement"]
---

## Target Tool

Name the CLI, IDE, or agent harness and link to its official documentation.

## Subagent and Isolation Primitives

List how the tool handles:

- Spawning a child agent or worker
- Selecting a model or reasoning level per worker
- Isolating concurrent edits (worktree, branch, sandbox, or manual)
- Returning compact output to the coordinator
- Terminating or reusing idle workers

## Verification

Note whether you tested the mapping against the tool version you listed.
