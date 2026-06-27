import type { TaskInput } from "../schemas/task.schema.js";

export function classifyTask(task: TaskInput): Record<string, string> {
  const risk = task.risk ?? {};
  return {
    ambiguity: risk.ambiguity ?? "medium",
    blast_radius: risk.blast_radius ?? "medium",
    verification_surface: risk.verification_surface ?? inferVerificationSurface(task),
    context_depth: risk.context_depth ?? "low",
    dependency_hiddenness: risk.dependency_hiddenness ?? "low",
    rollback_difficulty: risk.rollback_difficulty ?? "low",
    human_taste_dependency: risk.human_taste_dependency ?? "low",
    security_sensitivity: risk.security_sensitivity ?? "low"
  };
}

function inferVerificationSurface(task: TaskInput): "low" | "medium" | "high" {
  const repo = task.repo ?? {};
  const commandCount = [
    repo.test_command,
    repo.lint_command,
    repo.typecheck_command
  ].filter(Boolean).length;

  if (commandCount >= 2) {
    return "high";
  }
  if (commandCount === 1) {
    return "medium";
  }
  return "low";
}
