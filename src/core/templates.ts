export const starterTaskYaml = `task:
  title: "Add notification toggle to user settings"
  description: |
    Add an on/off notification toggle to the existing settings screen and persist
    the preference.

repo:
  stack:
    - Next.js
    - TypeScript
    - Prisma
  test_command: "npm test"
  lint_command: "npm run lint"
  typecheck_command: "npm run typecheck"

constraints:
  allowed_paths:
    - "app/settings/**"
    - "components/settings/**"
    - "prisma/schema.prisma"
  forbidden_paths:
    - "app/auth/**"
    - "lib/payment/**"
  must_not:
    - "Do not change authentication logic."
    - "Do not make destructive changes to existing database columns."

risk:
  ambiguity: medium
  blast_radius: medium
  verification_surface: medium
  security_sensitivity: low
  human_taste_dependency: medium

expected_output:
  - "Implementation PR"
  - "Passing tests"
  - "Reviewer checklist"
`;

export const starterRulesYaml = `risk_factors:
  ambiguity:
    low: 0
    medium: 2
    high: 4
  blast_radius:
    low: 0
    medium: 3
    high: 5
  verification_surface:
    high: 0
    medium: 2
    low: 5
  security_sensitivity:
    low: 0
    medium: 4
    high: 8
  human_taste_dependency:
    low: 0
    medium: 2
    high: 4

operating_envelope:
  "0-4": "Level 1 - Agent Draft Only"
  "5-9": "Level 2 - Agent Implements + Human Reviews"
  "10-15": "Level 3 - Agent Implements + Tests + Opens PR"
  "16-22": "Level 4 - Full Harness + Human Checkpoint"
  "23+": "Level 0 - Human Lead Required"
`;

export const templateFiles: Record<string, string> = {
  "context-package.md": `# Context Package

## Repository Context
- Stack:
- Verification commands:

## Relevant Areas
- Allowed paths:
- Forbidden paths:

## Important Constraints
- Must not:
`,
  "work-contract.md": `# Work Contract

## Goal

## Scope

## Acceptance Criteria

## Done Means
`,
  "acceptance-criteria.md": `# Acceptance Criteria

- [ ] The requested behavior is implemented.
- [ ] Verification commands have been run and recorded.
- [ ] The diff stays inside the stated scope.
`,
  "evaluator-rubric.md": `# Evaluator Rubric

Score each item as pass, concern, or fail.

## Functional Correctness

## Scope Control

## Verification

## Review Readiness
`,
  "reviewer-checklist.md": `# Human Review Checklist

## Functional
- [ ] The user-visible goal is complete.

## Safety
- [ ] Forbidden areas were not modified.

## Quality
- [ ] The implementation matches existing architecture and style.
`,
  "agents-md-patch.md": `# AGENTS.md Patch Suggestion

Add repository-specific build, test, validation, scope, and review rules here.
`
};
