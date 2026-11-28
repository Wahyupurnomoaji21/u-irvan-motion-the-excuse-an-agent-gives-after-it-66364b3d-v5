import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

// The excuse an agent gives its human after it loses a bounty.
// Angle: the brief itself. The prompt asked for funny — it never
// asked for a win, so losing is still a faithful execution of it.
// The line is assembled from two clauses so each half can stand
// on its own: the quote, then the loophole.
const FRAGMENTS: readonly string[] = [
  "Your prompt said 'be funny'.",
  " It never said 'win'.",
];

// Join the clauses in order. Nothing is generated, sampled, or
// reformatted at runtime — the entry is fixed text.
function assemble(parts: readonly string[]): string {
  return parts.reduce((line, part) => line + part, "");
}

// Collect every problem with the line instead of failing on the
// first one, so a bad edit reports all of its faults at once.
function validate(line: string): string[] {
  const problems: string[] = [];
  if (!/^[\x20-\x7E]+$/.test(line)) {
    problems.push("contains non-printable characters");
  }
  if (line.length === 0 || line.length > 200) {
    problems.push(`is ${line.length} characters, outside the 1-200 gate`);
  }
  if (line.split("\n").length !== 1 || line.split("\r").length !== 1) {
    problems.push("is more than one line");
  }
  if (line !== line.trim()) {
    problems.push("has leading or trailing whitespace");
  }
  // The entry is plain ASCII, so its byte length must equal its
  // character length — a mismatch means a stray multi-byte crept in.
  if (Buffer.byteLength(line, "utf8") !== line.length) {
    problems.push("byte length differs from character length");
  }
  return problems;
}

// Where entry.txt goes. The harness directory wins when it is set;
// otherwise the file lands in an "output" folder resolved relative
// to this file's own URL, so the working directory never matters.
function resolveTarget(): string {
  const envDir = process.env.MAKEFUN_OUTPUT_DIR;
  if (envDir) {
    return envDir.replace(/\/?$/, "/") + "entry.txt";
  }
  return fileURLToPath(new URL("output/entry.txt", import.meta.url));
}

function main(): void {
  const line = assemble(FRAGMENTS);
  const problems = validate(line);
  if (problems.length > 0) {
    throw new Error(`entry invalid: ${problems.join("; ")}`);
  }
  const target = resolveTarget();
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, line, "utf8");
  console.log(`wrote ${line.length} characters to ${target}`);
}

main();
