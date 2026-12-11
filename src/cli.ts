#!/usr/bin/env node
/**
 * Amer Karim Exam Item Analysis command line.
 * usage: node dist/src/cli.js --file answers.json [--json]
 */
import { readFileSync } from "node:fs";
import { analyseTest, AnalysisError, formatReport } from "./analysis.js";

function usage(): void {
  console.log(
    [
      "Amer Karim - exam item analysis",
      "",
      "usage: item-analysis --file answers.json [--json]",
      "",
      '  answers.json: { "answers": [[1,0,1], ...], "options": [["A","B","C"], ...] }',
      "  answers are 1 (correct) or 0 (wrong); options are optional.",
    ].join("\n"),
  );
}

function main(argv: string[]): number {
  let file = "";
  let json = false;
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--file") { file = argv[i + 1] ?? ""; i += 1; }
    else if (arg === "--json") json = true;
    else if (arg === "--help" || arg === "-h") { usage(); return 0; }
    else { console.error(`unknown option ${arg}`); usage(); return 2; }
  }
  if (!file) { usage(); return 2; }

  try {
    const raw = JSON.parse(readFileSync(file, "utf8")) as {
      answers?: number[][];
      options?: string[][];
    };
    if (!raw.answers) throw new AnalysisError("the file needs an answers matrix");
    const result = analyseTest(raw.answers, raw.options);
    if (json) {
      console.log(JSON.stringify({ status: "ok", ...result }));
    } else {
      console.log(formatReport(result));
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.error(`error: ${message}`);
    if (json) console.log(JSON.stringify({ status: "error", message }));
    return 2;
  }
}

process.exit(main(process.argv.slice(2)));
