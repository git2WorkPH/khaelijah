# PLATFORM-037 • Constrained TypeScript generation

COMPLETED from master 00588ef on task/platform-037-constrained-code. Freeze a new prompt set, train both seeds within two hours each, retain the Phase 36 selection gates and compare independent and constrained generation under the same model and budget. No automatic promotion.

## Method

Implementation 60ecbde. Start from the Phase 35 best weights retained by Phase 36 for seeds 33 and 34. The syntax training module adds 480 original prompts repeated three times to the previous 6,190 rows. Both passes use the same seed-specific order and AdamW at 0.000010. Save and reload every pass. Use the Phase 36 validation floors on independent generation across 14 groups before looking at test outcomes.

The unfamiliar suite was hashed before training. It covers nine requests each at four constants. Six operations have new wording and three are outside the focused drills (untrimmed prefix, array subtraction and field addition). This does not guarantee absence from all historical training. The experiment measures a narrow subset of TypeScript, not general application development.

Both modes use identical weights, prompts and a 96-token budget. The assisted decoder accepts the declared type and a single positive integer, supplies the signature and literal, and limits generation to 6 string, 8 array or 10 object expressions. Greedy model logits choose among valid next tokens. Forced tokens count toward the budget. The grammar was designed with the target exercise domain in mind and includes correct and incorrect forms for every question. No reference, grader or instruction keyword chooses an operation. This is stronger assistance than syntax alone. Compare typechecking with restricted behavioral tests on finite inputs. The coworker default is unchanged.

## Reproduction

On Apple Silicon with Node 26.1 use the retained local roots and substitute newly printed trial paths if retraining.

```sh
pnpm research:syntax-train 33 data/mixedcode-xqAvSS data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:syntax-train 34 data/mixedcode-CHwt9h data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz
pnpm research:syntax-bench 33 data/mixedcode-xqAvSS data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz data/capability-n62ib9
pnpm research:syntax-bench 34 data/mixedcode-CHwt9h data/composition-CpfaiK data/replay-l9OX8w data/codebench-lqxZCB data/functions-DKMzvG data/context-oDGCYg data/diverse-9pWgeo data/copy-GfBfq0 pointer data/pointer-zFed9c replay data/transfer-AwIhaj data/length-sfS74I data/consistent-YhpLHa data/grounded-V36u9o data/panel-O2S5Yz data/capability-Ru1BFG
```

Verification passed pnpm build, pnpm lint, pnpm typecheck, pnpm exec tsc -p tsconfig.test.json and node --test .test-dist/constrained.test.js. Clean archive go test ./... in bridge and 15 integration checks passed. Node --experimental-strip-types scripts/ci.ts passed 276 tests on each of 22.16 and 26.1. Independent release review remains pending. Six unrelated edits excluded.

## Results

Both runs completed 15,260 updates in 768 and 769 seconds and peaked at 617 and 567 MiB RSS rounded. The first passes lost both object validation successes. Second passes retained 75/76 earlier cases and seed 34 also lost one array validation case. The selectors retained the original weights and verified the selections after reloading. The second passes are diagnostic only.

| Checkpoint | Independent compiled | Independent correct | Assisted compiled | Assisted correct |
| --- | --- | --- | --- | --- |
| Selected 33 | 13/36 | 0/36 | 36/36 | 13/36 |
| Selected 34 | 8/36 | 0/36 | 36/36 | 13/36 |
| Final 33 | 18/36 | 6/36 | 36/36 | 12/36 |
| Final 34 | 16/36 | 5/36 | 36/36 | 13/36 |

On practiced operations the selected weights with assistance passed 9/24 (eight object cases and one array case). On transfer tasks they passed 4/12, all untrimmed prefixes. All independent successes after training were on practiced object tasks. No assisted output lost a raw success. The second passes solved 18/24 and 21/24 compiler validation prompts and every range and membership validation case. The main remaining error is choosing the appropriate operation. Compare additional neutral and adversarially similar wording with balanced distractors on a fresh suite. Keep Phase 30 as the default. Training artifacts remain local.
