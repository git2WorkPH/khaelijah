# How the system should improve

Start with versioned public knowledge, retrieval experiments, deterministic rules and a regression suite. Decide whether weights need changing only after classifying residual errors. The current pipeline separates reviewed snapshots and model weights from public documents. Preserve that separation.

```mermaid
flowchart LR
  Public[Approved public inputs] --> Q[Quarantine and validate]
  Q --> KB[Versioned knowledge]
  KB --> Search[Index and retrieval evaluation]
  Search --> Draft[Case-local draft]
  Draft --> Labels[Reviewed outcomes]
  Labels --> Errors[Error analysis]
  Errors --> Policy[Rule or prompt candidate]
  Q --> Rights[Separate training rights and privacy review]
  Rights --> Dataset[Deduplicated frozen splits]
  Dataset --> Train[Offline candidate weights]
  Train --> Eval[Independent regression gates]
  Policy --> Eval
  Eval -->|Explicit acceptance| Active[Pinned release]
  Active -->|Regression| Back[Restore prior eligible release]
  Eval -->|Failure| Archive[Retain failure evidence]
```

| Approach | What changes | Recommendation and cost |
| --- | --- | --- |
| Persistent knowledge | Source facts, versions, correction links | First investment. Retain history and refresh by policy. Storage and curation grow with revisions. |
| Retrieval and RAG | Index, filters, ranking and context selection | Compare exact IDs and FTS against adjudicated relevance. Track recall@5, stale hits and wrong-family matches. Optional drafting adds inference cost. |
| Structured memory | Case state, approved decisions and unresolved questions | Scope every read, expire by retention policy, exclude raw conversations from shared memory. |
| Workflow and automated evaluation | Rules, routing, thresholds and tests | Version separately. Replay failures and compare against blinded labels. Requires ongoing reviewer effort. |
| Prompt optimisation | Instructions, output schema and examples | Use development cases only. Compare grounded precision, refusal and latency. Freeze prompt version for release. |
| Synthetic data | Candidate fixtures and possibly datasets | Useful for rare policy states. Label generation lineage, test realism and keep derived families together. Synthetic consensus cannot establish truth. |
| Supervised fine-tuning | Weights | Consider only for a measured persistent task gap with cleared labels, a capable base and sufficient local budget. Existing decoder experiments train from scratch. |
| Preference optimisation | Weights from ranked alternatives | Defer until there are consistent independent preferences. Style preferences can obscure factual regressions. |
| Reinforcement learning with AI feedback | Policy weights from model judgments | Defer. Correlated judge errors and reward manipulation add validation cost. |
| Reinforcement learning with verifiable rewards | Policy weights from deterministic outcomes | Defer. Checkable formatting is too weak a proxy for correctness. Use the checks directly first. |

## Controlled release

1. Quarantine source revisions. Validate licence, purpose, privacy, integrity, reliability and review state. Keep denied records outside serving and training. Preserve origin relationships, transform version and withdrawal dependencies.
2. Classify errors as coverage, retrieval, unsupported inference, policy, rendering or evaluator defect. Address the cheapest causal layer. Feedback creates issue records. No direct writes from generated content to trusted facts.
3. If training is justified, create a separate approved, anonymised or synthetic candidate dataset. Exclude private assessments, personal data, unresolved claims, generated labels without independent confirmation and benchmark derivatives. Hash manifests, deduplicate by family and near-text, then split by independent project, source and time. Lock evaluation policy before selection.
4. Require reproducible baseline comparison, no deterministic policy failures, no increase in material errors, calibrated results where applicable and measured latency, memory and disk within the [local budget](../../Documentation/Project/TRAINING-BUDGET.md). Keep development, calibration and single-use final evaluation separate. The architecture rubric cannot certify security reporting.
5. Version source set, rules, prompts, model, tokenizer and evaluator as a release manifest. Check live eligibility, record independent approval, atomically select the release and pin it per case revision. On regression restore a compatible eligible predecessor or use the deterministic renderer. Quarantine affected artifacts on rights withdrawal and trace descendants. Deleting a row cannot remove influence from weights.

The registry already provides identity checks and one-time reservations (`src/training/registry.ts:65–115`). Promotion, independent policy acceptance, descendant review and rollback remain proposals under [TASK-020](../../Documentation/Tasks/Approved/TASK-020-checkpoint-promotion.md). Do not use the research model as a judge of its own output.
