/**
 * Writes demo_data.json from a seeded simulation.
 *
 * The students are simulated, not real: a deterministic generator gives every
 * student an ability and every item a difficulty, and a student answers
 * correctly with a probability that rises with both.
 */
import { writeFileSync } from "node:fs";
import { analyseTest } from "../src/analysis.js";

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

interface Spec {
  name: string;
  arabic: string;
  note: string;
  seed: number;
  students: number;
  items: number;
  spread: number;
  difficulties: number[];
  reverse?: number;
}

const specs: Spec[] = [
  {
    name: "Balanced test",
    arabic: "امتحان متوازن",
    note: "24 simulated students, 10 items from easy to hard. Every item discriminates positively and the test is internally consistent.",
    seed: 2027, students: 24, items: 10, spread: 1.4,
    difficulties: [0.85, 0.8, 0.75, 0.7, 0.6, 0.55, 0.5, 0.4, 0.35, 0.25],
  },
  {
    name: "Test with a broken item",
    arabic: "امتحان فيه سؤال معطوب",
    note: "The same test with item 8 keyed the wrong way round: the best students get it wrong, so its discrimination goes negative and it is flagged.",
    seed: 2027, students: 24, items: 10, spread: 1.4,
    difficulties: [0.85, 0.8, 0.75, 0.7, 0.6, 0.55, 0.5, 0.4, 0.35, 0.25],
    reverse: 7,
  },
  {
    name: "Too easy",
    arabic: "امتحان سهل جدا",
    note: "Eight items almost everyone answers correctly. Difficulty is high, discrimination is weak, and the flags say so: the test does not separate students.",
    seed: 99, students: 24, items: 8, spread: 0.6,
    difficulties: [0.97, 0.96, 0.95, 0.94, 0.93, 0.9, 0.88, 0.85],
  },
  {
    name: "Wide ability range",
    arabic: "تفاوت كبير في المستوى",
    note: "A group with a wide spread of ability and items from 0.3 to 0.9. Reliability rises with the spread, which is what KR-20 measures.",
    seed: 7, students: 30, items: 12, spread: 2.6,
    difficulties: [0.9, 0.85, 0.8, 0.7, 0.65, 0.6, 0.55, 0.5, 0.45, 0.4, 0.35, 0.3],
  },
];

const letters = ["A", "B", "C", "D"];

const cases = specs.map((spec) => {
  const rnd = mulberry32(spec.seed);
  const abilities = Array.from({ length: spec.students }, () => (rnd() - 0.5) * 2 * spec.spread);
  const answers: number[][] = [];
  const options: string[][] = [];
  for (let s = 0; s < spec.students; s += 1) {
    const row: number[] = [];
    const optRow: string[] = [];
    for (let i = 0; i < spec.items; i += 1) {
      const d = spec.difficulties[i % spec.difficulties.length];
      const p = 1 / (1 + Math.exp(-(abilities[s] + (d - 0.5) * 3)));
      let correct = rnd() < p ? 1 : 0;
      if (spec.reverse === i) correct = 1 - correct;
      row.push(correct);
      const wrong = letters[1 + Math.floor(rnd() * 3)];
      optRow.push(correct ? "A" : wrong);
    }
    answers.push(row);
    options.push(optRow);
  }
  const result = analyseTest(answers, options);
  // the raw matrices are not shipped: the page only needs the analysis
  return { ...spec, result };
});

const payload = {
  project: "Amer Karim Exam Item Analysis",
  generated_by: "tools/gen-demo.ts",
  generated_at: new Date().toISOString(),
  source: "src/analysis.ts (TypeScript)",
  simulated: true,
  note: "The students are simulated with a seeded generator, not real exam data.",
  cases,
};

writeFileSync("demo_data.json", JSON.stringify(payload, null, 2) + "\n");
console.log(`wrote demo_data.json: ${cases.length} cases`);
