import test from "node:test";
import assert from "node:assert/strict";
import { recommendHarness } from "./recommend-harness.js";
import { parseTaskDocument } from "./read-task.js";
import { validateTaskInput } from "../schemas/task.schema.js";

test("recommends level 3 for a UI feature with persistence risk", () => {
  const task = validateTaskInput({
    task: { title: "Add notification toggle" },
    repo: {
      test_command: "npm test",
      lint_command: "npm run lint",
      typecheck_command: "npm run typecheck"
    },
    risk: {
      ambiguity: "medium",
      blast_radius: "medium",
      verification_surface: "medium",
      security_sensitivity: "low",
      human_taste_dependency: "high"
    }
  });

  const recommendation = recommendHarness(task);

  assert.equal(recommendation.riskScore.total, 11);
  assert.equal(recommendation.level.level, 3);
  assert.match(recommendation.failureModes.join(","), /spec drift/);
});

test("parses the supported YAML task subset", () => {
  const parsed = validateTaskInput(
    parseTaskDocument(`task:
  title: "Example"
  description: |
    First line
    Second line
risk:
  ambiguity: low
  blast_radius: low
  verification_surface: high
`, ".yaml")
  );

  assert.equal(parsed.task.title, "Example");
  assert.equal(parsed.task.description, "First line\nSecond line");
  assert.equal(parsed.risk?.verification_surface, "high");
});

test("keeps low-risk bugfix recommendations lightweight", () => {
  const task = validateTaskInput({
    task: { title: "Fix copy" },
    repo: {
      test_command: "npm test"
    },
    risk: {
      ambiguity: "low",
      blast_radius: "low",
      verification_surface: "high",
      security_sensitivity: "low",
      human_taste_dependency: "low"
    }
  });

  const recommendation = recommendHarness(task);

  assert.equal(recommendation.level.level, 1);
  assert.deepEqual(recommendation.failureModes, []);
  assert.deepEqual(recommendation.components, ["Acceptance Criteria", "Test Gate"]);
});
