/**
 * Amer Karim Exam Item Analysis - difficulty, discrimination, KR-20 and
 * distractor analysis for a multiple choice test.
 * MIT License, Copyright (c) 2026 Amer Karim.
 */

export class AnalysisError extends Error {}

export interface ItemResult {
  index: number;
  /** proportion answering correctly */
  difficulty: number;
  /** point-biserial correlation with the total score */
  discrimination: number;
  /** option counts keyed by option letter, when options are supplied */
  options: Record<string, number> | null;
  flags: string[];
}

export interface TestResult {
  students: number;
  items: number;
  mean: number;
  standardDeviation: number;
  /** KR-20 internal consistency, null when it is undefined */
  reliability: number | null;
  itemResults: ItemResult[];
  flagged: number;
}

/** answers[s][i] is 1 for a correct answer, 0 for wrong. */
function checkMatrix(answers: number[][]): void {
  if (!Array.isArray(answers) || answers.length < 2) {
    throw new AnalysisError("at least two students are needed");
  }
  const width = answers[0].length;
  if (width < 2) throw new AnalysisError("at least two items are needed");
  for (const row of answers) {
    if (row.length !== width) throw new AnalysisError("every student needs the same number of items");
    for (const v of row) {
      if (v !== 0 && v !== 1) throw new AnalysisError("answers must be 0 or 1");
    }
  }
}

export function mean(values: number[]): number {
  if (values.length === 0) throw new AnalysisError("mean of nothing");
  return values.reduce((a, v) => a + v, 0) / values.length;
}

/** Sample standard deviation (n-1). */
export function standardDeviation(values: number[]): number {
  if (values.length < 2) throw new AnalysisError("a standard deviation needs two values");
  const m = mean(values);
  const variance = values.reduce((a, v) => a + (v - m) ** 2, 0) / (values.length - 1);
  return Math.sqrt(variance);
}

function pearson(x: number[], y: number[]): number {
  const mx = mean(x);
  const my = mean(y);
  let num = 0;
  let dx = 0;
  let dy = 0;
  for (let i = 0; i < x.length; i += 1) {
    num += (x[i] - mx) * (y[i] - my);
    dx += (x[i] - mx) ** 2;
    dy += (y[i] - my) ** 2;
  }
  if (dx === 0 || dy === 0) return 0;
  return num / Math.sqrt(dx * dy);
}

/** KR-20 from item difficulties and the total-score variance. */
export function kr20(difficulties: number[], totalVariance: number): number | null {
  if (difficulties.length === 0) throw new AnalysisError("no items");
  if (totalVariance < 0) throw new AnalysisError("a variance cannot be negative");
  if (totalVariance === 0) return null; // every student scored the same
  const k = difficulties.length;
  const pq = difficulties.reduce((a, p) => a + p * (1 - p), 0);
  return (k / (k - 1)) * (1 - pq / totalVariance);
}

/**
 * Analyses a scored test.
 * `options` is optional: options[s][i] is the letter the student chose.
 */
export function analyseTest(answers: number[][], options?: string[][]): TestResult {
  checkMatrix(answers);
  const students = answers.length;
  const items = answers[0].length;
  if (options) {
    if (options.length !== students) throw new AnalysisError("one option row per student");
    for (const row of options) {
      if (row.length !== items) throw new AnalysisError("one option per item per student");
    }
  }

  const totals = answers.map((row) => row.reduce((a, v) => a + v, 0));
  const totalMean = mean(totals);
  const totalSd = standardDeviation(totals);
  // KR-20 is defined with the population variance of the total scores; using
  // the sample variance pushes a perfectly consistent test above 1.
  const totalVariance =
    totals.reduce((a, v) => a + (v - totalMean) ** 2, 0) / totals.length;

  const difficulties: number[] = [];
  const itemResults: ItemResult[] = [];

  for (let i = 0; i < items; i += 1) {
    const column = answers.map((row) => row[i]);
    const difficulty = mean(column);
    difficulties.push(difficulty);

    // point-biserial: item score against the rest of the test
    const rest = totals.map((t, s) => t - answers[s][i]);
    let discrimination = pearson(column, rest);
    if (rest.every((v) => v === rest[0])) discrimination = 0;

    let optionCounts: Record<string, number> | null = null;
    if (options) {
      optionCounts = {};
      for (const row of options) {
        const key = row[i];
        optionCounts[key] = (optionCounts[key] ?? 0) + 1;
      }
    }

    const flags: string[] = [];
    if (difficulty >= 0.95) flags.push("too easy");
    if (difficulty <= 0.2) flags.push("too hard");
    if (discrimination < 0) flags.push("negative discrimination");
    if (discrimination < 0.2 && difficulty > 0.2 && difficulty < 0.95) {
      flags.push("weak discrimination");
    }
    if (optionCounts) {
      const keys = Object.keys(optionCounts).sort();
      for (const key of keys) {
        if (key !== "correct" && optionCounts[key] === 0) flags.push(`distractor ${key} unused`);
      }
    }

    itemResults.push({
      index: i,
      difficulty,
      discrimination,
      options: optionCounts,
      flags,
    });
  }

  return {
    students,
    items,
    mean: totalMean,
    standardDeviation: totalSd,
    reliability: kr20(difficulties, totalVariance),
    itemResults,
    flagged: itemResults.filter((item) => item.flags.length > 0).length,
  };
}

export function formatReport(result: TestResult): string {
  const lines = ["Amer Karim Exam Item Analysis"];
  lines.push(
    `${result.students} students, ${result.items} items, mean ${result.mean.toFixed(2)}, sd ${result.standardDeviation.toFixed(2)}`,
  );
  lines.push(
    `KR-20 ${result.reliability === null ? "undefined (no spread)" : result.reliability.toFixed(3)}`,
  );
  for (const item of result.itemResults) {
    const flag = item.flags.length ? `  [${item.flags.join(", ")}]` : "";
    lines.push(
      `  item ${item.index + 1}: difficulty ${item.difficulty.toFixed(3)}, discrimination ${item.discrimination.toFixed(3)}${flag}`,
    );
  }
  lines.push(`${result.flagged} of ${result.items} items flagged`);
  return lines.join("\n");
}
