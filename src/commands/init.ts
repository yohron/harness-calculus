import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { starterRulesYaml, starterTaskYaml, templateFiles } from "../core/templates.js";

export async function initCommand(args: string[]): Promise<void> {
  const force = args.includes("--force");
  const root = ".harness";
  const templatesDir = join(root, "templates");

  await mkdir(templatesDir, { recursive: true });
  await writeIfAllowed(join(root, "task.yaml"), starterTaskYaml, force);
  await writeIfAllowed(join(root, "rules.yaml"), starterRulesYaml, force);

  for (const [name, content] of Object.entries(templateFiles)) {
    await writeIfAllowed(join(templatesDir, name), content, force);
  }

  console.log(`Initialized ${root}/`);
  console.log("- .harness/task.yaml");
  console.log("- .harness/rules.yaml");
  console.log("- .harness/templates/");
}

async function writeIfAllowed(path: string, content: string, force: boolean): Promise<void> {
  if (!force && existsSync(path)) {
    return;
  }
  await writeFile(path, content, "utf8");
}
