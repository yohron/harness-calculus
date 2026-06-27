import type { HarnessRecommendation } from "../schemas/harness.schema.js";
import type { TaskInput } from "../schemas/task.schema.js";

export interface GeneratedFile {
  path: string;
  content: string;
}

export function generatePackage(task: TaskInput, recommendation: HarnessRecommendation): GeneratedFile[] {
  return [
    { path: "context-package.md", content: contextPackage(task, recommendation) },
    { path: "work-contract.md", content: workContract(task, recommendation) },
    { path: "acceptance-criteria.md", content: acceptanceCriteria(task) },
    { path: "evaluator-rubric.md", content: evaluatorRubric(recommendation) },
    { path: "reviewer-checklist.md", content: reviewerChecklist(task) },
    { path: "eval.yaml", content: evalPlan(task, recommendation) },
    { path: "agents-md-patch.md", content: agentsMdPatch(task) }
  ];
}

function contextPackage(task: TaskInput, recommendation: HarnessRecommendation): string {
  return `# Context Package

## Task
${task.task.title}

${task.task.description ?? "No task description provided."}

## Task Shape
${bulletObject(recommendation.taskShape)}

## Repository Context
${list("Stack", task.repo?.stack)}
${list("Verification commands", recommendation.commands)}

## Constraints
${list("Allowed paths", task.constraints?.allowed_paths)}
${list("Forbidden paths", task.constraints?.forbidden_paths)}
${list("Must not", task.constraints?.must_not)}

## Expected Output
${list("Deliverables", task.expected_output)}
`;
}

function workContract(task: TaskInput, recommendation: HarnessRecommendation): string {
  return `# Work Contract

## Goal
${task.task.title}

## Scope
Allowed:
${items(task.constraints?.allowed_paths)}

Forbidden:
${items(task.constraints?.forbidden_paths)}

## Required Harness
${items(recommendation.components)}

## Main Risks
${numbered(recommendation.failureModes)}

## Acceptance Criteria
${acceptanceBullets(task)}

## Done Means
- Implementation is complete for the stated goal.
- Verification commands have been run or explicitly marked unavailable.
- Changed files stay within the agreed scope or explain why scope expansion was required.
- No unresolved TODO, placeholder, or speculative implementation remains.
- The handoff notes include verification results and residual risks.
`;
}

function acceptanceCriteria(task: TaskInput): string {
  return `# Acceptance Criteria

${acceptanceChecklist(task)}

## Verification Evidence
${verificationChecklist(task)}
`;
}

function evaluatorRubric(recommendation: HarnessRecommendation): string {
  return `# Evaluator Rubric

Score each item as pass, concern, or fail. A fail means the agent should continue
work before asking for final review.

## Functional Correctness
- Does the implementation satisfy the stated task?
- Are edge cases called out in the task or constraints handled?

## Scope Control
- Are all changes justified by the work contract?
- Were forbidden areas avoided?

## Verification
- Were required commands run?
- Is any skipped command explained with a concrete blocker?

## Failure Mode Checks
${items(recommendation.failureModes)}

## Review Readiness
- Are residual risks documented?
- Is the diff small enough for a human reviewer to evaluate confidently?
`;
}

function reviewerChecklist(task: TaskInput): string {
  return `# Human Review Checklist

## Functional
- [ ] The requested behavior is complete.
- [ ] Existing behavior related to the touched area still works.

## Safety
${checkItems(task.constraints?.forbidden_paths, "No changes under")}
${checkItems(task.constraints?.must_not)}
- [ ] No unrelated large refactor or formatting churn is included.

## Quality
- [ ] The code follows existing architecture and naming.
- [ ] The implementation avoids unnecessary abstractions.
- [ ] Test, lint, and typecheck results are recorded in the handoff or PR.
`;
}

function evalPlan(task: TaskInput, recommendation: HarnessRecommendation): string {
  return `task: ${quoteYaml(task.task.title)}
recommended_level: ${recommendation.level.level}
recommended_level_label: ${quoteYaml(recommendation.level.label)}
risk_score: ${recommendation.riskScore.total}
required_commands:
${yamlList(recommendation.commands)}
failure_modes:
${yamlList(recommendation.failureModes)}
acceptance:
${yamlList(rawAcceptanceItems(task))}
human_review:
${yamlList([
    "Confirm implementation matches the stated task.",
    "Confirm forbidden paths and must-not constraints were respected.",
    "Confirm verification evidence is present."
  ])}
`;
}

function agentsMdPatch(task: TaskInput): string {
  return `# AGENTS.md Patch Suggestion

Add a repository-specific section like this:

\`\`\`md
## Agent Work Rules

- Read the task contract and acceptance criteria before editing code.
- Keep changes inside allowed scope unless the task contract explicitly expands it.
${(task.constraints?.forbidden_paths ?? []).map((path) => `- Do not modify \`${path}\` unless explicitly requested.`).join("\n")}
${(task.constraints?.must_not ?? []).map((rule) => `- ${rule}`).join("\n")}
- Run the documented test, lint, and typecheck commands before reporting done.
- Report skipped verification with the exact blocker.
- Include changed files, verification results, and residual risks in the final handoff.
\`\`\`
`;
}

function rawAcceptanceItems(task: TaskInput): string[] {
  const itemsList = [
    `Task goal is satisfied: ${task.task.title}`,
    "Changes stay within allowed scope.",
    "Forbidden paths and must-not constraints are respected."
  ];

  for (const command of [task.repo?.test_command, task.repo?.lint_command, task.repo?.typecheck_command]) {
    if (command) {
      itemsList.push(`${command} passes or has a documented blocker.`);
    }
  }

  return itemsList;
}

function acceptanceBullets(task: TaskInput): string {
  return items(rawAcceptanceItems(task));
}

function acceptanceChecklist(task: TaskInput): string {
  return rawAcceptanceItems(task).map((item) => `- [ ] ${item}`).join("\n");
}

function verificationChecklist(task: TaskInput): string {
  const commands = [task.repo?.test_command, task.repo?.lint_command, task.repo?.typecheck_command].filter(
    (command): command is string => Boolean(command)
  );

  if (commands.length === 0) {
    return "- [ ] No verification command was provided; reviewer confirms manual verification evidence.";
  }
  return commands.map((command) => `- [ ] \`${command}\` result recorded.`).join("\n");
}

function bulletObject(value: Record<string, string>): string {
  return Object.entries(value)
    .map(([key, item]) => `- ${key}: ${item}`)
    .join("\n");
}

function list(label: string, values: string[] | undefined): string {
  return `### ${label}\n${items(values)}`;
}

function items(values: string[] | undefined): string {
  if (!values || values.length === 0) {
    return "- Not specified";
  }
  return values.map((item) => `- ${item}`).join("\n");
}

function checkItems(values: string[] | undefined, prefix = ""): string {
  if (!values || values.length === 0) {
    return "";
  }
  return values.map((item) => `- [ ] ${prefix ? `${prefix} ` : ""}${item}`).join("\n");
}

function numbered(values: string[]): string {
  return values.map((item, index) => `${index + 1}. ${item}`).join("\n");
}

function yamlList(values: string[]): string {
  if (values.length === 0) {
    return "  []";
  }
  return values.map((item) => `  - ${quoteYaml(item)}`).join("\n");
}

function quoteYaml(value: string): string {
  return JSON.stringify(value);
}
