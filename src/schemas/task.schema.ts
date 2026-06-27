export type RiskLevel = "low" | "medium" | "high";
export type VerificationSurface = "low" | "medium" | "high";

export interface TaskInput {
  task: {
    title: string;
    description?: string;
  };
  repo?: {
    stack?: string[];
    test_command?: string;
    lint_command?: string;
    typecheck_command?: string;
  };
  constraints?: {
    allowed_paths?: string[];
    forbidden_paths?: string[];
    must_not?: string[];
  };
  risk?: {
    ambiguity?: RiskLevel;
    blast_radius?: RiskLevel;
    verification_surface?: VerificationSurface;
    security_sensitivity?: RiskLevel;
    human_taste_dependency?: RiskLevel;
    context_depth?: RiskLevel;
    dependency_hiddenness?: RiskLevel;
    rollback_difficulty?: RiskLevel;
  };
  expected_output?: string[];
}

const riskLevels = new Set(["low", "medium", "high"]);

export function validateTaskInput(value: unknown): TaskInput {
  if (!isRecord(value)) {
    throw new Error("Task file must contain an object.");
  }

  const task = value.task;
  if (!isRecord(task) || typeof task.title !== "string" || task.title.trim() === "") {
    throw new Error("Task file must contain task.title.");
  }

  if (task.description !== undefined && typeof task.description !== "string") {
    throw new Error("task.description must be a string when provided.");
  }

  const repo = optionalRecord(value.repo, "repo");
  const constraints = optionalRecord(value.constraints, "constraints");
  const risk = optionalRecord(value.risk, "risk");

  const result: TaskInput = {
    task: {
      title: task.title,
      description: task.description
    }
  };

  if (repo) {
    result.repo = {
      stack: optionalStringArray(repo.stack, "repo.stack"),
      test_command: optionalString(repo.test_command, "repo.test_command"),
      lint_command: optionalString(repo.lint_command, "repo.lint_command"),
      typecheck_command: optionalString(repo.typecheck_command, "repo.typecheck_command")
    };
  }

  if (constraints) {
    result.constraints = {
      allowed_paths: optionalStringArray(constraints.allowed_paths, "constraints.allowed_paths"),
      forbidden_paths: optionalStringArray(constraints.forbidden_paths, "constraints.forbidden_paths"),
      must_not: optionalStringArray(constraints.must_not, "constraints.must_not")
    };
  }

  if (risk) {
    result.risk = {};
    for (const [key, raw] of Object.entries(risk)) {
      if (raw === undefined) {
        continue;
      }
      if (typeof raw !== "string" || !riskLevels.has(raw)) {
        throw new Error(`risk.${key} must be low, medium, or high.`);
      }
      result.risk[key as keyof NonNullable<TaskInput["risk"]>] = raw as RiskLevel;
    }
  }

  result.expected_output = optionalStringArray(value.expected_output, "expected_output");

  return result;
}

function optionalString(value: unknown, field: string): string | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (typeof value !== "string") {
    throw new Error(`${field} must be a string.`);
  }
  return value;
}

function optionalStringArray(value: unknown, field: string): string[] | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!Array.isArray(value) || !value.every((item) => typeof item === "string")) {
    throw new Error(`${field} must be a string array.`);
  }
  return value;
}

function optionalRecord(value: unknown, field: string): Record<string, unknown> | undefined {
  if (value === undefined) {
    return undefined;
  }
  if (!isRecord(value)) {
    throw new Error(`${field} must be an object.`);
  }
  return value;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
