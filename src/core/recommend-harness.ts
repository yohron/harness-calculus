import { classifyTask } from "./classify-task.js";
import { scoreRisk } from "./score-risk.js";
import type { HarnessRecommendation, OperatingLevel } from "../schemas/harness.schema.js";
import type { TaskInput } from "../schemas/task.schema.js";

const levels: OperatingLevel[] = [
  { level: 0, label: "Human Lead Required", description: "Human leads the work; agents may draft narrow artifacts." },
  { level: 1, label: "Agent Draft Only", description: "Agent drafts a proposal or patch; human controls implementation." },
  { level: 2, label: "Agent Implements + Human Reviews", description: "Agent may implement inside clear scope; human reviews before merge." },
  { level: 3, label: "Agent Implements + Tests + Opens PR", description: "Agent implements, runs verification, and prepares a PR for review." },
  { level: 4, label: "Full Harness + Human Checkpoint", description: "Agent works through strict contract, gates, and explicit human checkpoints." }
];

export function recommendHarness(task: TaskInput): HarnessRecommendation {
  const taskShape = classifyTask(task);
  const riskScore = scoreRisk(task);
  const level = levelForScore(riskScore.total);
  const failureModes = inferFailureModes(taskShape, riskScore.total);
  const components = inferComponents(task, taskShape, level.level, failureModes);
  const commands = [
    task.repo?.test_command,
    task.repo?.lint_command,
    task.repo?.typecheck_command
  ].filter((command): command is string => Boolean(command));

  return {
    taskShape,
    riskScore,
    level,
    failureModes,
    components,
    commands
  };
}

export function levelForScore(score: number): OperatingLevel {
  if (score >= 23) {
    return levels[0];
  }
  if (score >= 16) {
    return levels[4];
  }
  if (score >= 10) {
    return levels[3];
  }
  if (score >= 5) {
    return levels[2];
  }
  return levels[1];
}

function inferFailureModes(taskShape: Record<string, string>, score: number): string[] {
  const modes = new Set<string>();

  if (isMediumOrHigh(taskShape.ambiguity)) {
    modes.add("spec drift");
    modes.add("premature completion");
  }
  if (taskShape.verification_surface === "low" || taskShape.verification_surface === "medium") {
    modes.add("shallow QA");
    modes.add("hallucinated success");
    modes.add("test-blind implementation");
  }
  if (isMediumOrHigh(taskShape.blast_radius)) {
    modes.add("over-editing");
    modes.add("hidden dependency miss");
  }
  if (isMediumOrHigh(taskShape.context_depth) || isMediumOrHigh(taskShape.dependency_hiddenness)) {
    modes.add("context loss");
  }
  if (isMediumOrHigh(taskShape.human_taste_dependency)) {
    modes.add("wrong abstraction");
    modes.add("review theater");
  }
  if (isMediumOrHigh(taskShape.security_sensitivity)) {
    modes.add("permission overreach");
  }
  if (score >= 16) {
    modes.add("rollback difficulty");
  }

  return [...modes].slice(0, 8);
}

function inferComponents(
  task: TaskInput,
  taskShape: Record<string, string>,
  level: number,
  failureModes: string[]
): string[] {
  const components = new Set<string>(["Acceptance Criteria"]);

  if (level >= 2) {
    components.add("Work Contract");
    components.add("Reviewer Checklist");
  }

  if (isMediumOrHigh(taskShape.ambiguity) || isMediumOrHigh(taskShape.context_depth)) {
    components.add("Context Package");
  }
  if ((task.repo?.test_command || task.repo?.lint_command || task.repo?.typecheck_command) !== undefined) {
    components.add("Test Gate");
  }
  if (failureModes.includes("shallow QA") || failureModes.includes("wrong abstraction")) {
    components.add("Evaluator Rubric");
  }
  if (level >= 2) {
    components.add("Human Checkpoint");
  }
  if (
    (task.constraints?.allowed_paths?.length ?? 0) > 0 ||
    (task.constraints?.forbidden_paths?.length ?? 0) > 0 ||
    (task.constraints?.must_not?.length ?? 0) > 0
  ) {
    components.add("Permission Boundary");
  }
  if (level >= 3) {
    components.add("Handoff Artifact");
  }
  if (
    taskShape.blast_radius === "high" ||
    taskShape.rollback_difficulty === "high" ||
    isMediumOrHigh(taskShape.security_sensitivity)
  ) {
    components.add("Rollback Plan");
  }

  return [...components];
}

function isMediumOrHigh(value: string | undefined): boolean {
  return value === "medium" || value === "high";
}
