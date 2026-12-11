# Method

## Input

`answers[s][i]` is 1 when student `s` answered item `i` correctly. Rows must be complete and every
value must be 0 or 1; anything else is refused rather than silently coerced.

## Difficulty

```
p_i = (number correct on item i) / (number of students)
```

## Discrimination (point-biserial)

The item score is correlated with the total score of the *rest* of the test:

```
rest_s = total_s - answers[s][i]
r_i = pearson(item_i, rest)
```

Using the rest instead of the total avoids the part-whole inflation that makes every item look
better than it is. If every student has the same rest score the correlation is undefined; it is
reported as 0 rather than NaN.

A negative value means the strongest students got the item wrong, which in a multiple choice test
almost always means the key is wrong or the item is ambiguous.

## KR-20

```
KR-20 = k/(k-1) * (1 - sum(p_i q_i) / sigma^2)
```

with `q = 1 - p` and `sigma^2` the **population** variance of the total scores. The sample variance
gives 1.056 for a perfectly consistent six-student test, which is impossible; the test suite asserts
that a perfectly consistent test returns exactly 1, and that a test where every student scores the
same returns `null` because the variance is zero.

## Flags

| Flag | Rule |
|---|---|
| too easy | `p >= 0.95` |
| too hard | `p <= 0.20` |
| negative discrimination | `r < 0` |
| weak discrimination | `r < 0.20` and the difficulty is between the two extremes |
| unused distractor | an option letter nobody chose |

## Worked example

Five students, four items:

```
answers:  1111  1110  1100  1000  0000
totals:      4     3     2     1     0

p = [0.8, 0.6, 0.4, 0.2]
rest for item 1 = [3, 2, 1, 0, 0]; r = 0.775
population variance of totals = 2.0
sum(pq) = 0.16 + 0.24 + 0.24 + 0.16 = 0.80
KR-20 = 4/3 * (1 - 0.80/2.0) = 0.800
```

Every one of those numbers is asserted by the CLI check in CI and by the test suite.
