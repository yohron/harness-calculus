# AGENTS.md

## Project Rules

- Read `requirement.md` before changing product behavior.
- Keep the CLI deterministic; do not add an LLM dependency to the MVP path.
- Prefer small, explicit rule-engine changes in `src/core/` over broad abstractions.
- Keep command behavior documented in `README.md`.
- Treat `src/core/**`, `src/commands/**`, `src/schemas/**`, `docs/**`, `examples/**`, and `harnesses/**` as the normal scope for product changes.
- Do not modify publishing, CI, or package metadata unless the requested change requires it.
- Run `npm test`, `npm run lint`, and `npm run typecheck` before reporting completion.
- Generated harness output should remain reviewable Markdown or YAML.
