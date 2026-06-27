# Harness Calculus

AI coding agents are getting stronger, but the hard question is no longer:

> Can the model code?

The hard question is:

> How much harness does this task need?

Harness Calculus classifies software tasks, predicts likely agent failure modes,
and generates the minimal reliable harness: context, constraints, acceptance
criteria, verification gates, evaluator rubrics, and human review checklists.

It is not a tool for making agents autonomous by default. It is a tool for
designing trustworthy delegation.

## Why Not Ask the Agent Directly?

Raw agent prompts leave too much of the delegation design inside the agent's
private reasoning. The agent has to infer scope, risk, verification commands,
done criteria, review needs, and forbidden areas from an underspecified request.
That can work for small tasks, but it is hard to reproduce, audit, or scale
across a team.

Harness Calculus moves those decisions outside the model and turns them into
reviewable artifacts:

| Concern | Raw agent prompt | Harness Calculus |
| --- | --- | --- |
| Task understanding | Inferred by the agent | Classified as a task shape |
| Risk | Mostly implicit | Scored and explained |
| Scope | Often vague | Allowed and forbidden paths |
| Completion | Agent-defined | Acceptance criteria and done means |
| Verification | Easy to skip | Test, lint, and typecheck gates |
| Review | Decided after the fact | Reviewer checklist and evaluator rubric |
| Team use | Prompt craft | Repeatable process |

The point is not to make every task heavier. Low-risk work can stay lightweight.
The point is to add only the harness needed for the task's ambiguity, blast
radius, verification surface, security sensitivity, and human judgment needs.

## How It Works

Harness Calculus takes structured task context as input:

- the task goal and description
- repository stack and verification commands
- allowed paths, forbidden paths, and must-not rules
- risk factors such as ambiguity, blast radius, and verification surface
- expected output such as a PR, passing tests, or a review checklist

It then performs a deterministic recommendation flow:

1. Classify the task shape.
2. Score the risk factors.
3. Recommend an operating level.
4. Predict likely agent failure modes.
5. Select the required harness components.
6. Generate Markdown and YAML artifacts that an agent and reviewer can use.

This makes the recommendation explainable. The score is visible, the failure
modes are named, and the generated files show exactly what the agent is expected
to do before it reports completion.

## Who Benefits?

| User | Benefit |
| --- | --- |
| Engineers | Turn vague implementation requests into scoped, test-gated agent work. |
| Tech Leads and EMs | Decide which tasks can be delegated and where human review is required. |
| AI adoption teams | Standardize agent use instead of relying on individual prompt craft. |
| OSS maintainers | Make repositories easier for coding agents and contributors to work in. |
| Enterprise teams | Add governance: scope boundaries, verification evidence, and review checkpoints. |

## Quick Start

```bash
npm install
npm run build
npx harness-calculus recommend examples/feature-medium/task.yaml
npx harness-calculus generate examples/feature-medium/task.yaml
```

Create a starter harness folder in an existing repository:

```bash
npx harness-calculus init
```

Audit a repository for agent readiness:

```bash
npx harness-calculus audit
```

Compare harness experiments:

```bash
npx harness-calculus compare examples/compare-runs
```

## Commands

| Command | Purpose |
| --- | --- |
| `init` | Creates `.harness/` with a starter task, rules, and templates. |
| `recommend <task.yaml>` | Scores the task and prints the recommended operating envelope. |
| `generate <task.yaml>` | Writes a harness package to `.harness/generated/`. |
| `audit [repo]` | Checks whether a repository exposes enough instructions and verification signals for agents. |
| `compare <runs-dir>` | Compares run metrics across raw prompts and harness variants. |

## What It Generates

`generate` writes:

- `context-package.md`
- `work-contract.md`
- `acceptance-criteria.md`
- `evaluator-rubric.md`
- `reviewer-checklist.md`
- `eval.yaml`
- `agents-md-patch.md`

These files are designed to be pasted into Codex, Claude Code, Copilot coding
agent, Cursor, or any other coding agent workflow.

## Scoring Philosophy

Harness Calculus uses a deterministic rule engine in the MVP. The score is not
an absolute answer and should not replace engineering judgment.

> The score is a lens for structuring judgment, not a substitute for judgment.

The default risk factors are:

- ambiguity
- blast radius
- verification surface
- security sensitivity
- human taste dependency

The generated recommendation explains the score, the likely failure modes, and
the harness components that reduce those risks.

## Run Comparison

`compare` reads subdirectories containing `metrics.json`, `metrics.yaml`,
`run.yaml`, or `eval.yaml` and prints a compact comparison table for test, lint,
typecheck, diff size, touched files, failure mode, rerun count, time, and cost.

## Example

```bash
npx harness-calculus recommend examples/feature-medium/task.yaml
```

Output excerpt:

```text
Recommended Harness: Level 3 - Agent Implements + Tests + Opens PR

Why:
- medium ambiguity adds 2
- medium blast radius adds 3
- medium verification surface adds 2
- high human taste dependency adds 4

Main Failure Modes:
1. spec drift
2. shallow QA
3. hallucinated success
4. over-editing
```

## Japanese Summary

AI coding agentは強くなっている。
しかし、本当に難しい問いは「モデルはコードを書けるか？」ではない。

> このタスクをagentに任せるには、どれくらいのharnessが必要か？

Harness Calculusは、ソフトウェア開発タスクの形を分類し、agentの失敗
モードを予測し、最小十分なharnessを生成する。

生のagentに直接頼む場合との違いは、スコープ、リスク、完了条件、
検証コマンド、人間レビュー観点をagentの暗黙推論に閉じ込めず、
チームで確認できる成果物として外部化することです。

Stop asking agents directly. Start designing the harness.
