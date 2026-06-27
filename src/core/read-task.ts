import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { validateTaskInput, type TaskInput } from "../schemas/task.schema.js";

export async function readTaskFile(path: string): Promise<TaskInput> {
  const raw = await readFile(path, "utf8");
  const parsed = parseTaskDocument(raw, extname(path));
  return validateTaskInput(parsed);
}

export function parseTaskDocument(raw: string, extension = ".yaml"): unknown {
  if (extension === ".json") {
    return JSON.parse(raw);
  }
  return parseYamlSubset(raw);
}

interface YamlLine {
  indent: number;
  raw: string;
  text: string;
  lineNumber: number;
}

class Parser {
  private index = 0;

  constructor(private readonly lines: YamlLine[]) {}

  parse(): unknown {
    if (this.lines.length === 0) {
      return {};
    }
    const result = this.parseBlock(this.lines[0]?.indent ?? 0);
    if (this.peek()) {
      throw this.error("Unexpected trailing content.");
    }
    return result;
  }

  private parseBlock(indent: number): unknown {
    const line = this.peek();
    if (!line) {
      return {};
    }
    if (line.indent < indent) {
      return {};
    }
    if (line.text.startsWith("- ")) {
      return this.parseArray(line.indent);
    }
    return this.parseObject(line.indent);
  }

  private parseObject(indent: number): Record<string, unknown> {
    const object: Record<string, unknown> = {};

    while (true) {
      const line = this.peek();
      if (!line || line.indent < indent) {
        break;
      }
      if (line.indent > indent) {
        throw this.error(`Unexpected indentation at line ${line.lineNumber}.`);
      }
      if (line.text.startsWith("- ")) {
        break;
      }

      const separator = line.text.indexOf(":");
      if (separator === -1) {
        throw this.error(`Expected "key: value" at line ${line.lineNumber}.`);
      }

      const key = line.text.slice(0, separator).trim();
      const rawValue = line.text.slice(separator + 1).trim();
      if (!key) {
        throw this.error(`Missing key at line ${line.lineNumber}.`);
      }

      this.index += 1;
      if (rawValue === "|") {
        object[key] = this.collectBlockScalar(indent);
      } else if (rawValue === "") {
        const next = this.peek();
        object[key] = next && next.indent > indent ? this.parseBlock(next.indent) : {};
      } else {
        object[key] = parseScalar(rawValue);
      }
    }

    return object;
  }

  private parseArray(indent: number): unknown[] {
    const items: unknown[] = [];

    while (true) {
      const line = this.peek();
      if (!line || line.indent < indent) {
        break;
      }
      if (line.indent > indent) {
        throw this.error(`Unexpected indentation at line ${line.lineNumber}.`);
      }
      if (!line.text.startsWith("- ")) {
        break;
      }

      const rawValue = line.text.slice(2).trim();
      this.index += 1;
      if (rawValue === "") {
        const next = this.peek();
        items.push(next && next.indent > indent ? this.parseBlock(next.indent) : null);
      } else if (looksLikeInlineObject(rawValue)) {
        items.push(parseInlineObject(rawValue));
      } else {
        items.push(parseScalar(rawValue));
      }
    }

    return items;
  }

  private collectBlockScalar(parentIndent: number): string {
    const parts: string[] = [];

    while (true) {
      const line = this.peek();
      if (!line || line.indent <= parentIndent) {
        break;
      }
      const trimBy = Math.min(parentIndent + 2, line.raw.length);
      parts.push(line.raw.slice(trimBy));
      this.index += 1;
    }

    return parts.join("\n").trimEnd();
  }

  private peek(): YamlLine | undefined {
    return this.lines[this.index];
  }

  private error(message: string): Error {
    return new Error(`Invalid YAML subset: ${message}`);
  }
}

function parseYamlSubset(raw: string): unknown {
  const lines = raw
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line, index): YamlLine | undefined => {
      if (line.trim() === "" || line.trimStart().startsWith("#")) {
        return undefined;
      }
      return {
        indent: line.match(/^ */)?.[0].length ?? 0,
        raw: line,
        text: line.trim(),
        lineNumber: index + 1
      };
    })
    .filter((line): line is YamlLine => Boolean(line));

  return new Parser(lines).parse();
}

function parseScalar(value: string): unknown {
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    return value.slice(1, -1);
  }
  if (value === "true") {
    return true;
  }
  if (value === "false") {
    return false;
  }
  if (value === "null") {
    return null;
  }
  if (/^-?\d+(\.\d+)?$/.test(value)) {
    return Number(value);
  }
  return value;
}

function looksLikeInlineObject(value: string): boolean {
  return /^[A-Za-z0-9_-]+:\s/.test(value);
}

function parseInlineObject(value: string): Record<string, unknown> {
  const separator = value.indexOf(":");
  const key = value.slice(0, separator).trim();
  const raw = value.slice(separator + 1).trim();
  return { [key]: parseScalar(raw) };
}
