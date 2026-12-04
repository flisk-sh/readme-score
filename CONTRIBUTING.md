# Contributing to readme-score

Thank you for contributing!

## Setup

Install dependencies with [Bun](https://bun.sh):

```bash
cd services/app/web && bun install
cd ../../packages/readme-score && bun install
```

## Running Tests & Checks

Run the test suite, typecheck, and linter in each workspace:

```bash
# Web app
cd services/app/web
bun test
bun run typecheck
bun run lint

# CLI package
cd packages/readme-score
bun test
bun run typecheck
bun run lint
```

## Pull Requests

- Keep pull requests small, focused, and easy to review.
- Include tests for bug fixes and new features.
- Sign off your commits with `git commit -s` (DCO).
