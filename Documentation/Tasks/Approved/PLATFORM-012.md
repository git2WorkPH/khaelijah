# PLATFORM-012 Contrastive temporal training

Completed on task/platform-012-contrast from master 53f3334. Compare a paired decoder objective with the Phase 11 checkpoint. Select by complete validation pairs then loss. Evaluate fresh unseen events, wording, two-link reversals and retention. Local only, two-hour cap, no promotion.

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

## Results and decision

The plateau stop fired at 1,664 updates in 712 seconds with 509 MiB peak RSS. Step 1,040 solved 5/18 validation pairs versus 2/18 initially. Token loss worsened from 0.13331 to 0.25092 at selection and 0.33728 at the end. An interim evaluation of step 208 did not affect the selection rule.

| Fresh set | Phase 11 answers | Phase 12 answers | Phase 11 pairs | Phase 12 pairs |
| --- | ---: | ---: | ---: | ---: |
| Event order | 23/48 | 23/48 | 3/24 | 5/24 |
| Unseen wording | 48/96 | 48/96 | 7/48 | 8/48 |
| Two links | 33/64 | 31/64 | 3/32 | 3/32 |

Three new invalid answers. Mean attention on two-link facts rose from 58.27% to 58.55%. On Phase 11 replay, order, wording and chain complete pairs changed from 2/9/0 to 7/8/3 respectively. Phase 10 order, state and effect correct answers changed from 13/24/24 to 11/22/24 respectively out of 24 each. No reliable reasoning gain. Keep this checkpoint local and inactive. Next compare pair ranking against ordinary answer training with identical data and a validation loss guard.

Implementation 06b1612 passed pnpm lint, typecheck and ci:local. The clean archive passed 175 tests each on Node 22.16 and 26.1, Go tests and 15 bridge integration tests. Coverage includes finite differences for all four contrasted logits, padding, split separation, checkpoint selection and real local evaluation.
