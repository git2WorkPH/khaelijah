# PLATFORM-012 Contrastive temporal training

IN_PROGRESS on task/platform-012-contrast from master 53f3334. Compare a paired decoder objective with the Phase 11 checkpoint. Select by complete validation pairs then loss. Evaluate fresh unseen events, wording, two-link reversals and retention. Local only, two-hour cap, no promotion.

## Run locally

Use the existing Apple Silicon Node 26.1.0 runtime, the local Phase 11 files and pnpm. The first command starts a new experiment. The second scores the parent. For the third, substitute the desired run directory.

```sh
pnpm research:contrast data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 data/temporal-VbrOwv
pnpm research:contrast-eval data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 data/temporal-VbrOwv
pnpm research:contrast-eval data/apple-P3FdT5 data/scale-H1v1Cf data/broad-nkEvR3 data/temporal-VbrOwv data/contrast-w4gCKS
```

## Method

Start from Phase 11 step 400. Pair 208 original synthetic yes/no questions with their opposites using the same question and reversed facts. Reuse the Phase 11 templates and some events. Each optimizer step processes both members together in independent causal sequences. The answer loss masks facts, questions and padding. At the first answer token, compute the yes minus no logit for each sequence. Subtract the negative sequence's score from the positive sequence's score to get the gap. Add 0.25 times softplus of (2 minus gap) to mean token cross entropy. Gradients update the whole decoder including attention. No teacher, external data or new dependencies.

Every 104 updates generate answers for 18 validation pairs, six per category. Prefer more complete pairs, then lower validation cross entropy. Step zero remains eligible. Stop after six checks without an increase in pairs or a 1% loss improvement at the current best pair count. Check 1 GiB RSS between steps and reserve one minute of the two-hour budget for finishing work. Keep best and latest locally. The run log records the validation counts.

The new suite contains 104 pairs across eight events. Novel questions change the wording while keeping the ordering facts. The other two groups test familiar order templates and two linked statements. All groups share events. Count both correct answers and pairs with both directions correct. Also replay Phase 11 and Phase 10. For two-link prompts, average the attention weight assigned to fact tokens across all heads and layers at the space before the answer. This descriptive statistic cannot establish which facts caused an answer.
