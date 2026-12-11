import assert from "node:assert/strict";
import test from "node:test";
import { analyseTest, AnalysisError, formatReport, kr20, mean, standardDeviation } from "../src/analysis.js";

// Five students, four items. Totals: 4, 3, 2, 1, 0.
const answers = [
  [1, 1, 1, 1],
  [1, 1, 1, 0],
  [1, 1, 0, 0],
  [1, 0, 0, 0],
  [0, 0, 0, 0],
];

test("means and standard deviations", () => {
  assert.equal(mean([1, 2, 3, 4]), 2.5);
  assert.ok(Math.abs(standardDeviation([2, 4, 4, 4, 5, 5, 7, 9]) - 2.138089935299395) < 1e-12);
  assert.throws(() => mean([]), AnalysisError);
  assert.throws(() => standardDeviation([1]), AnalysisError);
});

test("item difficulty is the proportion correct", () => {
  const r = analyseTest(answers);
  assert.equal(r.items, 4);
  assert.equal(r.students, 5);
  assert.equal(r.itemResults[0].difficulty, 0.8);
  assert.equal(r.itemResults[1].difficulty, 0.6);
  assert.equal(r.itemResults[2].difficulty, 0.4);
  assert.equal(r.itemResults[3].difficulty, 0.2);
});

test("discrimination is positive when the item agrees with the rest", () => {
  const r = analyseTest(answers);
  for (const item of r.itemResults.slice(0, 3)) {
    assert.ok(item.discrimination > 0, `item ${item.index + 1}`);
  }
});

test("a reversed item has negative discrimination", () => {
  const reversed = [
    [1, 1, 1, 0],
    [1, 1, 1, 1],
    [1, 1, 0, 1],
    [1, 0, 0, 1],
    [0, 0, 0, 1],
  ];
  const r = analyseTest(reversed);
  assert.ok(r.itemResults[3].discrimination < 0);
  assert.ok(r.itemResults[3].flags.includes("negative discrimination"));
});

test("KR-20 is one for a perfectly consistent test and undefined without spread", () => {
  // every item answered the same way as every other item
  const perfect = [
    [1, 1, 1, 1],
    [1, 1, 1, 1],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  const r = analyseTest(perfect);
  assert.ok(r.reliability !== null);
  assert.ok(Math.abs((r.reliability as number) - 1) < 1e-12, String(r.reliability));

  const flat = [
    [1, 1],
    [1, 1],
    [1, 1],
  ];
  assert.equal(analyseTest(flat).reliability, null);
  assert.equal(kr20([1, 1], 0), null);
  assert.throws(() => kr20([], 1), AnalysisError);
});

test("distractor analysis counts every option", () => {
  const options = [
    ["A", "B", "C", "D"],
    ["A", "B", "C", "A"],
    ["A", "B", "A", "B"],
    ["A", "C", "B", "C"],
    ["B", "D", "C", "D"],
  ];
  const r = analyseTest(answers, options);
  const first = r.itemResults[0].options as Record<string, number>;
  assert.equal(first.A, 4);
  assert.equal(first.B, 1);
  const second = r.itemResults[1].options as Record<string, number>;
  assert.equal(second.B, 3);
  assert.equal(second.C, 1);
  assert.equal(second.D, 1);
});

test("flags for too easy, too hard and unused distractors", () => {
  const options = [
    ["A", "B", "C"],
    ["A", "B", "C"],
    ["A", "A", "C"],
    ["A", "C", "C"],
  ];
  const r = analyseTest(
    [
      [1, 0, 1],
      [1, 0, 1],
      [1, 1, 0],
      [1, 0, 0],
    ],
    options,
  );
  assert.ok(r.itemResults[0].flags.includes("too easy"));
  assert.ok(r.itemResults[1].flags.some((f) => f.startsWith("too hard") || f.startsWith("weak")));
  assert.equal(r.flagged > 0, true);
});

test("validation", () => {
  assert.throws(() => analyseTest([[1, 0]]), AnalysisError);
  assert.throws(() => analyseTest([[1], [0]]), AnalysisError);
  assert.throws(() => analyseTest([[1, 0], [1]]), AnalysisError);
  assert.throws(() => analyseTest([[1, 2], [0, 1]]), AnalysisError);
  assert.throws(() => analyseTest(answers, [["A", "B", "C", "D"]]), AnalysisError);
  assert.throws(() => analyseTest(answers, [["A"], ["B"], ["C"], ["D"], ["A"]]), AnalysisError);
});

test("report renders", () => {
  const r = analyseTest(answers);
  const text = formatReport(r);
  assert.ok(text.includes("Amer Karim Exam Item Analysis"));
  assert.ok(text.includes("KR-20"));
  assert.ok(text.includes("items flagged"));
});
