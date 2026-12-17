<!-- ak-author -->
<p align="center">
  <a href="https://eng-amer-karim.vercel.app"><img src="author.png" width="88" height="88" alt="Eng. Amer Karim"></a><br>
  <a href="https://eng-amer-karim.vercel.app"><b>Eng. Amer Karim</b> — Senior 2027 · One Day or Day One</a>
</p>

---

# Amer Karim Exam Item Analysis

Reads a scored multiple choice test and reports what each question is worth: difficulty,
discrimination, distractor use, and the KR-20 reliability of the whole test, with flags for items
that are too easy, too hard, or pointing the wrong way.

Built by **Amer Karim** for the study team: after an exam, this is the difference between "the marks
are low" and "question 7 is keyed wrong".

- Live page: https://amerkarim114-hab.github.io/Amer-Karim-Exam-Item-Analysis/
- Source: https://github.com/amerkarim114-hab/Amer-Karim-Exam-Item-Analysis

## Use

```bash
npm install
npm run build
npm test                                   # 9 test groups
node dist/src/cli.js --file answers.json   # or --json
```

`answers.json`:

```json
{ "answers": [[1,1,1,1],[1,1,1,0],[1,1,0,0],[1,0,0,0],[0,0,0,0]],
  "options": [["A","B","C","D"], ["A","B","C","A"], ["A","B","A","B"], ["A","C","B","C"], ["B","D","C","D"]] }
```

`answers` is one row per student, `1` correct and `0` wrong. `options` is optional and only feeds the
distractor counts.

```
Amer Karim Exam Item Analysis
5 students, 4 items, mean 2.00, sd 1.58
KR-20 0.800
  item 1: difficulty 0.800, discrimination 0.775
  item 2: difficulty 0.600, discrimination 0.873
  item 3: difficulty 0.400, discrimination 0.775
  item 4: difficulty 0.200, discrimination 0.258  [too hard, weak discrimination]
1 of 4 items flagged
```

## What it computes

| Measure | Definition |
|---|---|
| difficulty | proportion of students answering correctly |
| discrimination | point-biserial correlation between the item score and the total score of the rest of the test |
| KR-20 | `k/(k-1) (1 - sum(pq) / sigma^2)`, with the population variance of total scores |
| distractor counts | how many students chose each option |
| flags | `too easy` (p >= 0.95), `too hard` (p <= 0.20), `negative discrimination`, `weak discrimination` (r < 0.20), unused distractor |

KR-20 uses the population variance of the total score. With the sample variance a perfectly
consistent test comes out above 1, which is impossible and was the first bug the tests caught here.

## Tests

`npm test` runs 9 groups: means and sample standard deviations, item difficulties on a hand-checked
matrix, positive discrimination when the item agrees with the rest, a deliberately reversed item
going negative and being flagged, KR-20 equal to 1 for a perfectly consistent test and undefined
when every student scores the same, distractor counting, the flag rules, the report text, and every
validation error (one student, one item, ragged rows, an answer of 2, mismatched option rows).

CI builds and type-checks, runs the suite on Node 18, 20 and 22, runs the CLI on a known matrix and
checks the difficulties and discrimination, rejects bad input, and regenerates the demo data.

## The live page

`index.html` reads `demo_data.json`, written by `tools/gen-demo.ts` from a seeded simulation: four
tests of 24-30 simulated students with known properties (a balanced test, the same test with one item
keyed backwards, a test that is too easy, and a group with a wide ability range). The page says the
students are simulated, because they are.

## Limits

- Classical test theory only: no IRT (Rasch or 2PL), no guessing correction, no equating.
- KR-20 assumes dichotomous items; for partial credit the right coefficient is Cronbach's alpha,
  which is not implemented here.
- The point-biserial is computed against the rest of the test, so a very short test gives noisy
  discrimination values.

## License

MIT, Copyright (c) 2026 Amer Karim. See [LICENSE](LICENSE).
